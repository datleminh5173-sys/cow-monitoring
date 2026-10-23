import unittest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.live_stream.video_source import VideoSource
from src.live_stream.config import WORKSPACE_ROOT

class TestPlayerControls(unittest.TestCase):
    def setUp(self):
        self.vs = VideoSource(WORKSPACE_ROOT)
        self.vs.start()

    def tearDown(self):
        self.vs.stop()

    def test_step_and_jump(self):
        if self.vs.frame_count <= 0:
            print("No test video present, skipping file read.")
            return

        # Initial frame index
        self.assertEqual(self.vs.current_frame_idx, 0)

        # Step +1 frame
        ok = self.vs.step_frame(1)
        self.assertTrue(ok)
        self.assertTrue(self.vs.is_paused)
        self.assertTrue(self.vs.needs_frame_process)
        self.assertEqual(self.vs.current_frame_idx, 1)

        # Step +5 frames
        ok = self.vs.step_frame(5)
        self.assertTrue(ok)
        self.assertEqual(self.vs.current_frame_idx, 6)

        # Step -2 frames
        ok = self.vs.step_frame(-2)
        self.assertTrue(ok)
        self.assertEqual(self.vs.current_frame_idx, 4)

        # Jump +5 seconds
        was_paused = self.vs.is_paused
        ok = self.vs.jump_seconds(5.0)
        self.assertTrue(ok)
        self.assertEqual(self.vs.is_paused, was_paused)
        self.assertTrue(self.vs.current_frame_idx > 4)

        # Seek percent
        ok = self.vs.seek_percent(50.0)
        self.assertTrue(ok)
        expected_mid = int(0.5 * (self.vs.frame_count - 1))
        self.assertEqual(self.vs.current_frame_idx, expected_mid)

        # State dict check
        st = self.vs.get_player_state()
        self.assertIn("current_frame", st)
        self.assertIn("total_frames", st)
        self.assertIn("progress_percent", st)
        self.assertIn("is_paused", st)

    def test_instant_video_switch_and_playlist(self):
        import time
        vids = self.vs.get_discovered_videos()
        self.assertGreater(len(vids), 0)

        # Benchmark video switching speed
        t0 = time.perf_counter()
        ok, name = self.vs.next_video()
        t_elapsed_ms = (time.perf_counter() - t0) * 1000
        self.assertTrue(ok)
        self.assertLess(t_elapsed_ms, 150)  # Must switch in sub-150ms

        # Benchmark O(1) playlist lookup
        self.assertEqual(self.vs.current_index, 1 if len(vids) > 1 else 0)

        # Test add uploaded video
        fake_upload = {
            "name": "test_upload_fast.mp4",
            "path": str(WORKSPACE_ROOT / "runs" / "detect_demo_test" / "test_upload_fast.mp4"),
            "size_mb": 12.5,
            "folder": "detect_demo_test",
            "is_long": False,
            "duration_str": "15.0s"
        }
        self.vs.add_uploaded_video(fake_upload)
        self.assertEqual(self.vs.playlist[0]["name"], "test_upload_fast.mp4")
        self.assertEqual(self.vs.current_index, 0)

    def test_fps_controls(self):
        self.vs.set_target_fps(60)
        self.assertEqual(self.vs.target_fps, 60.0)
        st = self.vs.get_player_state()
        self.assertEqual(st["target_fps"], 60)

        self.vs.set_target_fps(999)
        self.assertEqual(self.vs.target_fps, 999.0)

        ret, frame = self.vs.read_next_frame()
        self.assertTrue(ret)
        self.assertIsNotNone(frame)
        self.assertTrue(hasattr(self.vs, "is_new_frame"))

if __name__ == "__main__":
    unittest.main()
