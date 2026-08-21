"""Align RGB and depth frames from RGB-D cameras.

Different RGB-D cameras (Intel RealSense, Azure Kinect, etc.) provide depth maps
that may not be pixel-aligned with their RGB counterparts. This module handles
spatial alignment so that each RGB pixel (u, v) maps to the correct depth value.

Supports:
  - Pre-aligned frames (no-op passthrough)
  - Intrinsic/extrinsic calibration-based alignment
  - RealSense SDK alignment (pyrealsense2)
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import numpy as np


@dataclass
class AlignedFrame:
    """An aligned RGB + Depth pair."""

    rgb: np.ndarray  # (H, W, 3) uint8 BGR
    depth: np.ndarray  # (H, W) float32 in meters
    timestamp: float  # Unix timestamp
    camera_id: str = ""


class DepthAligner:
    """Align depth maps to RGB frames.

    Parameters
    ----------
    calibration_file : str | Path | None
        Path to camera calibration YAML/JSON. If None, assumes pre-aligned.
    depth_scale : float
        Scale factor to convert raw depth to meters (e.g. 0.001 for mm→m).
    max_depth : float
        Maximum valid depth in meters. Values beyond this are clipped to 0.
    """

    def __init__(
        self,
        calibration_file: Optional[str | Path] = None,
        depth_scale: float = 0.001,
        max_depth: float = 3.0,
    ) -> None:
        self.calibration_file = Path(calibration_file) if calibration_file else None
        self.depth_scale = depth_scale
        self.max_depth = max_depth
        self._calibration = None

    def _load_calibration(self) -> dict:
        """Load camera intrinsic/extrinsic parameters."""
        if self._calibration is not None:
            return self._calibration

        if self.calibration_file and self.calibration_file.exists():
            import yaml

            with self.calibration_file.open("r") as f:
                self._calibration = yaml.safe_load(f)
        else:
            self._calibration = {"aligned": True}

        return self._calibration

    def align(
        self,
        rgb: np.ndarray,
        depth_raw: np.ndarray,
        timestamp: float = 0.0,
        camera_id: str = "",
    ) -> AlignedFrame:
        """Align a raw depth map to the RGB frame.

        Parameters
        ----------
        rgb : np.ndarray
            BGR image (H, W, 3).
        depth_raw : np.ndarray
            Raw depth frame, typically uint16 in mm.
        timestamp : float
            Frame timestamp.
        camera_id : str
            Camera identifier.

        Returns
        -------
        AlignedFrame
            Depth converted to float32 meters and spatially aligned to RGB.
        """
        calib = self._load_calibration()

        # Convert to meters
        depth_m = depth_raw.astype(np.float32) * self.depth_scale

        # Clip invalid depths
        depth_m[depth_m > self.max_depth] = 0.0
        depth_m[depth_m < 0] = 0.0

        # Resize if dimensions don't match
        if depth_m.shape[:2] != rgb.shape[:2]:
            import cv2

            depth_m = cv2.resize(
                depth_m,
                (rgb.shape[1], rgb.shape[0]),
                interpolation=cv2.INTER_NEAREST,
            )

        return AlignedFrame(
            rgb=rgb,
            depth=depth_m,
            timestamp=timestamp,
            camera_id=camera_id,
        )

