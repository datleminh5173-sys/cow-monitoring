"""Detect feed trough regions in camera frames using YOLO detection.

The trough detector locates the bounding box of each feed trough visible in the
camera view. This is the first step in the feed monitoring pipeline: before we can
measure how much feed is present, we need to know *where* the trough is.

Typical usage:
    detector = TroughDetector("models/feed/feed_segmentation_best.pt")
    troughs = detector.detect(frame)
    for t in troughs:
        print(t.bbox, t.confidence)
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

import numpy as np


@dataclass
class TroughDetection:
    """A single detected trough region."""

    bbox: tuple[float, float, float, float]  # x1, y1, x2, y2
    confidence: float
    class_id: int = 0  # 0 = trough
    mask: Optional[np.ndarray] = field(default=None, repr=False)


class TroughDetector:
    """YOLO-based feed trough detector.

    Parameters
    ----------
    model_path : str | Path
        Path to the YOLO detection / segmentation weights.
    conf_threshold : float
        Minimum detection confidence.
    device : str
        CUDA device (e.g. '0') or 'cpu'.
    """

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
        """Lazy-load YOLO model."""
        if self._model is None:
            from ultralytics import YOLO

            self._model = YOLO(str(self.model_path))
        return self._model

    def detect(self, frame: np.ndarray) -> list[TroughDetection]:
        """Detect troughs in a single BGR frame.

        Parameters
        ----------
        frame : np.ndarray
            BGR image (H, W, 3).

        Returns
        -------
        list[TroughDetection]
            Detected trough regions sorted by confidence descending.
        """
        model = self._load_model()
        results = model(
            frame,
            conf=self.conf_threshold,
            device=self.device,
            verbose=False,
        )[0]

        detections: list[TroughDetection] = []
        if results.boxes is not None:
            for i, box in enumerate(results.boxes):
                cls_id = int(box.cls.item())
                conf = float(box.conf.item())
                xyxy = box.xyxy[0].cpu().numpy().tolist()
                mask = None
                if results.masks is not None and i < len(results.masks):
                    mask = results.masks[i].data.cpu().numpy().squeeze()
                detections.append(
                    TroughDetection(
                        bbox=tuple(xyxy),
                        confidence=conf,
                        class_id=cls_id,
                        mask=mask,
                    )
                )
        return sorted(detections, key=lambda d: d.confidence, reverse=True)

