import sys
import tempfile
import unittest
from pathlib import Path

# Add project root to sys.path
WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
if str(WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKSPACE_ROOT))

import numpy as np

from src.health.lameness_classifier import LamenessClassifier
from src.health.activity_baseline import ActivityBaselineTracker, DailyActivity
from src.health.alert_generator import AlertGenerator
from src.health.health_score import HealthScoreCalculator
from src.live_stream.tracker import CowTrack


class HealthSystemTests(unittest.TestCase):
    def test_lameness_locomotion_scores(self):
        clf = LamenessClassifier()
        # Normal flat spine walking (Score 0)
        p1 = clf.evaluate_biomechanics(178.0, 0.05, posture="walking")
        self.assertEqual(p1.locomotion_score, 0)
        self.assertEqual(p1.label, "normal")

        # Mild arch walking (Score 1)
        p2 = clf.evaluate_biomechanics(138.0, 0.20, posture="walking")
        self.assertEqual(p2.locomotion_score, 1)
        self.assertEqual(p2.label, "mild")

        # Moderate arch / lame walking (Score 2)
        p3 = clf.evaluate_biomechanics(134.0, 0.28, posture="walking")
        self.assertEqual(p3.locomotion_score, 2)
        self.assertEqual(p3.label, "lame")

        # Severe limp & arch (Score 3)
        p4 = clf.evaluate_biomechanics(125.0, 0.40, posture="walking", arch_height=16.0)
        self.assertEqual(p4.locomotion_score, 3)
        self.assertEqual(p4.label, "very_lame")

    def test_activity_baseline_tracker(self):
        db_path = Path("data/test_tmp_activity.db")
        if db_path.exists():
            db_path.unlink()
        try:
            tracker = ActivityBaselineTracker(db_path=db_path)

            tracker.record_seconds("COW-01", "feeding", 600.0, date="2026-09-01")
            tracker.record_seconds("COW-01", "lying", 1200.0, date="2026-09-01")
            tracker.record_seconds("COW-01", "walking", 300.0, date="2026-09-01")

            hist = tracker.get_history("COW-01")
            self.assertEqual(len(hist), 1)
            self.assertEqual(hist[0]["feeding_minutes"], 10.0)
            self.assertEqual(hist[0]["lying_minutes"], 20.0)

            base = tracker.get_baseline("COW-01")
            self.assertEqual(base["feeding_minutes_avg"], 10.0)
            self.assertEqual(base["lying_minutes_avg"], 20.0)
        finally:
            if db_path.exists():
                try:
                    db_path.unlink()
                except Exception:
                    pass

    def test_alert_generator_and_cooldown(self):
        db_path = Path("data/test_tmp_alerts.db")
        if db_path.exists():
            db_path.unlink()
        try:
            gen = AlertGenerator(cooldown_seconds=5.0, db_path=db_path)

            # Generate alert
            alt1 = gen.generate(
                cow_id="1", alert_type="lameness", severity="urgent_check",
                message="Severe limp detected", health_score=45.0
            )
            self.assertIsNotNone(alt1)
            self.assertEqual(alt1.status, "pending")

            # Immediate duplicate should be throttled by cooldown
            alt2 = gen.generate(
                cow_id="1", alert_type="lameness", severity="urgent_check",
                message="Severe limp detected", health_score=45.0
            )
            self.assertIsNone(alt2)

            # Verify query and acknowledge
            alerts = gen.get_recent_alerts(limit=10)
            self.assertEqual(len(alerts), 1)
            self.assertEqual(alerts[0]["alert_id"], alt1.alert_id)

            ack_ok = gen.acknowledge(alt1.alert_id, status="confirmed_true", user="VetDr")
            self.assertTrue(ack_ok)

            alerts_pending = gen.get_recent_alerts(status="pending")
            self.assertEqual(len(alerts_pending), 0)
        finally:
            if db_path.exists():
                try:
                    db_path.unlink()
                except Exception:
                    pass

    def test_health_score_calculator(self):
        calc = HealthScoreCalculator()
        hs = calc.compute("1", {
            "lameness": 100.0,
            "feeding": 100.0,
            "activity": 100.0,
            "environment": 100.0,
        })
        self.assertEqual(hs.score, 100.0)
        self.assertEqual(hs.risk_level, "healthy")

        hs_lame = calc.compute("2", {
            "lameness": 20.0,
            "feeding": 40.0,
            "activity": 40.0,
            "environment": 80.0,
        })
        self.assertLess(hs_lame.score, 50.0)
        self.assertIn(hs_lame.risk_level, {"check_required", "urgent"})

    def test_cow_track_health_summary_fields(self):
        track = CowTrack(1, [10, 10, 100, 200], 0.9)
        keypoints = np.zeros((16, 3), dtype=np.float32)
        keypoints[:, 2] = 0.9
        track.update_pose(keypoints)

        summary = track.get_health_summary()
        self.assertIn("locomotion_score", summary)
        self.assertIn("locomotion_label", summary)
        self.assertIn("dwell_sec", summary)
        self.assertIn("health_score", summary)
        self.assertIn("back_arch_angle", summary)

    def test_walking_cow_never_feeding(self):
        """Cow walking on road with head held naturally must NEVER be classified as feeding."""
        track = CowTrack(1, [100.0, 100.0, 300.0, 300.0], 0.95) # bw=200, bh=200
        # Normal head position: head is in upper 25% of box (y=150), knees at y=230, spine at y=140
        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90 # high confidence
        k[0] = [120.0, 145.0, 0.90] # head_top (above shoulders)
        k[1] = [140.0, 150.0, 0.90] # neck
        k[2] = [180.0, 140.0, 0.90] # spine
        k[4] = [160.0, 230.0, 0.90] # r_front_knee
        k[7] = [170.0, 230.0, 0.90] # l_front_knee
        k[9] = [280.0, 150.0, 0.90] # coccyx

        for _ in range(10):
            track.update_pose(k)
            self.assertNotEqual(track.behavior_code, "feeding")

    def test_genuine_grazing_cow_classified_as_feeding(self):
        """Cow with head down at ground/knee level while stationary or taking slow steps must be feeding."""
        track = CowTrack(2, [100.0, 100.0, 300.0, 300.0], 0.95) # bw=200, bh=200
        # Grazing posture: head is down near ground/knees (y=245), knees at y=230, spine at y=150
        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 245.0, 0.90] # head at ground level
        k[1] = [150.0, 210.0, 0.90] # neck
        k[2] = [180.0, 150.0, 0.90] # spine
        k[4] = [160.0, 230.0, 0.90] # r_front_knee
        k[7] = [170.0, 230.0, 0.90] # l_front_knee
        k[9] = [280.0, 155.0, 0.90] # coccyx

        # Debounce requires >= 2 frames
        track.update_pose(k)
        track.update_pose(k)
        self.assertEqual(track.behavior_code, "feeding")
        self.assertIn("Ăn cỏ", track.behavior)

    def test_adult_standing_cow_with_large_aspect_ratio_not_lying(self):
        """Adult Holstein cow with aspect ratio 1.85 standing still with hooves on ground must be standing, not lying."""
        # bbox: width=370, height=200 -> aspect ratio = 1.85
        track = CowTrack(3, [100.0, 100.0, 470.0, 300.0], 0.95)
        track.net_velocity = 0.2
        track.velocity = 0.5
        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 140.0, 0.90] # head top
        k[1] = [160.0, 150.0, 0.90] # neck
        k[2] = [200.0, 140.0, 0.90] # spine
        k[5] = [210.0, 290.0, 0.90] # rf hoof touching ground (box y2 is 300)
        k[8] = [230.0, 292.0, 0.90] # lf hoof
        k[12] = [430.0, 288.0, 0.90] # rh hoof
        k[15] = [450.0, 291.0, 0.90] # lh hoof
        k[9] = [440.0, 145.0, 0.90] # coccyx

        track.update_pose(k)
        self.assertNotEqual(track.behavior_code, "lying")
        self.assertIn(track.behavior_code, ["standing", "walking"])

    def test_sound_walking_cow_scored_as_score_0(self):
        """A normal cow walking with alert head carriage and level back line must ALWAYS be Score 0."""
        track = CowTrack(4, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.behavior_code = "walking"
        track.velocity = 1.2
        track.net_velocity = 1.2
        track.back_arch_angle = 152.0
        track.head_dev_angle = 42.0
        track.head_angle_012 = 138.0
        track.arch_height = 4.0
        track.step_asymmetry = 0.08
        track.stance_asymmetry = 0.12
        track.limping_leg = "none"

        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 135.0, 0.90]
        k[1] = [160.0, 150.0, 0.90]
        k[2] = [200.0, 140.0, 0.90]
        k[5] = [210.0, 290.0, 0.90]
        k[8] = [230.0, 290.0, 0.90]
        k[9] = [370.0, 145.0, 0.90]
        k[12] = [360.0, 290.0, 0.90]
        k[15] = [380.0, 290.0, 0.90]

        for _ in range(5):
            track.update_pose(k)

        self.assertEqual(track.locomotion_score, 0)
        self.assertIn("Điểm 0", track.locomotion_label)
        self.assertEqual(track.health_status, "HEALTHY")

    def test_sound_standing_cow_scored_as_score_0(self):
        """A normal cow standing still to rest/observe must ALWAYS be Score 0, NEVER lame."""
        track = CowTrack(5, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.behavior_code = "standing"
        track.velocity = 0.1
        track.net_velocity = 0.1
        track.back_arch_angle = 150.0
        track.head_dev_angle = 45.0
        track.head_angle_012 = 135.0
        track.arch_height = 3.5

        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 140.0, 0.90]
        k[1] = [160.0, 150.0, 0.90]
        k[2] = [200.0, 140.0, 0.90]
        k[9] = [370.0, 145.0, 0.90]

        track.update_pose(k)
        self.assertEqual(track.locomotion_score, 0)
        self.assertIn("Điểm 0", track.locomotion_label)
        self.assertEqual(track.health_status, "HEALTHY")


if __name__ == "__main__":
    unittest.main()

