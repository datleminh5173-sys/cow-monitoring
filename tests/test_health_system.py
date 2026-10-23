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
        p2 = clf.evaluate_biomechanics(156.0, 0.14, posture="walking")
        self.assertEqual(p2.locomotion_score, 1)
        self.assertEqual(p2.label, "mild")

        # Moderate arch / lame walking (Score 2)
        p3 = clf.evaluate_biomechanics(148.0, 0.20, posture="walking")
        self.assertEqual(p3.locomotion_score, 2)
        self.assertEqual(p3.label, "lame")

        # Severe limp & arch (Score 3)
        p4 = clf.evaluate_biomechanics(138.0, 0.32, posture="walking", arch_height=12.0)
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
        track.back_arch_angle = 165.0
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

    def test_lame_walking_cow_detected_as_score_2(self):
        """A cow with hunched back (< 152 deg) and stride asymmetry walking must be detected as Score 2 (Lame)."""
        track = CowTrack(6, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.behavior_code = "walking"
        track.walking_counter = 8
        track.net_velocity = 1.0
        track.age = 15
        track.step_asymmetry = 0.16
        track.stance_asymmetry = 0.20
        track.back_arch_angle = 149.0
        track.arch_height = 8.0
        track.head_dev_angle = 50.0
        track.head_angle_012 = 125.0

        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 150.0, 0.90] # head top
        k[1] = [160.0, 160.0, 0.90] # neck
        k[2] = [200.0, 130.0, 0.90] # arched spine
        k[4] = [210.0, 240.0, 0.90] # rf knee
        k[7] = [230.0, 240.0, 0.90] # lf knee
        k[5] = [210.0, 290.0, 0.90] # rf hoof
        k[8] = [230.0, 290.0, 0.90] # lf hoof
        k[9] = [370.0, 165.0, 0.90] # coccyx
        k[12] = [360.0, 290.0, 0.90] # rh hoof
        k[15] = [380.0, 290.0, 0.90] # lh hoof

        for _ in range(5):
            track.behavior_code = "walking"
            track.walking_counter += 1
            track.net_velocity = 1.0
            track.update_pose(k)

        self.assertEqual(track.locomotion_score, 2)
        self.assertEqual(track.confirmed_locomotion_score, 2)
        self.assertIn("Điểm 2", track.locomotion_label)
        self.assertEqual(track.health_status, "WARN_LAMENESS_MODERATE")

    def test_mildly_lame_walking_cow_detected_as_score_1(self):
        """A cow with uneven strides (0.16 <= max_asym < 0.28) and mild back arch must be detected as Score 1 (Mild)."""
        track = CowTrack(9, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.behavior_code = "walking"
        track.walking_counter = 8
        track.net_velocity = 1.0
        track.age = 15
        track.step_asymmetry = 0.20
        track.stance_asymmetry = 0.20
        track.back_arch_angle = 150.0
        track.arch_height = 5.0
        track.head_dev_angle = 45.0
        track.head_angle_012 = 135.0

        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 150.0, 0.90] # head top
        k[1] = [160.0, 155.0, 0.90] # neck
        k[2] = [200.0, 145.0, 0.90] # mildly arched spine
        k[9] = [370.0, 160.0, 0.90] # coccyx

        for _ in range(5):
            track.behavior_code = "walking"
            track.walking_counter += 1
            track.net_velocity = 1.0
            track.update_pose(k)

        self.assertEqual(track.locomotion_score, 1)
        self.assertEqual(track.confirmed_locomotion_score, 1)
        self.assertIn("Điểm 1", track.locomotion_label)
        self.assertEqual(track.health_status, "WARN_LAMENESS_MILD")

    def test_severely_lame_walking_cow_detected_as_score_3(self):
        """A cow with severe kyphosis (< 138 deg) or severe limp must be detected as Score 3 (Very Lame)."""
        track = CowTrack(7, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.behavior_code = "walking"
        track.walking_counter = 8
        track.net_velocity = 1.0
        track.age = 15
        track.step_asymmetry = 0.25
        track.stance_asymmetry = 0.32
        track.back_arch_angle = 135.0
        track.arch_height = 12.0

        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 160.0, 0.90] # head top
        k[1] = [160.0, 165.0, 0.90] # neck
        k[2] = [200.0, 120.0, 0.90] # deep arched spine
        k[4] = [210.0, 240.0, 0.90]
        k[7] = [230.0, 240.0, 0.90]
        k[5] = [210.0, 290.0, 0.90]
        k[8] = [230.0, 290.0, 0.90]
        k[9] = [370.0, 175.0, 0.90] # coccyx
        k[12] = [360.0, 290.0, 0.90]
        k[15] = [380.0, 290.0, 0.90]

        for _ in range(5):
            track.behavior_code = "walking"
            track.walking_counter += 1
            track.net_velocity = 1.0
            track.update_pose(k)

        self.assertEqual(track.locomotion_score, 3)
        self.assertEqual(track.confirmed_locomotion_score, 3)
        self.assertIn("Điểm 3", track.locomotion_label)
        self.assertEqual(track.health_status, "ALERT_LAMENESS_SEVERE")

    def test_lame_cow_maintains_score_when_standing(self):
        """A cow confirmed as Score 2 or 3 must NOT be wiped to Score 0 when stopping to stand."""
        track = CowTrack(8, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.confirmed_locomotion_score = 2
        track.behavior_code = "standing"
        track.back_arch_angle = 148.0
        track.velocity = 0.05
        track.net_velocity = 0.05

        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 150.0, 0.90]
        k[1] = [160.0, 155.0, 0.90]
        k[2] = [200.0, 135.0, 0.90]
        k[9] = [370.0, 160.0, 0.90]

        track.update_pose(k)
        self.assertEqual(track.locomotion_score, 2)
        self.assertEqual(track.confirmed_locomotion_score, 2)
        self.assertIn("Điểm 2", track.locomotion_label)
        self.assertEqual(track.health_status, "WARN_LAMENESS_MODERATE")

    def test_sound_cow_immune_to_jitter_spikes(self):
        """Case 1: A healthy cow (Score 0) walking must not jump to Score 1, 2, or 3 on transient 1-2 frame jitter."""
        track = CowTrack(11, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.behavior_code = "walking"
        track.net_velocity = 1.2
        track.back_arch_angle = 158.0
        track.step_asymmetry = 0.06
        track.stance_asymmetry = 0.08
        track.limping_leg = "none"

        # Healthy keypoints
        k_sound = np.zeros((16, 3), dtype=np.float32)
        k_sound[:, 2] = 0.90
        k_sound[0] = [120.0, 135.0, 0.90]
        k_sound[1] = [160.0, 150.0, 0.90]
        k_sound[2] = [200.0, 145.0, 0.90]
        k_sound[9] = [370.0, 150.0, 0.90]

        # 5 normal frames
        for _ in range(5):
            track.update_pose(k_sound)
        self.assertEqual(track.locomotion_score, 0)

        # 1-frame spike: noisy spine detection dip
        k_noisy = k_sound.copy()
        k_noisy[2] = [200.0, 120.0, 0.90] # artificial spike
        track.update_pose(k_noisy)

        # Score MUST stay 0 (immune to 1-frame noise spike)
        self.assertEqual(track.locomotion_score, 0)
        self.assertEqual(track.confirmed_locomotion_score, 0)

    def test_mildly_lame_cow_stably_displays_score_1(self):
        """Case 2: A cow with mild uneven strides (Score 1) stays at Score 1 and is NOT skipped to Score 2 or 3."""
        track = CowTrack(12, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.behavior_code = "walking"
        track.walking_counter = 8
        track.net_velocity = 1.1
        track.age = 15
        track.step_asymmetry = 0.18
        track.stance_asymmetry = 0.18
        track.back_arch_angle = 150.0

        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 150.0, 0.90]
        k[1] = [160.0, 155.0, 0.90]
        k[2] = [200.0, 146.0, 0.90]
        k[9] = [370.0, 160.0, 0.90]

        for _ in range(8):
            track.behavior_code = "walking"
            track.walking_counter += 1
            track.update_pose(k)

        self.assertEqual(track.locomotion_score, 1)
        self.assertEqual(track.confirmed_locomotion_score, 1)
        self.assertIn("Điểm 1", track.locomotion_label)
        self.assertEqual(track.health_status, "WARN_LAMENESS_MILD")

    def test_score_2_does_not_flicker_to_score_3(self):
        """Case 3: A Score 2 cow does NOT oscillate between 2 and 3 on slight angle oscillations around 138 deg."""
        track = CowTrack(13, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.confirmed_locomotion_score = 2
        track.behavior_code = "walking"
        track.walking_counter = 10
        track.net_velocity = 0.95
        track.age = 20
        track.step_asymmetry = 0.22
        track.stance_asymmetry = 0.22
        track.back_arch_angle = 142.0
        track.limping_leg = "Sau Trái (LH)"
        track._limp_leg_votes = ["Sau Trái (LH)"] * 5

        # Base Score 2 keypoints (angle ~ 141.1°, moderate hunch)
        k_score2 = np.zeros((16, 3), dtype=np.float32)
        k_score2[:, 2] = 0.90
        k_score2[0] = [120.0, 155.0, 0.90]
        k_score2[1] = [160.0, 160.0, 0.90]
        k_score2[2] = [200.0, 138.0, 0.90] # ~ 141.1°
        k_score2[9] = [370.0, 168.0, 0.90]

        # Transient noisy dip keypoint (~ 135.6°)
        k_dip = k_score2.copy()
        k_dip[2] = [200.0, 134.0, 0.90]

        # Run sequence: Score 2 -> occasional 1-frame dip -> Score 2 -> 1-frame dip
        for i in range(12):
            track.behavior_code = "walking"
            track.walking_counter += 1
            # Frames 4 and 8 have transient 1-frame noise dip:
            k_input = k_dip if (i == 4 or i == 8) else k_score2
            track.update_pose(k_input)
            # Must remain stably at Score 2 without flickering to Score 3!
            self.assertEqual(track.locomotion_score, 2, f"Failed at frame {i}")

    def test_score_3_does_not_reset_to_zero_when_slowing_down(self):
        """Case 4: A severely lame cow (Score 3) slowing down or hesitating (velocity < 0.8) does NOT crash to Score 0!"""
        track = CowTrack(14, [100.0, 100.0, 400.0, 300.0], 0.95)
        track.confirmed_locomotion_score = 3
        track.locomotion_score = 3
        track.lameness_hold_frames = 60
        track.behavior_code = "walking"
        track.walking_counter = 12
        track.age = 25
        track.back_arch_angle = 132.0
        track.step_asymmetry = 0.32
        track.stance_asymmetry = 0.35

        # Cow slows down to a crawl / pauses (net_velocity = 0.3 < 0.8)
        track.net_velocity = 0.3

        k = np.zeros((16, 3), dtype=np.float32)
        k[:, 2] = 0.90
        k[0] = [120.0, 160.0, 0.90]
        k[1] = [160.0, 165.0, 0.90]
        k[2] = [200.0, 122.0, 0.90]
        k[9] = [370.0, 175.0, 0.90]

        for _ in range(15):
            track.behavior_code = "walking"
            track.walking_counter += 1
            track.net_velocity = 0.3 # Slow hesitant limp
            track.update_pose(k)

        # MUST retain Score 3, NOT drop to 0!
        self.assertEqual(track.locomotion_score, 3)
        self.assertEqual(track.confirmed_locomotion_score, 3)
        self.assertEqual(track.health_status, "ALERT_LAMENESS_SEVERE")


if __name__ == "__main__":
    unittest.main()

