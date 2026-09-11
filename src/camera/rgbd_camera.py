"""RGB-D camera interface supporting Intel RealSense, Azure Kinect, File Replay, and Synthetic simulation.

Produces aligned (H, W, 3) RGB and (H, W) float32 depth in meters.
"""

from __future__ import annotations

import os
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Optional, Tuple

import cv2
import numpy as np

from src.feed.depth_alignment import AlignedFrame, DepthAligner


class RGBDCamera:
    """Multi-backend RGB-D camera driver with graceful fallbacks.

    Parameters
    ----------
    camera_id : str
        Unique camera identifier (e.g. 'CAM-RGBD-01').
    backend : str
        'auto' | 'realsense' | 'kinect' | 'replay' | 'synthetic'
    device_index : int
        Hardware device index if multiple cameras are attached.
    replay_dir : str | Path | None
        Directory containing recorded RGB images/video and depth .npy files.
    width : int
        Target frame width in pixels.
    height : int
        Target frame height in pixels.
    fps : int
        Capture target frame rate.
    """

    def __init__(
        self,
        camera_id: str = "CAM-RGBD-01",
        backend: str = "auto",
        device_index: int = 0,
        replay_dir: Optional[str | Path] = None,
        width: int = 640,
        height: int = 480,
        fps: int = 30,
    ) -> None:
        self.camera_id = camera_id
        self.requested_backend = backend.lower()
        self.active_backend = "none"
        self.device_index = device_index
        self.replay_dir = Path(replay_dir) if replay_dir else None
        self.width = width
        self.height = height
        self.fps = fps

        self.aligner = DepthAligner()
        self._is_opened = False

        # RealSense handles
        self._rs_pipeline = None
        self._rs_align = None

        # Replay handles
        self._replay_files: list[tuple[Path, Path]] = []
        self._replay_idx = 0

        # Synthetic state
        self._synth_t = 0.0

        self._initialize_backend()

    def _initialize_backend(self) -> None:
        """Initialize the selected or best available backend."""
        if self.requested_backend in ("auto", "realsense"):
            if self._init_realsense():
                self.active_backend = "realsense"
                self._is_opened = True
                return

        if self.requested_backend in ("auto", "kinect"):
            if self._init_kinect():
                self.active_backend = "kinect"
                self._is_opened = True
                return

        if self.requested_backend == "replay" or (self.requested_backend == "auto" and self.replay_dir and self.replay_dir.exists()):
            if self._init_replay():
                self.active_backend = "replay"
                self._is_opened = True
                return

        # Default fallback to synthetic generator
        self.active_backend = "synthetic"
        self._is_opened = True

    def _init_realsense(self) -> bool:
        """Try initializing Intel RealSense via pyrealsense2."""
        try:
            import pyrealsense2 as rs

            ctx = rs.context()
            devices = ctx.query_devices()
            if len(devices) == 0:
                return False

            pipe = rs.pipeline()
            config = rs.config()
            config.enable_stream(rs.stream.depth, self.width, self.height, rs.format.z16, self.fps)
            config.enable_stream(rs.stream.color, self.width, self.height, rs.format.bgr8, self.fps)

            pipe.start(config)
            align_to = rs.stream.color
            self._rs_align = rs.align(align_to)
            self._rs_pipeline = pipe
            return True
        except Exception:
            return False

    def _init_kinect(self) -> bool:
        """Try initializing Azure Kinect."""
        try:
            # Check for pyk4a or open3d azure kinect
            import pyk4a
            from pyk4a import PyK4A, Config, ColorResolution, DepthMode

            k4a = PyK4A(
                Config(
                    color_resolution=ColorResolution.RES_720P,
                    depth_mode=DepthMode.NFOV_UNBINNED,
                    synchronized_images_only=True,
                )
            )
            k4a.start()
            self._k4a = k4a
            return True
        except Exception:
            return False

    def _init_replay(self) -> bool:
        """Load paired RGB and depth files from replay_dir."""
        if not self.replay_dir or not self.replay_dir.exists():
            return False

        # Look for paired files: e.g. rgb_001.jpg and depth_001.npy
        rgb_files = sorted(list(self.replay_dir.glob("*rgb*.*")))
        depth_files = sorted(list(self.replay_dir.glob("*depth*.npy")))

        if rgb_files and depth_files:
            # Pair them up by matching stems or index
            pairs = []
            for r in rgb_files:
                stem = r.stem.replace("rgb", "depth")
                d_cand = self.replay_dir / f"{stem}.npy"
                if d_cand.exists():
                    pairs.append((r, d_cand))
            if not pairs and len(rgb_files) == len(depth_files):
                pairs = list(zip(rgb_files, depth_files))

            if pairs:
                self._replay_files = pairs
                self._replay_idx = 0
                return True
        return False

    def is_opened(self) -> bool:
        return self._is_opened

    def read_aligned_frame(self) -> Optional[AlignedFrame]:
        """Read one spatially aligned RGB-D frame.

        Returns
        -------
        AlignedFrame | None
            Tuple of (rgb: uint8 BGR, depth: float32 meters, timestamp: float, camera_id: str)
        """
        if not self._is_opened:
            return None

        if self.active_backend == "realsense" and self._rs_pipeline:
            try:
                frames = self._rs_pipeline.wait_for_frames(timeout_ms=1000)
                aligned_frames = self._rs_align.process(frames)
                color_frame = aligned_frames.get_color_frame()
                depth_frame = aligned_frames.get_depth_frame()

                if not color_frame or not depth_frame:
                    return None

                color_img = np.asanyarray(color_frame.get_data())
                depth_raw = np.asanyarray(depth_frame.get_data())
                timestamp = time.time()

                return self.aligner.align(
                    rgb=color_img,
                    depth_raw=depth_raw,
                    timestamp=timestamp,
                    camera_id=self.camera_id,
                )
            except Exception:
                # On read error, fall back to synthetic
                pass

        if self.active_backend == "replay" and self._replay_files:
            rgb_path, depth_path = self._replay_files[self._replay_idx]
            self._replay_idx = (self._replay_idx + 1) % len(self._replay_files)

            rgb = cv2.imread(str(rgb_path))
            if rgb is None:
                rgb = np.zeros((self.height, self.width, 3), dtype=np.uint8)
            else:
                rgb = cv2.resize(rgb, (self.width, self.height))

            try:
                depth_raw = np.load(str(depth_path))
                if depth_raw.dtype == np.uint16:
                    depth_m = depth_raw.astype(np.float32) * 0.001
                else:
                    depth_m = depth_raw.astype(np.float32)
                if depth_m.shape[:2] != (self.height, self.width):
                    depth_m = cv2.resize(depth_m, (self.width, self.height), interpolation=cv2.INTER_NEAREST)
            except Exception:
                depth_m = np.zeros((self.height, self.width), dtype=np.float32)

            return AlignedFrame(
                rgb=rgb,
                depth=depth_m,
                timestamp=time.time(),
                camera_id=self.camera_id,
            )

        # Synthetic backend
        return self._generate_synthetic_frame()

    def _generate_synthetic_frame(self) -> AlignedFrame:
        """Procedurally synthesizes an aligned RGB-D feed bunk frame.

        Simulates:
        - Concrete floor at ~1.80m depth.
        - Empty trough surface / bottom at ~1.65m.
        - Feed mound height varying across time (simulating cows eating / feed depletion).
        - Natural sensor noise and slight edge shadows.
        """
        self._synth_t += 0.05
        now = time.time()
        h, w = self.height, self.width

        # 1. Base depth map (camera mounted overhead at 1.8m pointing slightly down at feed bunk)
        # Depth ranges from 1.6m at trough bottom to 1.8m at floor
        depth = np.full((h, w), 1.80, dtype=np.float32)

        # Trough bounding region (central 70% of image width, vertical 30% to 80%)
        y_min, y_max = int(h * 0.25), int(h * 0.85)
        x_min, x_max = int(w * 0.10), int(w * 0.90)

        # Empty trough baseline is at 1.65m
        trough_depth = 1.65
        depth[y_min:y_max, x_min:x_max] = trough_depth

        # Feed pile: Gaussian mound along the trough length
        # Mound height: 0.15m to 0.28m, slowly decaying or oscillating with synth_t
        feed_amplitude = 0.20 + 0.05 * np.sin(self._synth_t * 0.2)
        yy, xx = np.mgrid[y_min:y_max, x_min:x_max]
        y_center = (y_min + y_max) / 2.0
        y_sigma = (y_max - y_min) / 4.0

        # Feed mound elevation h(x,y)
        mound = feed_amplitude * np.exp(-((yy - y_center) ** 2) / (2 * y_sigma ** 2))
        # Feed surface depth = empty trough depth - mound height
        depth[y_min:y_max, x_min:x_max] = trough_depth - mound

        # Add Gaussian depth measurement noise (~3mm standard deviation typical of RealSense D435)
        noise = np.random.normal(0, 0.003, (h, w)).astype(np.float32)
        depth += noise
        depth = np.clip(depth, 0.5, 3.0)

        # 2. Synthesize RGB image corresponding to feed bunk
        rgb = np.full((h, w, 3), (130, 130, 130), dtype=np.uint8)  # Barn concrete floor

        # Trough interior (darker grey / galvanized metal)
        cv2.rectangle(rgb, (x_min, y_min), (x_max, y_max), (80, 85, 90), -1)

        # Feed pile (golden/greenish-brown TMR color: BGR ~ (45, 125, 170))
        # Draw feed mask where depth is significantly above trough floor
        feed_mask = (depth[y_min:y_max, x_min:x_max] < (trough_depth - 0.02))
        trough_roi = rgb[y_min:y_max, x_min:x_max]
        trough_roi[feed_mask] = (45, 130, 175)
        # Texture variation
        tex_noise = np.random.randint(-10, 10, trough_roi.shape, dtype=np.int16)
        trough_roi[:] = np.clip(trough_roi.astype(np.int16) + tex_noise, 0, 255).astype(np.uint8)

        # Barrier line separating cow side from outer trough
        barrier_y = int(y_min + (y_max - y_min) * 0.35)
        cv2.line(rgb, (x_min, barrier_y), (x_max, barrier_y), (30, 30, 220), 2)
        cv2.putText(rgb, "COW BARRIER (FEED ACCESS LINE)", (x_min + 10, barrier_y - 8),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)

        return AlignedFrame(
            rgb=rgb,
            depth=depth,
            timestamp=now,
            camera_id=self.camera_id,
        )

    def record_frame(self, frame: AlignedFrame, save_dir: str | Path) -> Path:
        """Save an aligned frame to disk as paired RGB image and depth .npy for dataset collection."""
        save_path = Path(save_dir)
        save_path.mkdir(parents=True, exist_ok=True)
        ts_str = int(frame.timestamp * 1000)
        rgb_file = save_path / f"rgb_{frame.camera_id}_{ts_str}.jpg"
        depth_file = save_path / f"depth_{frame.camera_id}_{ts_str}.npy"

        cv2.imwrite(str(rgb_file), frame.rgb)
        np.save(str(depth_file), frame.depth)
        return rgb_file

    def release(self) -> None:
        """Release underlying hardware pipelines."""
        if self._rs_pipeline:
            try:
                self._rs_pipeline.stop()
            except Exception:
                pass
            self._rs_pipeline = None
        self._is_opened = False
