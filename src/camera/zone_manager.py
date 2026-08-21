"""Define and manage observation zones within camera views.

Zones include: feeding area, water trough, resting area, walking path, exclusion zones.
"""

from __future__ import annotations
from dataclasses import dataclass
import numpy as np


@dataclass
class CameraZone:
    zone_id: str
    zone_type: str  # 'feeding', 'water', 'resting', 'walking', 'exclusion'
    polygon: list[tuple[int, int]]  # Polygon vertices in image coords
    camera_id: str


class ZoneManager:
    def __init__(self):
        self._zones: dict[str, list[CameraZone]] = {}

    def add_zone(self, zone: CameraZone) -> None:
        self._zones.setdefault(zone.camera_id, []).append(zone)

    def get_zones(self, camera_id: str) -> list[CameraZone]:
        return self._zones.get(camera_id, [])

    def point_in_zone(self, x: float, y: float, zone: CameraZone) -> bool:
        import cv2
        pts = np.array(zone.polygon, dtype=np.int32)
        return cv2.pointPolygonTest(pts, (x, y), False) >= 0

