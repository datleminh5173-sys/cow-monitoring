"""Detect ear tags on cow heads using YOLO object detection."""

from __future__ import annotations
from pathlib import Path
from typing import Optional
import numpy as np


class EarTagDetector:
    def __init__(self, model_path: Optional[str | Path] = None, device: str = '0'):
        self.model_path = model_path
        self.device = device

    def detect(self, frame: np.ndarray) -> list[dict]:
        """Detect ear tags. Returns list of {bbox, confidence, crop}."""
        raise NotImplementedError('Ear tag detector not yet trained')

