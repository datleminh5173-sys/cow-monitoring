"""Estimate feed volume by integrating depth height maps.

Given a feed height map h(x,y) in meters and known pixel-to-meter resolution,
compute the total volume of feed:

    Volume = ∬ h(x, y) dx dy ≈ Σ h(x,y) × pixel_area

The pixel area depends on the camera intrinsics and the distance to the trough.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import numpy as np


@dataclass
class VolumeEstimate:
    """Result of a volume estimation."""

    volume_m3: float  # Total volume in cubic meters
    volume_liters: float  # Volume in liters (1 m³ = 1000 L)
    feed_area_m2: float  # Area covered by feed in square meters
    mean_height_m: float  # Average feed height in meters
    max_height_m: float  # Peak feed height
    pixel_count: int  # Number of pixels with valid feed height
    confidence: float  # Confidence score 0-1 based on data quality


class VolumeEstimator:
    """Estimate feed volume from depth height maps.

    Parameters
    ----------
    pixel_size_m : float
        Physical size of one pixel in meters at the trough surface.
        This is computed from camera intrinsics and known trough distance.
    min_height_m : float
        Minimum feed height to count (filters noise).
    max_height_m : float
        Maximum plausible feed height (trough depth).
    """

    def __init__(
        self,
        pixel_size_m: float = 0.002,
        min_height_m: float = 0.005,
        max_height_m: float = 0.40,
    ) -> None:
        self.pixel_size_m = pixel_size_m
        self.min_height_m = min_height_m
        self.max_height_m = max_height_m

    def estimate(
        self,
        height_map: np.ndarray,
        feed_mask: Optional[np.ndarray] = None,
    ) -> VolumeEstimate:
        """Estimate volume from a feed height map.

        Parameters
        ----------
        height_map : np.ndarray
            Feed height map (H, W) in meters. Produced by
            EmptyTroughBaseline.compute_feed_height().
        feed_mask : np.ndarray | None
            Optional binary mask. Volume is only computed within this mask.

        Returns
        -------
        VolumeEstimate
            Volume and diagnostic statistics.
        """
        h = height_map.copy()

        # Apply mask
        if feed_mask is not None:
            h[feed_mask == 0] = 0.0

        # Filter by height thresholds
        h[h < self.min_height_m] = 0.0
        h[h > self.max_height_m] = self.max_height_m

        valid_pixels = h > 0
        pixel_count = int(valid_pixels.sum())

        if pixel_count == 0:
            return VolumeEstimate(
                volume_m3=0.0,
                volume_liters=0.0,
                feed_area_m2=0.0,
                mean_height_m=0.0,
                max_height_m=0.0,
                pixel_count=0,
                confidence=0.0,
            )

        pixel_area = self.pixel_size_m ** 2

        # Volume = sum of (height × pixel_area) for all valid pixels
        volume_m3 = float(h.sum() * pixel_area)
        volume_liters = volume_m3 * 1000.0

        feed_area_m2 = pixel_count * pixel_area
        mean_height = float(h[valid_pixels].mean())
        max_height = float(h[valid_pixels].max())

        # Confidence based on coverage and height consistency
        total_mask_pixels = feed_mask.sum() if feed_mask is not None else (h.shape[0] * h.shape[1])
        coverage = pixel_count / max(total_mask_pixels, 1)
        height_cv = float(h[valid_pixels].std() / mean_height) if mean_height > 0 else 1.0
        confidence = min(1.0, coverage * (1.0 - min(height_cv, 1.0) * 0.3))

        return VolumeEstimate(
            volume_m3=volume_m3,
            volume_liters=volume_liters,
            feed_area_m2=feed_area_m2,
            mean_height_m=mean_height,
            max_height_m=max_height,
            pixel_count=pixel_count,
            confidence=confidence,
        )

    @staticmethod
    def compute_pixel_size(
        focal_length_px: float,
        distance_m: float,
    ) -> float:
        """Compute pixel physical size from camera intrinsics.

        Parameters
        ----------
        focal_length_px : float
            Camera focal length in pixels (from intrinsic matrix).
        distance_m : float
            Distance from camera to trough surface in meters.

        Returns
        -------
        float
            Physical size of one pixel in meters at the given distance.
        """
        return distance_m / focal_length_px

    @staticmethod
    def cross_section_volume(
        height_map: np.ndarray,
        pixel_size_m: float,
        n_sections: int = 10,
    ) -> float:
        """Alternative volume estimation using cross-section sampling.

        Divides the trough lengthwise into n sections, computes the cross-section
        area of each, then integrates along the length using the trapezoidal rule.
        This method is more robust for irregular trough shapes.

        Parameters
        ----------
        height_map : np.ndarray
            Feed height map (H, W) in meters.
        pixel_size_m : float
            Physical size of one pixel in meters.
        n_sections : int
            Number of cross-sections to sample.

        Returns
        -------
        float
            Volume in cubic meters.
        """
        h, w = height_map.shape

        # Sample cross-sections along the width (length of trough)
        section_positions = np.linspace(0, w - 1, n_sections, dtype=int)
        cross_areas = []

        for col in section_positions:
            section = height_map[:, col]
            # Cross-section area = sum of heights × pixel_size
            area = float(section[section > 0].sum()) * pixel_size_m
            cross_areas.append(area)

        # Trapezoidal integration along trough length
        section_spacing = (w * pixel_size_m) / (n_sections - 1) if n_sections > 1 else w * pixel_size_m
        volume = float(np.trapz(cross_areas, dx=section_spacing))

        return max(0.0, volume)

