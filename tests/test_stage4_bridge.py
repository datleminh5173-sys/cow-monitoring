import csv
import tempfile
import unittest
from pathlib import Path

from scripts.prepare_stage4_runtime_dataset import quality
from src.pipeline.track_pose import box_iou, csv_header, greedy_matches


class Stage4BridgeTests(unittest.TestCase):
    def test_iou_and_one_to_one_matching(self):
        tracks = [[0, 0, 10, 10], [20, 20, 30, 30]]
        poses = [[1, 1, 9, 9], [21, 21, 29, 29]]
        self.assertAlmostEqual(box_iou(tracks[0], poses[0]), 0.64)
        self.assertEqual(greedy_matches(tracks, poses, 0.3), {0: 0, 1: 1})

    def test_quality_reads_runtime_schema(self):
        names = ["pose_00", "pose_01"]
        header = csv_header(names)
        row = ["video", 0, 7, 0.9, 0, 0, 10, 10, 1, 2, 0.9, 3, 4, 0.1]
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "track.csv"
            with path.open("w", encoding="utf-8", newline="") as stream:
                writer = csv.writer(stream)
                writer.writerow(header)
                writer.writerow(row)
            frames, visible, video, track_id = quality(path, names)
        self.assertEqual(frames, 1)
        self.assertEqual(visible, 0.5)
        self.assertEqual(video, "video")
        self.assertEqual(track_id, "7")


if __name__ == "__main__":
    unittest.main()

