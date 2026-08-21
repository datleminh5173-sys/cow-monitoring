"""RGB-D camera interface for depth-enabled cameras (RealSense, Azure Kinect)."""

from __future__ import annotations


class RGBDCamera:
    def __init__(self, camera_id: str = '', device_index: int = 0):
        self.camera_id = camera_id
        self.device_index = device_index

    def read_aligned_frame(self):
        raise NotImplementedError('RGB-D camera support requires pyrealsense2 or Azure Kinect SDK')

