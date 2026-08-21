"""Map feed accessibility zones relative to cow positions.

Determines which portions of feed in the trough are reachable by cows,
which portions are pushed away (out of reach), and which areas are blocked.

This feeds into the decision engine to determine actions like:
  - push_feed: Feed exists but is out of cow reach
  - add_feed: Feed is depleted in accessible zones
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import numpy as np


@dataclass
class AccessibilityZone:
    """A zone within the trough classified by accessibility."""

    zone_id: int
    zone_type: str  # 'accessible', 'out_of_reach', 'blocked', 'empty'
    area_m2: float
    feed_weight_kg: float  # Estimated feed weight in this zone
    center_x: float  # Zone center in image coords
    center_y: float


@dataclass
class AccessibilityMap:
    """Complete accessibility analysis for one trough."""

    zones: list[AccessibilityZone]
    total_feed_kg: float
    accessible_feed_kg: float
    out_of_reach_feed_kg: float
    accessibility_ratio: float  # accessible / total (0-1)
    needs_push: bool  # True if significant feed is out of reach
    needs_refill: bool  # True if total accessible feed is below threshold
    heatmap: Optional[np.ndarray] = None  # (H, W) float, 0=empty, 1=accessible, 0.5=out_of_reach


class FeedAccessibilityMapper:
    """Analyze feed accessibility relative to the trough edge (cow side).

    Parameters
    ----------
    cow_reach_m : float
        Maximum distance (in meters) a cow can reach into the trough.
    push_threshold_ratio : float
        If more than this fraction of feed is out of reach, flag needs_push.
    refill_threshold_kg : float
        If accessible feed drops below this weight, flag needs_refill.
    pixel_size_m : float
        Physical size of one pixel in meters.
    """

    def __init__(
        self,
        cow_reach_m: float = 0.40,
        push_threshold_ratio: float = 0.30,
        refill_threshold_kg: float = 5.0,
        pixel_size_m: float = 0.002,
    ) -> None:
        self.cow_reach_m = cow_reach_m
        self.push_threshold_ratio = push_threshold_ratio
        self.refill_threshold_kg = refill_threshold_kg
        self.pixel_size_m = pixel_size_m

    def analyze(
        self,
        feed_mask: np.ndarray,
        trough_mask: np.ndarray,
        height_map: np.ndarray,
        cow_edge: str = "top",
        density_kg_m3: float = 450.0,
    ) -> AccessibilityMap:
        """Analyze feed accessibility.

        Parameters
        ----------
        feed_mask : np.ndarray
            Binary mask (H, W) of feed regions.
        trough_mask : np.ndarray
            Binary mask (H, W) of the trough.
        height_map : np.ndarray
            Feed height map (H, W) in meters.
        cow_edge : str
            Which edge of the image cows access from: 'top', 'bottom', 'left', 'right'.
        density_kg_m3 : float
            Feed density for weight calculation.

        Returns
        -------
        AccessibilityMap
        """
        h, w = feed_mask.shape
        reach_px = int(self.cow_reach_m / self.pixel_size_m)

        # Create distance map from cow edge
        distance_map = self._distance_from_edge(h, w, cow_edge)

        # Classify regions
        accessible_mask = (distance_map <= reach_px) & (feed_mask > 0)
        out_of_reach_mask = (distance_map > reach_px) & (feed_mask > 0)
        empty_mask = (trough_mask > 0) & (feed_mask == 0)

        pixel_area = self.pixel_size_m ** 2

        # Compute weights per zone
        accessible_volume = float(height_map[accessible_mask].sum() * pixel_area)
        out_of_reach_volume = float(height_map[out_of_reach_mask].sum() * pixel_area)

        accessible_kg = accessible_volume * density_kg_m3
        out_of_reach_kg = out_of_reach_volume * density_kg_m3
        total_kg = accessible_kg + out_of_reach_kg

        accessibility_ratio = accessible_kg / total_kg if total_kg > 0 else 1.0
        needs_push = out_of_reach_kg > (total_kg * self.push_threshold_ratio) if total_kg > 0 else False
        needs_refill = accessible_kg < self.refill_threshold_kg

        # Build zones
        zones = []
        zone_id = 0

        if accessible_mask.any():
            ys, xs = np.where(accessible_mask)
            zones.append(AccessibilityZone(
                zone_id=zone_id, zone_type="accessible",
                area_m2=float(accessible_mask.sum()) * pixel_area,
                feed_weight_kg=round(accessible_kg, 2),
                center_x=float(xs.mean()), center_y=float(ys.mean()),
            ))
            zone_id += 1

        if out_of_reach_mask.any():
            ys, xs = np.where(out_of_reach_mask)
            zones.append(AccessibilityZone(
                zone_id=zone_id, zone_type="out_of_reach",
                area_m2=float(out_of_reach_mask.sum()) * pixel_area,
                feed_weight_kg=round(out_of_reach_kg, 2),
                center_x=float(xs.mean()), center_y=float(ys.mean()),
            ))
            zone_id += 1

        if empty_mask.any():
            ys, xs = np.where(empty_mask)
            zones.append(AccessibilityZone(
                zone_id=zone_id, zone_type="empty",
                area_m2=float(empty_mask.sum()) * pixel_area,
                feed_weight_kg=0.0,
                center_x=float(xs.mean()), center_y=float(ys.mean()),
            ))

        # Build heatmap
        heatmap = np.zeros((h, w), dtype=np.float32)
        heatmap[accessible_mask] = 1.0
        heatmap[out_of_reach_mask] = 0.5

        return AccessibilityMap(
            zones=zones,
            total_feed_kg=round(total_kg, 2),
            accessible_feed_kg=round(accessible_kg, 2),
            out_of_reach_feed_kg=round(out_of_reach_kg, 2),
            accessibility_ratio=round(accessibility_ratio, 3),
            needs_push=needs_push,
            needs_refill=needs_refill,
            heatmap=heatmap,
        )

    @staticmethod
    def _distance_from_edge(h: int, w: int, edge: str) -> np.ndarray:
        """Create a distance map (in pixels) from the specified image edge."""
        if edge == "top":
            return np.tile(np.arange(h).reshape(-1, 1), (1, w)).astype(np.float32)
        elif edge == "bottom":
            return np.tile(np.arange(h - 1, -1, -1).reshape(-1, 1), (1, w)).astype(np.float32)
        elif edge == "left":
            return np.tile(np.arange(w).reshape(1, -1), (h, 1)).astype(np.float32)
        elif edge == "right":
            return np.tile(np.arange(w - 1, -1, -1).reshape(1, -1), (h, 1)).astype(np.float32)
        else:
            raise ValueError(f"Unknown edge: {edge}. Must be top/bottom/left/right.")

