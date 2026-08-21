"""Extract lameness-specific features from gait analysis and pose data.

Builds feature vectors for the lameness classifier from GaitFeatures,
including derived metrics and temporal patterns.
"""

from __future__ import annotations
from dataclasses import dataclass
import numpy as np
from src.health.gait_analysis import GaitFeatures


@dataclass
class LamenessFeatureVector:
    """Feature vector for lameness classification."""
    track_id: int
    features: np.ndarray  # (N,) float32 feature vector
    feature_names: list[str]
    num_gait_cycles: int
    confidence: float


class LamenessFeatureExtractor:
    """Extract feature vectors from gait analysis results."""

    FEATURE_NAMES = [
        "stride_length_mean", "stride_length_cv", "step_symmetry",
        "velocity_mean", "velocity_cv", "head_bob_amplitude",
        "back_angle_mean", "back_angle_std", "stance_duration_ratio",
    ]

    def extract(self, gait: GaitFeatures) -> LamenessFeatureVector:
        stride_cv = gait.stride_length_std / max(gait.stride_length_mean, 1e-6)
        vel_cv = gait.velocity_std / max(gait.velocity_mean, 1e-6)
        features = np.array([
            gait.stride_length_mean, stride_cv, gait.step_symmetry,
            gait.velocity_mean, vel_cv, gait.head_bob_amplitude,
            gait.back_angle_mean, gait.back_angle_std, gait.stance_duration_ratio,
        ], dtype=np.float32)
        return LamenessFeatureVector(
            track_id=gait.track_id, features=features,
            feature_names=list(self.FEATURE_NAMES),
            num_gait_cycles=gait.num_frames, confidence=gait.confidence,
        )

