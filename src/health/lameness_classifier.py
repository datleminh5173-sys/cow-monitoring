"""Classify lameness severity from extracted features.

Supports binary (normal/lame) and ordinal (normal/mild/moderate/severe)
classification. Wraps the logic from the existing src/behavior/train_lameness.py.

IMPORTANT: All predictions carry a 'development_only_not_clinically_validated' flag.
"""

from __future__ import annotations
from dataclasses import dataclass
from pathlib import Path
from typing import Optional
import json
import numpy as np


@dataclass
class LamenessPrediction:
    track_id: int
    label: str  # 'normal', 'mild', 'moderate', 'severe'
    score: float  # 0-1, higher = more lame
    confidence: float
    clinically_validated: bool = False  # ALWAYS False until veterinary validation


class LamenessClassifier:
    def __init__(self, model_path: Optional[str | Path] = None, task: str = 'binary'):
        self.model_path = Path(model_path) if model_path else None
        self.task = task
        self._model = None

    def predict(self, features: np.ndarray, track_id: int = 0) -> LamenessPrediction:
        # Placeholder â€” will be implemented when model is trained
        score = 0.0
        label = 'normal'
        return LamenessPrediction(
            track_id=track_id, label=label, score=score,
            confidence=0.0, clinically_validated=False,
        )

