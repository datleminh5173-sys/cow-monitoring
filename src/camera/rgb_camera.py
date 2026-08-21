"""RGB camera interface wrapper."""
from src.video.stream_reader import StreamReader


class RGBCamera:
    def __init__(self, url: str, camera_id: str = ''):
        self.camera_id = camera_id
        self._reader = StreamReader(url)

    def read_frame(self):
        return self._reader.read()

    def release(self):
        self._reader.release()

