"""Unit tests for Priority 2: RGB-D feed monitoring, volume/weight calculation, accessibility, and decision engine."""

import os
import sys
import tempfile
import unittest
from pathlib import Path
import numpy as np

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
if str(WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKSPACE_ROOT))

from src.camera.rgbd_camera import RGBDCamera
from src.feed.accessibility_map import FeedAccessibilityMapper
from src.feed.decision_engine import FeedDecisionEngine
from src.feed.depth_alignment import AlignedFrame
from src.feed.empty_trough_baseline import EmptyTroughBaseline
from src.feed.feed_monitor import FeedMonitor
from src.feed.volume_estimator import VolumeEstimator
from src.feed.weight_estimator import WeightEstimator


class TestFeedRGBDSystem(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp_dir.name) / "test_feed.db"

    def tearDown(self):
        try:
            self.temp_dir.cleanup()
        except Exception:
            pass

    def test_rgbd_camera_synthetic_generation(self):
        """Test RGBDCamera synthetic fallback produces valid aligned frames."""
        cam = RGBDCamera(camera_id="TEST-CAM", backend="synthetic", width=320, height=240)
        self.assertTrue(cam.is_opened())
        self.assertEqual(cam.active_backend, "synthetic")

        frame = cam.read_aligned_frame()
        self.assertIsNotNone(frame)
        self.assertIsInstance(frame, AlignedFrame)
        self.assertEqual(frame.rgb.shape, (240, 320, 3))
        self.assertEqual(frame.depth.shape, (240, 320))
        self.assertEqual(frame.depth.dtype, np.float32)

        # Depths should be within reasonable bounds (0.5m to 3.0m)
        self.assertGreater(frame.depth.min(), 0.4)
        self.assertLess(frame.depth.max(), 3.5)

    def test_empty_trough_baseline_subtraction(self):
        """Test baseline subtraction computes positive feed heights."""
        baseline_mgr = EmptyTroughBaseline(storage_dir=Path(self.temp_dir.name) / "baseline")
        baseline = np.full((100, 100), 1.65, dtype=np.float32)
        current = np.full((100, 100), 1.65, dtype=np.float32)
        # Put 20cm feed mound in center (depth decreases by 0.20m to 1.45m)
        current[30:70, 30:70] = 1.45

        height_map = baseline_mgr.compute_feed_height(current, baseline)
        self.assertAlmostEqual(height_map[0, 0], 0.0, places=3)
        self.assertAlmostEqual(height_map[50, 50], 0.20, places=3)

    def test_volume_and_weight_estimation(self):
        """Test integration of volume and density conversion for different feed types."""
        pixel_size = 0.01  # 1 cm per pixel -> 1 pixel = 0.0001 m^2
        vol_estimator = VolumeEstimator(pixel_size_m=pixel_size)

        # Uniform 0.10m height on a 50x50 pixel patch = 0.5m x 0.5m area = 0.25 m^2
        # Expected volume = 0.25 m^2 * 0.10m = 0.025 m^3 = 25 Liters
        height_map = np.zeros((100, 100), dtype=np.float32)
        height_map[25:75, 25:75] = 0.10

        vol_res = vol_estimator.estimate(height_map)
        self.assertAlmostEqual(vol_res.volume_m3, 0.025, places=4)
        self.assertAlmostEqual(vol_res.volume_liters, 25.0, places=1)

        # Test TMR weight (density ~450 kg/m3) -> 0.025 * 450 = 11.25 kg
        weight_estimator = WeightEstimator(default_feed_type="tmr")
        weight_res = weight_estimator.estimate(vol_res.volume_m3, feed_type="tmr")
        self.assertAlmostEqual(weight_res.weight_kg, 11.25, delta=0.5)

        # Test Silage weight (density ~600 kg/m3) -> 0.025 * 600 = 15.0 kg
        silage_res = weight_estimator.estimate(vol_res.volume_m3, feed_type="silage")
        self.assertAlmostEqual(silage_res.weight_kg, 15.0, delta=0.5)

    def test_accessibility_and_push_decision(self):
        """Test accessibility calculation and push_feed recommendation."""
        mapper = FeedAccessibilityMapper(cow_reach_m=0.30, pixel_size_m=0.01)
        # 100x100 trough, cow access from 'top'
        trough_mask = np.ones((100, 100), dtype=np.uint8)
        feed_mask = np.zeros((100, 100), dtype=np.uint8)
        height_map = np.zeros((100, 100), dtype=np.float32)

        # Place feed far from cow side (rows 60 to 90, which is > 30 reach px from row 0)
        feed_mask[60:90, 20:80] = 1
        height_map[60:90, 20:80] = 0.15

        access_map = mapper.analyze(feed_mask, trough_mask, height_map, cow_edge="top")
        self.assertTrue(access_map.needs_push)
        self.assertLess(access_map.accessibility_ratio, 0.20)

        # Decision engine should recommend 'push_feed'
        engine = FeedDecisionEngine(push_threshold_ratio=0.50)
        weight_est = WeightEstimator().estimate(0.05, feed_type="tmr")
        decision = engine.decide(weight_est, access_map, camera_id="CAM-1")
        self.assertEqual(decision.action, "push_feed")

    def test_feed_monitor_lifecycle_and_db(self):
        """Test FeedMonitor end-to-end processing and database persistence."""
        monitor = FeedMonitor(
            db_path=self.db_path,
            camera_id="CAM-TEST",
            trough_id="TR-01",
            backend="synthetic",
        )

        # Step 1: process a frame
        res = monitor.process_frame(save_db_interval=0.0)  # force immediate DB save
        self.assertGreater(res.weight_kg, 0.0)
        self.assertIn(res.recommended_action, ["no_action", "push_feed", "add_feed", "collect_leftover"])

        # Step 2: query status
        status = monitor.get_status()
        self.assertEqual(status["camera_id"], "CAM-TEST")
        self.assertEqual(status["trough_id"], "TR-01")

        # Step 3: query history
        history = monitor.get_history(limit=10)
        self.assertGreaterEqual(len(history), 1)
        self.assertEqual(history[0]["camera_id"], "CAM-TEST")

        # Step 4: approve action
        if res.measurement_id:
            ok = monitor.approve_action(res.measurement_id, user="Dr_Veterinarian")
            self.assertTrue(ok)


if __name__ == "__main__":
    unittest.main()
