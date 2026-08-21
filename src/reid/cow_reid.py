"""Cow appearance-based re-identification using learned embeddings.

Extracts visual features from cow crops and matches against a gallery.
Only used when RFID/ear tags are unavailable.
"""

from __future__ import annotations
from pathlib import Path
from typing import Optional
import numpy as np


class CowReID:
    def __init__(self, model_path: Optional[str | Path] = None, device: str = '0'):
        self.model_path = model_path
        self.device = device
        self._model = None

    def extract_embedding(self, crop: np.ndarray) -> np.ndarray:
        """Extract appearance embedding from a cow crop image."""
        raise NotImplementedError('ReID model not yet trained')

    def match(self, query: np.ndarray, gallery: list[np.ndarray],
              threshold: float = 0.7) -> list[tuple[int, float]]:
        """Match query embedding against gallery. Returns (index, similarity) pairs."""
        raise NotImplementedError('ReID model not yet trained')

