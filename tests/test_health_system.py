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
        # Normal flat spine walking
        p1 = clf.evaluate_biomechanics(178.0, 0.05, posture="walking")
        self.assertEqual(p1.locomotion_score, 1)
        self.assertEqual(p1.label, "normal")

        # Mild arch walking
        p2 = clf.evaluate_biomechanics(160.0, 0.28, posture="walking")
        self.assertEqual(p2.locomotion_score, 2)
        self.assertEqual(p2.label, "mild")

        # Moderate arch walking
        p3 = clf.evaluate_biomechanics(152.0, 0.40, posture="walking")
        self.assertEqual(p3.locomotion_score, 3)
        self.assertEqual(p3.label, "moderate")

        # Severe limp & arch
        p4 = clf.evaluate_biomechanics(142.0, 0.50, posture="walking", arch_height=16.0)
        self.assertGreaterEqual(p4.locomotion_score, 4)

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


if __name__ == "__main__":
    unittest.main()
