"""Record evidence video clips triggered by events (alerts, anomalies)."""

from __future__ import annotations
from pathlib import Path
import cv2


class ClipRecorder:
    def __init__(self, output_dir: str | Path = 'storage/evidence_clips',
                 pre_seconds: float = 5.0, post_seconds: float = 10.0, fps: float = 25.0):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.pre_seconds = pre_seconds
        self.post_seconds = post_seconds
        self.fps = fps

    def save_clip(self, frames: list, filename: str) -> Path:
        if not frames:
            raise ValueError('No frames to save')
        h, w = frames[0].shape[:2]
        path = self.output_dir / filename
        writer = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*'mp4v'), self.fps, (w, h))
        for f in frames:
            writer.write(f)
        writer.release()
        return path

