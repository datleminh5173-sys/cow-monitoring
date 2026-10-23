import unittest
import sys
import base64
import json
import cv2
import numpy as np
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
from src.live_stream.server import app, DETECT_IMPROVED_DIR, IMPROVED_DIR

class TestDetectAnnotation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        # Create a synthetic 640x480 test image in base64
        dummy_img = np.zeros((480, 640, 3), dtype=np.uint8)
        dummy_img[:] = (40, 50, 60)
        _, buf = cv2.imencode('.jpg', dummy_img)
        cls.b64_img = "data:image/jpeg;base64," + base64.b64encode(buf).decode('utf-8')

    def test_detect_improved_stats_endpoint(self):
        res = self.client.get("/api/detect_improved_stats")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("total_count", data)
        self.assertIn("recent_samples", data)
        self.assertIn("directory", data)
        self.assertIn("detect_framcai_tien", data["directory"])

    def test_save_detect_frame_separate_storage(self):
        # Record pose files count before detect save
        pose_manifest = IMPROVED_DIR / "manifest.json"
        pose_count_before = 0
        if pose_manifest.exists():
            try:
                pose_count_before = len(json.loads(pose_manifest.read_text(encoding="utf-8")))
            except Exception:
                pose_count_before = 0

        # Save a test detect frame with 2 rotated boxes
        payload = {
            "image_base64": self.b64_img,
            "objects": [
                {
                    "id": 1,
                    "box": [100.0, 120.0, 300.0, 280.0],
                    "angle": 15.0,
                    "cls_id": 0,
                    "name": "cow"
                },
                {
                    "id": 2,
                    "box": [350.0, 150.0, 550.0, 350.0],
                    "angle": -30.0,
                    "cls_id": 0,
                    "name": "cow"
                }
            ],
            "auto_learn": False
        }

        res = self.client.post("/api/save_detect_frame", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertIn("sample_id", data)
        sample_id = data["sample_id"]

        # Check saved image in detect folder
        img_path = DETECT_IMPROVED_DIR / "images" / f"{sample_id}.jpg"
        self.assertTrue(img_path.exists(), f"Image {img_path} should exist")

        # Check standard YOLO label in detect labels folder
        lbl_path = DETECT_IMPROVED_DIR / "labels" / f"{sample_id}.txt"
        self.assertTrue(lbl_path.exists(), f"Label {lbl_path} should exist")
        lines = lbl_path.read_text(encoding="utf-8").strip().split("\n")
        self.assertEqual(len(lines), 2)
        # Check standard format: cls cx cy w h (5 elements)
        parts = lines[0].split()
        self.assertEqual(len(parts), 5)
        self.assertEqual(parts[0], "0")

        # Check YOLO OBB label in detect labels_obb folder
        lbl_obb_path = DETECT_IMPROVED_DIR / "labels_obb" / f"{sample_id}.txt"
        self.assertTrue(lbl_obb_path.exists(), f"OBB label {lbl_obb_path} should exist")
        obb_lines = lbl_obb_path.read_text(encoding="utf-8").strip().split("\n")
        self.assertEqual(len(obb_lines), 2)
        # Check OBB format: cls x1 y1 x2 y2 x3 y4 x4 y4 (9 elements)
        obb_parts = obb_lines[0].split()
        self.assertEqual(len(obb_parts), 9)
        self.assertEqual(obb_parts[0], "0")

        # Check visual review overlay image
        vis_path = DETECT_IMPROVED_DIR / "visual_review" / f"{sample_id}_overlay.jpg"
        self.assertTrue(vis_path.exists(), f"Visual review {vis_path} should exist")

        # Verify that Pose storage was COMPLETELY UNTOUCHED!
        pose_count_after = 0
        if pose_manifest.exists():
            try:
                pose_count_after = len(json.loads(pose_manifest.read_text(encoding="utf-8")))
            except Exception:
                pose_count_after = 0
        self.assertEqual(pose_count_before, pose_count_after, "Pose manifest must NOT be modified by detect save!")

if __name__ == "__main__":
    unittest.main()
