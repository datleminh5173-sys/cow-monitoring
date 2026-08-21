"""Manage empty-trough depth baselines for volume subtraction.

Before measuring feed volume, we need a reference depth map of the empty trough.
The difference between the empty-trough baseline and the current depth gives the
height of the feed layer:

    h(x, y) = depth_empty(x, y) - depth_current(x, y)

This module captures, stores, loads, and validates baseline depth maps.
"""

from __future__ import annotations

from pathlib import Path
from typing import Optional

import numpy as np


class EmptyTroughBaseline:
    """Manage empty trough depth baseline for feed height calculation.

    Parameters
    ----------
    storage_dir : str | Path
        Directory to store/load baseline .npy files.
    num_calibration_frames : int
        Number of frames to average for baseline capture.
    """

    def __init__(
        self,
        storage_dir: str | Path = "data/raw/feed_rgbd/empty_trough",
        num_calibration_frames: int = 30,
    ) -> None:
        self.storage_dir = Path(storage_dir)
        self.storage_dir.mkdir(parents=True, exist_ok=True)
        self.num_calibration_frames = num_calibration_frames
        self._capture_buffer: list[np.ndarray] = []

    def baseline_path(self, camera_id: str, trough_id: str = "default") -> Path:
        """Get the file path for a specific baseline."""
        return self.storage_dir / f"baseline_{camera_id}_{trough_id}.npy"

    def load(self, camera_id: str, trough_id: str = "default") -> Optional[np.ndarray]:
        """Load a previously saved baseline depth map.

        Returns None if no baseline exists for this camera/trough.
        """
        path = self.baseline_path(camera_id, trough_id)
        if path.exists():
            return np.load(str(path))
        return None

    def save(self, baseline: np.ndarray, camera_id: str, trough_id: str = "default") -> Path:
        """Save a baseline depth map to disk."""
        path = self.baseline_path(camera_id, trough_id)
        np.save(str(path), baseline)
        return path

    def add_calibration_frame(self, depth: np.ndarray) -> Optional[np.ndarray]:
        """Add a depth frame to the calibration buffer.

        When enough frames are collected, computes and returns the averaged baseline.

        Returns
        -------
        np.ndarray | None
            Averaged baseline if buffer is full, else None.
        """
        self._capture_buffer.append(depth.copy())

        if len(self._capture_buffer) >= self.num_calibration_frames:
            baseline = self._compute_baseline()
            self._capture_buffer.clear()
            return baseline

        return None

    def _compute_baseline(self) -> np.ndarray:
        """Compute robust baseline from buffered frames using median."""
        stack = np.stack(self._capture_buffer, axis=0)

        # Use median instead of mean for robustness against outliers
        baseline = np.median(stack, axis=0).astype(np.float32)

        return baseline

    def compute_feed_height(
        self,
        current_depth: np.ndarray,
        baseline: np.ndarray,
        feed_mask: Optional[np.ndarray] = None,
    ) -> np.ndarray:
        """Compute feed height map by subtracting current depth from baseline.

        h(x,y) = baseline(x,y) - current(x,y)

        Positive values indicate feed above trough surface.

        Parameters
        ----------
        current_depth : np.ndarray
            Current depth map (H, W) in meters.
        baseline : np.ndarray
            Empty-trough baseline (H, W) in meters.
        feed_mask : np.ndarray | None
            Binary mask of feed region. If provided, height is 0 outside.

        Returns
        -------
        np.ndarray
            Feed height map (H, W) in meters. Negative/invalid values are 0.
        """
        height = baseline - current_depth

        # Clamp negative values (deeper than baseline = no feed)
        height[height < 0] = 0.0

        # Zero out regions with invalid depth
        height[(current_depth == 0) | (baseline == 0)] = 0.0

        # Apply feed mask
        if feed_mask is not None:
            height[feed_mask == 0] = 0.0

        return height

    @property
    def capture_progress(self) -> float:
        """Fraction of calibration frames collected (0.0 to 1.0)."""
        return len(self._capture_buffer) / self.num_calibration_frames

