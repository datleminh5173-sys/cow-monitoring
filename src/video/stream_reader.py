"""Read RTSP/HTTP camera streams with reconnection support."""

from __future__ import annotations
import cv2
import time


class StreamReader:
    def __init__(self, url: str, reconnect_delay: float = 5.0):
        self.url = url
        self.reconnect_delay = reconnect_delay
        self._cap = None

    def connect(self) -> bool:
        self._cap = cv2.VideoCapture(self.url)
        return self._cap.isOpened()

    def read(self):
        if self._cap is None or not self._cap.isOpened():
            if not self.connect():
                time.sleep(self.reconnect_delay)
                return None
        ok, frame = self._cap.read()
        if not ok:
            self._cap.release()
            self._cap = None
            return None
        return frame

    def release(self) -> None:
        if self._cap:
            self._cap.release()

