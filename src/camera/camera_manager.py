"""Manage multiple cameras with health checks and zone assignments."""

from __future__ import annotations
from dataclasses import dataclass, field


@dataclass
class CameraConfig:
    camera_id: str
    url: str
    location: str = ''
    camera_type: str = 'rgb'  # 'rgb' or 'rgbd'
    resolution: tuple[int, int] = (1920, 1080)
    fps: float = 25.0
    zones: list[str] = field(default_factory=list)
    enabled: bool = True


class CameraManager:
    def __init__(self):
        self._cameras: dict[str, CameraConfig] = {}

    def register(self, config: CameraConfig) -> None:
        self._cameras[config.camera_id] = config

    def get(self, camera_id: str) -> CameraConfig | None:
        return self._cameras.get(camera_id)

    def list_active(self) -> list[CameraConfig]:
        return [c for c in self._cameras.values() if c.enabled]

