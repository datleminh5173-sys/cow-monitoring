"""Segment feed regions within a trough using YOLO instance segmentation.

Produces pixel-level masks separating:
  - Class 0: Trough (the container itself)
  - Class 1: Feed (food present in trough)

The feed mask is essential for depth-based volume estimation — we only integrate
depth values within the feed mask, ignoring the empty trough surface.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

import numpy as np


@dataclass
class FeedSegmentation:
    """Result of feed segmentation for one trough."""

    trough_mask: np.ndarray  # Binary mask H×W — trough region
    feed_mask: np.ndarray  # Binary mask H×W — feed region within trough
    feed_area_ratio: float  # Fraction of trough area covered by feed
    confidence: float
    bbox: tuple[float, float, float, float]  # x1, y1, x2, y2 of trough


class FeedSegmenter:
    """YOLO segmentation model for trough / feed classification.

    Parameters
    ----------
    model_path : str | Path
        Path to a YOLO-seg model trained on trough+feed classes.
    conf_threshold : float
        Minimum confidence for segmentation predictions.
    device : str
        CUDA device or 'cpu'.
    """

    CLASS_TROUGH = 0
    CLASS_FEED = 1

    def __init__(
        self,
        model_path: str | Path,
        conf_threshold: float = 0.5,
        device: str = "0",
    ) -> None:
        self.model_path = Path(model_path)
        self.conf_threshold = conf_threshold
        self.device = device
        self._model = None

    def _load_model(self):
        if self._model is None:
            from ultralytics import YOLO

            self._model = YOLO(str(self.model_path))
        return self._model

    def segment(self, frame: np.ndarray) -> list[FeedSegmentation]:
        """Segment feed and trough regions in one frame.

        Parameters
        ----------
        frame : np.ndarray
            BGR image (H, W, 3).

        Returns
        -------
        list[FeedSegmentation]
            One entry per detected trough, each with trough_mask and feed_mask.
        """
        model = self._load_model()
        results = model(
            frame,
            conf=self.conf_threshold,
            device=self.device,
            verbose=False,
        )[0]

        h, w = frame.shape[:2]
        segments: list[FeedSegmentation] = []

        if results.boxes is None or results.masks is None:
            return segments

        # Group masks by trough
        trough_masks: list[tuple[np.ndarray, float, tuple]] = []
        feed_masks: list[np.ndarray] = []

        for i, box in enumerate(results.boxes):
            cls_id = int(box.cls.item())
            conf = float(box.conf.item())
            xyxy = tuple(box.xyxy[0].cpu().numpy().tolist())
            mask = results.masks[i].data.cpu().numpy().squeeze()

            # Resize mask to original frame size
            if mask.shape != (h, w):
                import cv2

                mask = cv2.resize(mask, (w, h), interpolation=cv2.INTER_NEAREST)

            binary_mask = (mask > 0.5).astype(np.uint8)

            if cls_id == self.CLASS_TROUGH:
                trough_masks.append((binary_mask, conf, xyxy))
            elif cls_id == self.CLASS_FEED:
                feed_masks.append(binary_mask)

        # Match feed masks to nearest trough
        for trough_mask, conf, bbox in trough_masks:
            combined_feed = np.zeros((h, w), dtype=np.uint8)
            for fm in feed_masks:
                overlap = np.logical_and(trough_mask, fm)
                if overlap.sum() > 0:
                    combined_feed = np.logical_or(combined_feed, fm).astype(np.uint8)

            trough_area = trough_mask.sum()
            feed_area = combined_feed.sum()
            ratio = float(feed_area / trough_area) if trough_area > 0 else 0.0

            segments.append(
                FeedSegmentation(
                    trough_mask=trough_mask,
                    feed_mask=combined_feed,
                    feed_area_ratio=ratio,
                    confidence=conf,
                    bbox=bbox,
                )
            )

        return segments

