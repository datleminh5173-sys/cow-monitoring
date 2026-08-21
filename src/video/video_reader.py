"""Read video files frame-by-frame with metadata extraction."""

from __future__ import annotations
from pathlib import Path
import cv2


class VideoReader:
    def __init__(self, path: str | Path):
        self.path = Path(path)
        self._cap = None

    def open(self) -> None:
        self._cap = cv2.VideoCapture(str(self.path))
        if not self._cap.isOpened():
            raise RuntimeError(f'Cannot open video: {self.path}')

    def read(self):
        if self._cap is None:
            self.open()
        ok, frame = self._cap.read()
        return frame if ok else None

    @property
    def fps(self) -> float:
        return self._cap.get(cv2.CAP_PROP_FPS) if self._cap else 0.0

    @property
    def frame_count(self) -> int:
        return int(self._cap.get(cv2.CAP_PROP_FRAME_COUNT)) if self._cap else 0

    @property
    def resolution(self) -> tuple[int, int]:
        if self._cap:
            return (int(self._cap.get(cv2.CAP_PROP_FRAME_WIDTH)),
                    int(self._cap.get(cv2.CAP_PROP_FRAME_HEIGHT)))
        return (0, 0)

    def release(self) -> None:
        if self._cap:
            self._cap.release()
            self._cap = None

    def __enter__(self):
        self.open()
        return self

    def __exit__(self, *args):
        self.release()

