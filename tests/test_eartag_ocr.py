"""
Unit tests for Cow Ear Tag Character Recognition (OCR) Engine,
Temporal Multi-Frame Stabilization in CowTrack, and Visualizer Rendering.
"""

from __future__ import annotations

import sys
from pathlib import Path
import unittest
import numpy as np

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
if str(WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKSPACE_ROOT))

from src.live_stream.ocr_engine import EarTagOCREngine
from src.live_stream.tracker import CowTrack
from src.live_stream.visualizer import Visualizer
from src.live_stream.config import LiveConfig


class EarTagOCRTests(unittest.TestCase):
    def setUp(self):
        self.engine = EarTagOCREngine()

    def test_ocr_engine_initialization(self):
        self.assertTrue(self.engine.is_available, "OCR Engine model should be loaded and ready.")
        self.assertGreater(len(self.engine.idx_to_char), 5, "Vocab should contain decoded characters.")
        # Ensure integer keys
        for k in self.engine.idx_to_char.keys():
            self.assertIsInstance(k, int, "idx_to_char keys must be integers.")

    def test_ocr_engine_empty_or_invalid_crop(self):
        # Empty array
        text, conf = self.engine.read_tag(np.zeros((0, 0, 3), dtype=np.uint8))
        self.assertEqual(text, "")
        self.assertEqual(conf, 0.0)

        # Tiny array (< 8x8)
        text, conf = self.engine.read_tag(np.zeros((4, 4, 3), dtype=np.uint8))
        self.assertEqual(text, "")
        self.assertEqual(conf, 0.0)

    def test_ocr_engine_real_crop_inference(self):
        # Test on a real crop from dataset if available
        sample_path = WORKSPACE_ROOT / "data/processed/eartag_ocr/images"
        val_labels = WORKSPACE_ROOT / "data/processed/eartag_ocr/labels_val.txt"
        if val_labels.exists():
            import cv2
            with open(val_labels, "r", encoding="utf-8") as f:
                first_line = f.readline().strip().split("\t")
            if len(first_line) == 2:
                rel_p, gt = first_line
                img = cv2.imread(str(sample_path / rel_p))
                if img is not None:
                    pred_text, conf = self.engine.read_tag(img)
                    self.assertIsInstance(pred_text, str)
                    self.assertIsInstance(conf, float)
                    self.assertGreaterEqual(conf, 0.0)
                    self.assertLessEqual(conf, 1.0)
                    self.assertTrue(isinstance(pred_text, str))

    def test_cowtrack_eartag_stabilization(self):
        box = [100.0, 100.0, 300.0, 400.0]
        trk = CowTrack(track_id=1, box=box, conf=0.92)

        self.assertIsNone(trk.eartag)
        self.assertFalse(trk.is_eartag_locked)

        # Feed multiple readings (some noisy, some dominant)
        trk.update_eartag("68046", 0.95)
        self.assertEqual(trk.eartag, "68046")

        trk.update_eartag("68046", 0.90)
        # 1 blurred frame with missing digit
        trk.update_eartag("6804", 0.40)

        # The consensus should remain the full tag "68046" and lock permanently
        self.assertEqual(trk.eartag, "68046")
        self.assertTrue(trk.is_eartag_locked)
        self.assertEqual(trk.display_name, "Bò #68046")
        self.assertGreaterEqual(trk.eartag_conf, 0.90)

        # Check health summary export
        summary = trk.get_health_summary()
        self.assertIn("eartag", summary)
        self.assertEqual(summary["eartag"], "68046")
        self.assertIn("is_eartag_locked", summary)
        self.assertTrue(summary["is_eartag_locked"])
        self.assertEqual(summary["display_name"], "Bò #68046")

    def test_ocr_engine_batch_processing(self):
        # Test batch processing with synthetic crops
        crop1 = np.full((32, 128, 3), 200, dtype=np.uint8)
        crop2 = np.full((32, 128, 3), 150, dtype=np.uint8)
        results = self.engine.read_tags_batch([crop1, crop2])
        self.assertEqual(len(results), 2)
        for text, conf in results:
            self.assertIsInstance(text, str)
            self.assertIsInstance(conf, float)

    def test_visualizer_renders_eartag(self):
        viz = Visualizer()
        config = LiveConfig()
        config.layer_eartag = True

        dummy_frame = np.zeros((480, 640, 3), dtype=np.uint8)
        boxes = np.array([[100, 100, 400, 400]], dtype=np.float32)
        confs = np.array([0.90], dtype=np.float32)
        clses = np.array([0], dtype=np.int32)
        t_ids = np.array([1], dtype=np.int32)

        eartags = [
            {
                "box": np.array([120, 110, 160, 150], dtype=np.float32),
                "conf": 0.92,
                "cow_id": 1,
                "tag_text": "68046",
                "ocr_conf": 0.94,
                "is_locked": True,
            }
        ]

        rendered = viz.render(
            dummy_frame, config, boxes, confs, clses, t_ids,
            eartags=eartags
        )
        self.assertEqual(rendered.shape, dummy_frame.shape)
        # Ensure canvas is not completely blank (elements were drawn)
        self.assertGreater(int(rendered.sum()), 0)


if __name__ == "__main__":
    unittest.main()
