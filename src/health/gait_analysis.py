"""Gait analysis from tracked cow keypoint sequences.

Extracts gait features (stride length, step symmetry, velocity, head bob) from
temporal keypoint sequences. These features are inputs to the lameness classifier.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import numpy as np


@dataclass
class GaitFeatures:
    """Extracted gait features for one cow walking sequence."""

    track_id: int
    num_frames: int
    stride_length_mean: float
    stride_length_std: float
    step_symmetry: float  # 0 = perfectly symmetric, higher = more asymmetric
    velocity_mean: float  # pixels/frame
    velocity_std: float
    head_bob_amplitude: float  # Vertical head movement amplitude
    back_angle_mean: float  # Average back arch angle in degrees
    back_angle_std: float
    stance_duration_ratio: float  # Time with feet on ground vs moving
    confidence: float


class GaitAnalyzer:
    """Extract gait features from keypoint time series.

    Parameters
    ----------
    min_frames : int
        Minimum number of frames for a valid gait analysis.
    keypoint_names : list[str] | None
        Names of keypoints in order. If None, uses default cow18 schema.
    """

    # Key keypoint indices for gait (cow18 schema defaults)
    DEFAULT_HEAD_IDX = 0
    DEFAULT_SPINE_IDX = 5
    DEFAULT_HIP_L_IDX = 7
    DEFAULT_HIP_R_IDX = 8
    DEFAULT_HOOF_FL_IDX = 13
    DEFAULT_HOOF_FR_IDX = 14
    DEFAULT_HOOF_BL_IDX = 15
    DEFAULT_HOOF_BR_IDX = 16

    def __init__(
        self,
        min_frames: int = 30,
        keypoint_names: Optional[list[str]] = None,
    ) -> None:
        self.min_frames = min_frames
        self.keypoint_names = keypoint_names

    def analyze(
        self,
        keypoints: np.ndarray,
        confidences: np.ndarray,
        min_confidence: float = 0.3,
    ) -> Optional[GaitFeatures]:
        """Analyze gait from a keypoint sequence.

        Parameters
        ----------
        keypoints : np.ndarray
            Shape (T, K, 2) — T frames, K keypoints, (x, y) coordinates.
        confidences : np.ndarray
            Shape (T, K) — Per-keypoint confidence values.
        min_confidence : float
            Minimum confidence to consider a keypoint visible.

        Returns
        -------
        GaitFeatures | None
            Extracted features, or None if insufficient data.
        """
        t, k, _ = keypoints.shape

        if t < self.min_frames:
            return None

        # Filter frames where key joints are visible
        head_conf = confidences[:, self.DEFAULT_HEAD_IDX]
        valid_frames = head_conf >= min_confidence

        if valid_frames.sum() < self.min_frames:
            return None

        kp = keypoints[valid_frames]

        # Head vertical movement (bob)
        head_y = kp[:, self.DEFAULT_HEAD_IDX, 1]
        head_bob = float(np.std(head_y)) if len(head_y) > 1 else 0.0

        # Velocity from hip midpoint
        hip_l = kp[:, self.DEFAULT_HIP_L_IDX]
        hip_r = kp[:, self.DEFAULT_HIP_R_IDX]
        center = (hip_l + hip_r) / 2.0
        displacements = np.linalg.norm(np.diff(center, axis=0), axis=1)
        vel_mean = float(displacements.mean()) if len(displacements) > 0 else 0.0
        vel_std = float(displacements.std()) if len(displacements) > 0 else 0.0

        # Back angle (spine to hip line)
        spine = kp[:, self.DEFAULT_SPINE_IDX]
        hip_center = center
        dx = hip_center[:, 0] - spine[:, 0]
        dy = hip_center[:, 1] - spine[:, 1]
        back_angles = np.degrees(np.arctan2(dy, dx))
        back_mean = float(np.mean(back_angles))
        back_std = float(np.std(back_angles))

        # Stride analysis from hooves
        hoof_fl = kp[:, self.DEFAULT_HOOF_FL_IDX]
        hoof_fr = kp[:, self.DEFAULT_HOOF_FR_IDX]

        stride_lengths = np.linalg.norm(np.diff(hoof_fl, axis=0), axis=1)
        stride_mean = float(stride_lengths.mean()) if len(stride_lengths) > 0 else 0.0
        stride_std = float(stride_lengths.std()) if len(stride_lengths) > 0 else 0.0

        # Step symmetry (L vs R hoof displacement)
        disp_l = np.linalg.norm(np.diff(hoof_fl, axis=0), axis=1)
        disp_r = np.linalg.norm(np.diff(hoof_fr, axis=0), axis=1)
        min_len = min(len(disp_l), len(disp_r))
        if min_len > 0:
            symmetry = float(np.mean(np.abs(disp_l[:min_len] - disp_r[:min_len])))
        else:
            symmetry = 0.0

        return GaitFeatures(
            track_id=0,
            num_frames=int(valid_frames.sum()),
            stride_length_mean=stride_mean,
            stride_length_std=stride_std,
            step_symmetry=symmetry,
            velocity_mean=vel_mean,
            velocity_std=vel_std,
            head_bob_amplitude=head_bob,
            back_angle_mean=back_mean,
            back_angle_std=back_std,
            stance_duration_ratio=0.0,  # TODO: detect stance vs swing phases
            confidence=float(confidences[valid_frames].mean()),
        )

