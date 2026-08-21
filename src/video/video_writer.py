"""Write processed video output with overlays."""

from __future__ import annotations
from pathlib import Path
import cv2


class VideoWriter:
    def __init__(self, path: str | Path, fps: float = 25.0, resolution: tuple[int, int] = (1920, 1080)):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._writer = cv2.VideoWriter(
            str(self.path), cv2.VideoWriter_fourcc(*'mp4v'), fps, resolution
        )

    def write(self, frame) -> None:
        self._writer.write(frame)

    def release(self) -> None:
        self._writer.release()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.release()

