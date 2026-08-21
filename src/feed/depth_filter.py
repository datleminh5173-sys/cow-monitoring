"""Filter and clean depth maps for reliable volume estimation.

Raw depth maps from RGB-D cameras contain noise, holes (missing data), reflective
artifacts, and edge discontinuities. This module provides a processing pipeline to
produce a clean depth surface suitable for volume integration.

Pipeline:
  1. Remove outliers beyond min/max thresholds
  2. Fill small holes via inpainting or interpolation
  3. Apply bilateral or median filter to smooth while preserving edges
  4. Optionally apply temporal averaging across multiple frames
"""

from __future__ import annotations

from typing import Optional

import numpy as np


class DepthFilter:
    """Clean and filter depth maps.

    Parameters
    ----------
    min_depth : float
        Minimum valid depth in meters.
    max_depth : float
        Maximum valid depth in meters.
    hole_fill_kernel : int
        Kernel size for hole filling (must be odd). 0 disables.
    smooth_kernel : int
        Kernel size for smoothing (must be odd). 0 disables.
    temporal_window : int
        Number of frames for temporal averaging. 1 disables.
    """

    def __init__(
        self,
        min_depth: float = 0.1,
        max_depth: float = 2.0,
        hole_fill_kernel: int = 5,
        smooth_kernel: int = 5,
        temporal_window: int = 1,
    ) -> None:
        self.min_depth = min_depth
        self.max_depth = max_depth
        self.hole_fill_kernel = hole_fill_kernel
        self.smooth_kernel = smooth_kernel
        self.temporal_window = temporal_window
        self._buffer: list[np.ndarray] = []

    def filter(
        self,
        depth: np.ndarray,
        mask: Optional[np.ndarray] = None,
    ) -> np.ndarray:
        """Apply the full depth filtering pipeline.

        Parameters
        ----------
        depth : np.ndarray
            Depth map in meters (H, W) float32.
        mask : np.ndarray | None
            Optional binary mask — only process depth within this region.

        Returns
        -------
        np.ndarray
            Filtered depth map (H, W) float32. Invalid pixels are 0.
        """
        filtered = depth.copy()

        # 1. Threshold outliers
        filtered[(filtered < self.min_depth) | (filtered > self.max_depth)] = 0.0

        # 2. Apply region mask
        if mask is not None:
            filtered[mask == 0] = 0.0

        # 3. Fill holes
        if self.hole_fill_kernel > 0:
            filtered = self._fill_holes(filtered)

        # 4. Smooth
        if self.smooth_kernel > 0:
            filtered = self._smooth(filtered)

        # 5. Temporal averaging
        if self.temporal_window > 1:
            filtered = self._temporal_average(filtered)

        return filtered

    def _fill_holes(self, depth: np.ndarray) -> np.ndarray:
        """Fill zero-valued holes using OpenCV inpainting."""
        import cv2

        # Create inpainting mask (holes = where depth is 0)
        hole_mask = (depth == 0).astype(np.uint8)

        if hole_mask.sum() == 0:
            return depth

        # Normalize depth to uint16 for inpainting
        valid = depth[depth > 0]
        if len(valid) == 0:
            return depth

        d_min, d_max = valid.min(), valid.max()
        d_range = d_max - d_min if d_max > d_min else 1.0
        normalized = ((depth - d_min) / d_range * 65535).astype(np.uint16)

        inpainted = cv2.inpaint(
            normalized,
            hole_mask,
            inpaintRadius=self.hole_fill_kernel,
            flags=cv2.INPAINT_NS,
        )

        # Convert back to meters
        result = inpainted.astype(np.float32) / 65535.0 * d_range + d_min
        result[depth == 0] = result[depth == 0]  # Only fill holes
        result[(result < self.min_depth) | (result > self.max_depth)] = 0.0

        return result

    def _smooth(self, depth: np.ndarray) -> np.ndarray:
        """Apply bilateral filter to smooth while preserving trough edges."""
        import cv2

        valid_mask = depth > 0
        if not valid_mask.any():
            return depth

        # Bilateral filter preserves edges better than Gaussian
        smoothed = cv2.bilateralFilter(
            depth.astype(np.float32),
            d=self.smooth_kernel,
            sigmaColor=0.05,
            sigmaSpace=self.smooth_kernel,
        )

        # Restore zero regions
        smoothed[~valid_mask] = 0.0
        return smoothed

    def _temporal_average(self, depth: np.ndarray) -> np.ndarray:
        """Average depth across recent frames to reduce noise."""
        self._buffer.append(depth.copy())
        if len(self._buffer) > self.temporal_window:
            self._buffer.pop(0)

        if len(self._buffer) == 1:
            return depth

        stack = np.stack(self._buffer, axis=0)

        # Average only non-zero values
        valid_count = (stack > 0).sum(axis=0).astype(np.float32)
        valid_count[valid_count == 0] = 1.0  # avoid division by zero
        averaged = stack.sum(axis=0) / valid_count

        return averaged.astype(np.float32)

    def reset_buffer(self) -> None:
        """Clear temporal averaging buffer."""
        self._buffer.clear()

