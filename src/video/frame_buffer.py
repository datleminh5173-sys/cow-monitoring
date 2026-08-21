"""Thread-safe frame buffer for asynchronous frame capture."""

from __future__ import annotations
from collections import deque
from threading import Lock
import numpy as np


class FrameBuffer:
    def __init__(self, maxsize: int = 30):
        self._buffer: deque = deque(maxlen=maxsize)
        self._lock = Lock()

    def put(self, frame: np.ndarray, timestamp: float = 0.0) -> None:
        with self._lock:
            self._buffer.append((frame, timestamp))

    def get(self):
        with self._lock:
            return self._buffer.popleft() if self._buffer else (None, 0.0)

    def latest(self):
        with self._lock:
            return self._buffer[-1] if self._buffer else (None, 0.0)

    def __len__(self):
        return len(self._buffer)

