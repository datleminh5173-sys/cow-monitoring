from __future__ import annotations

import sys
from pathlib import Path
import threading
import time
import cv2
import numpy as np

# Force UTF-8 stdout encoding on Windows to prevent UnicodeEncodeError crashes
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

from src.live_stream.config import WORKSPACE_ROOT

class VideoSource:
    """Thread-safe, non-blocking video frame provider with instant 0ms rewind on loop."""

    def __init__(self, workspace_root: Path = WORKSPACE_ROOT):
        self.workspace = workspace_root
        self.cap: cv2.VideoCapture | None = None
        self.current_video_path: str | None = None
        
        self.lock = threading.RLock()
        self.latest_frame: np.ndarray | None = None
        self.is_running: bool = False
        self.is_paused: bool = False
        self.worker_thread: threading.Thread | None = None
        
        self.fps: float = 30.0
        self.target_fps: float = 30.0
        self.frame_count: int = 0
        self.current_frame_idx: int = 0
        self.loop: bool = False
        self.auto_next: bool = True
        self.playlist: list[dict] = []
        self.current_index: int = 0
        self.playback_speed: float = 1.0
        self.discontinuity_flag: bool = False
        self.needs_frame_process: bool = False
        self.is_live_stream: bool = False
        self._frame_accum: float = 0.0
        self._last_read_time: float = 0.0
        self._last_advance_time: float = 0.0
        self._cached_videos: list[dict] = []
        self._path_to_index: dict[str, int] = {}
        self._last_video_scan_time: float = 0.0

    def start(self, initial_video_path: str | None = None) -> None:
        """Initializes the video source and prepares the first frame."""
        self.get_discovered_videos()
        if initial_video_path:
            self.set_video_path(initial_video_path)
        elif not self.current_video_path:
            # Default to primary 56.5-minute calf monitoring video if available
            fav_path = self.workspace / "data" / "sources" / "8_calves" / "video" / "pmfeed_4_3_16.mp4"
            if fav_path.exists():
                self.set_video_path(str(fav_path.resolve()))
            elif self.playlist:
                self.set_video_path(self.playlist[0]["path"])

        self.is_running = True
        print("🎬 [VideoSource] VideoSource initialized in synchronous sequential mode.")

    def stop(self) -> None:
        """Stops the capture worker thread."""
        self.is_running = False
        if self.worker_thread and self.worker_thread.is_alive():
            self.worker_thread.join(timeout=1.0)
        if self.cap:
            self.cap.release()
            self.cap = None

    def play(self) -> None:
        """Resumes video playback."""
        with self.lock:
            # If at or near EOF, automatically rewind to start
            if self.frame_count > 0 and self.current_frame_idx >= self.frame_count - 1:
                self.seek_frame(0)
            self.is_paused = False
            self._last_read_time = time.perf_counter()
            self._last_advance_time = time.perf_counter()
            self._frame_accum = 0.0
            self.needs_frame_process = True
            print("▶️ [VideoSource] Video playing.")

    def pause(self) -> None:
        """Pauses video on the current frame."""
        with self.lock:
            self.is_paused = True
            self.needs_frame_process = True
            print("⏸️ [VideoSource] Video paused.")

    def resume(self) -> None:
        self.play()

    def toggle_pause(self) -> bool:
        """Toggles video pause state, returns new is_paused state."""
        with self.lock:
            if self.is_paused:
                self.play()
            else:
                self.pause()
            return self.is_paused

    def replay(self) -> None:
        """Rewinds video back to frame 0 and starts playback."""
        with self.lock:
            self.seek_frame(0)
            self.is_paused = False
            self._last_read_time = time.perf_counter()
            self._last_advance_time = time.perf_counter()
            self._frame_accum = 0.0
            self.needs_frame_process = True

    def seek_frame(self, frame_idx: int) -> bool:
        """Seeks directly to an exact frame index with instant FFMPEG response."""
        with self.lock:
            if self.cap is None or not self.cap.isOpened():
                if self.current_video_path:
                    self.set_video_path(self.current_video_path)
                if self.cap is None or not self.cap.isOpened():
                    return False
            target_idx = max(0, min(self.frame_count - 1, int(frame_idx)))
            self.cap.set(cv2.CAP_PROP_POS_FRAMES, target_idx)
            ret, frame = self.cap.read()
            if not ret or frame is None or frame.size == 0:
                if target_idx > 1:
                    self.cap.set(cv2.CAP_PROP_POS_FRAMES, max(0, target_idx - 2))
                    ret, frame = self.cap.read()
                # Reopen VideoCapture if stuck at EOF or codec glitch
                if not ret or frame is None or frame.size == 0:
                    if self.current_video_path:
                        try:
                            self.cap.release()
                        except Exception:
                            pass
                        self.cap = cv2.VideoCapture(self.current_video_path, cv2.CAP_FFMPEG)
                        if self.cap.isOpened():
                            self.cap.set(cv2.CAP_PROP_POS_FRAMES, target_idx)
                            ret, frame = self.cap.read()
            if ret and frame is not None and frame.size > 0:
                self.latest_frame = frame
                self.current_frame_idx = target_idx
                self.discontinuity_flag = True
                self.needs_frame_process = True
                self._frame_accum = 0.0
                self._last_read_time = time.perf_counter()
                self._last_advance_time = time.perf_counter()
                return True
            return False

    def seek_percent(self, pct: float) -> bool:
        """Seeks by progress percentage (0.0 to 100.0)."""
        with self.lock:
            if self.frame_count <= 0:
                return False
            was_paused = self.is_paused
            target_frame = int((max(0.0, min(100.0, pct)) / 100.0) * (self.frame_count - 1))
            success = self.seek_frame(target_frame)
            self.is_paused = was_paused
            self.needs_frame_process = True
            return success

    def step_frame(self, delta: int = 1) -> bool:
        """Steps forward (+) or backward (-) by delta frames and stays paused for precise inspection."""
        with self.lock:
            target_frame = self.current_frame_idx + int(delta)
            success = self.seek_frame(target_frame)
            self.is_paused = True  # Pause on target step for precise review
            self.needs_frame_process = True
            return success

    def jump_seconds(self, delta_sec: float) -> bool:
        """Jumps forward or backward by delta_sec without altering the play/pause state."""
        with self.lock:
            delta_frames = int(round(float(delta_sec) * (self.fps or 30.0)))
            target_idx = self.current_frame_idx + delta_frames
            was_paused = self.is_paused
            success = self.seek_frame(target_idx)
            self.is_paused = was_paused
            self.needs_frame_process = True
            return success

    def set_target_fps(self, fps: float) -> None:
        """Sets target FPS limit (e.g. 30, 60, 120, or 999 for uncapped max speed)."""
        self.target_fps = max(1.0, float(fps))

    def set_playback_speed(self, speed: float) -> None:
        """Sets playback speed multiplier (e.g. 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0)."""
        with self.lock:
            self.playback_speed = max(0.1, min(4.0, float(speed)))
            self._frame_accum = 0.0
            self._last_read_time = time.perf_counter()
            self._last_advance_time = time.perf_counter()
            print(f"⏩ [VideoSource] Đã đổi tốc độ phát: {self.playback_speed}x")

    def set_loop(self, enabled: bool) -> None:
        """Toggles automatic loop rewind on EOF."""
        self.loop = bool(enabled)
        if self.loop:
            self.auto_next = False

    def set_auto_next(self, enabled: bool) -> None:
        """Toggles automatic advancement to next video on EOF."""
        self.auto_next = bool(enabled)
        if self.auto_next:
            self.loop = False

    def next_video(self) -> tuple[bool, str]:
        """Switches to the next video in playlist."""
        if not self.playlist:
            self.get_discovered_videos()
        if not self.playlist:
            return False, ""
        next_idx = (self.current_index + 1) % len(self.playlist)
        next_path = self.playlist[next_idx]["path"]
        success = self.set_video_path(next_path)
        return success, Path(next_path).name

    def prev_video(self) -> tuple[bool, str]:
        """Switches to the previous video in playlist."""
        if not self.playlist:
            self.get_discovered_videos()
        if not self.playlist:
            return False, ""
        prev_idx = (self.current_index - 1 + len(self.playlist)) % len(self.playlist)
        prev_path = self.playlist[prev_idx]["path"]
        success = self.set_video_path(prev_path)
        return success, Path(prev_path).name

    def _update_playlist_index(self) -> None:
        """Fast O(1) index lookup without disk syscalls."""
        if not self.playlist or not self.current_video_path:
            return
        cur_norm = self.current_video_path.lower()
        if cur_norm in self._path_to_index:
            self.current_index = self._path_to_index[cur_norm]
            return
        cur_name = Path(self.current_video_path).name.lower()
        if cur_name in self._path_to_index:
            self.current_index = self._path_to_index[cur_name]
            return
        for i, v in enumerate(self.playlist):
            if v.get("path", "").lower() == cur_norm or v.get("name", "").lower() == cur_name:
                self.current_index = i
                self._path_to_index[cur_norm] = i
                return

    def add_uploaded_video(self, video_dict: dict) -> None:
        """Instantly prepends an uploaded video to the active playlist and cache without disk rescanning."""
        with self.lock:
            p_norm = video_dict["path"].lower()
            if p_norm in self._path_to_index:
                self.current_index = self._path_to_index[p_norm]
                return
            self.playlist.insert(0, video_dict)
            self._cached_videos = list(self.playlist)
            self._path_to_index = {v["path"].lower(): i for i, v in enumerate(self.playlist)}
            for i, v in enumerate(self.playlist):
                self._path_to_index[v["name"].lower()] = i
            self.current_index = 0

    def get_player_state(self) -> dict:
        """Returns full YouTube-like player metadata."""
        with self.lock:
            cur_sec = (self.current_frame_idx / self.fps) if self.fps > 0 else 0.0
            tot_sec = (self.frame_count / self.fps) if self.fps > 0 else 0.0
            pct = (self.current_frame_idx / max(1, self.frame_count - 1)) * 100.0
            return {
                "current_frame": self.current_frame_idx,
                "total_frames": self.frame_count,
                "current_time_sec": round(cur_sec, 2),
                "total_time_sec": round(tot_sec, 2),
                "current_time_str": self._format_timestamp(cur_sec),
                "total_time_str": self._format_timestamp(tot_sec),
                "progress_percent": round(pct, 2),
                "is_paused": self.is_paused,
                "loop": self.loop,
                "auto_next": self.auto_next,
                "playlist_index": self.current_index,
                "playlist_total": len(self.playlist),
                "playback_speed": self.playback_speed,
                "target_fps": int(self.target_fps),
                "fps": round(self.fps, 1),
                "video_name": Path(self.current_video_path).name if self.current_video_path else "",
                "current_video_path": self.current_video_path or "",
            }

    @staticmethod
    def _format_timestamp(seconds: float) -> str:
        s = int(seconds)
        mins = s // 60
        secs = s % 60
        return f"{mins:02d}:{secs:02d}"

    def get_current_raw_frame(self) -> tuple[bool, np.ndarray | None]:
        """Returns a pristine copy of the current raw unannotated frame."""
        with self.lock:
            if self.latest_frame is not None and self.latest_frame.size > 0:
                return True, self.latest_frame.copy()
            return False, None

    def set_video_path(self, path: str) -> bool:
        """Switches the active video file, camera stream, or webcam index."""
        raw_path = str(path).strip()
        is_url = raw_path.startswith(("rtsp://", "http://", "https://", "udp://", "tcp://"))
        is_webcam = raw_path.isdigit()

        with self.lock:
            if self.cap is not None:
                try:
                    self.cap.release()
                except Exception:
                    pass
                self.cap = None

            if is_url:
                print(f"📡 [VideoSource] Đang kết nối luồng Live Stream mạng: {raw_path}")
                self.cap = cv2.VideoCapture(raw_path, cv2.CAP_FFMPEG)
                self.is_live_stream = True
                self.current_video_path = raw_path
                self.fps = 30.0
                self.frame_count = 999999
            elif is_webcam:
                idx = int(raw_path)
                print(f"📹 [VideoSource] Đang kết nối USB Webcam thiết bị {idx}...")
                self.cap = cv2.VideoCapture(idx, cv2.CAP_DSHOW)
                if not self.cap.isOpened():
                    self.cap = cv2.VideoCapture(idx)
                self.is_live_stream = True
                self.current_video_path = f"webcam_{idx}"
                self.fps = 30.0
                self.frame_count = 999999
            else:
                target_path = Path(raw_path)
                if not target_path.exists():
                    target_path = self.workspace / raw_path

                if not target_path.exists():
                    print(f"❌ [VideoSource] Video path does not exist: {path}")
                    return False

                self.current_video_path = str(target_path.resolve())
                self.cap = cv2.VideoCapture(self.current_video_path, cv2.CAP_FFMPEG)
                self.is_live_stream = False

            if self.cap and self.cap.isOpened():
                if not is_url and not is_webcam:
                    self.fps = max(10.0, self.cap.get(cv2.CAP_PROP_FPS) or 30.0)
                    self.frame_count = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
                self.current_frame_idx = 0
                ret, frame = self.cap.read()
                if ret and frame is not None and frame.size > 0:
                    self.latest_frame = frame
                self.is_paused = False
                self.discontinuity_flag = True
                self.needs_frame_process = True
                self._frame_accum = 0.0
                self._last_read_time = time.perf_counter()
                self._last_advance_time = time.perf_counter()
                self._update_playlist_index()
                label = raw_path if (is_url or is_webcam) else Path(raw_path).name
                print(f"🎬 [VideoSource] Kích hoạt thành công nguồn: {label} ({self.fps:.1f} FPS)")
                return True
            else:
                print(f"❌ [VideoSource] Thất bại khi mở nguồn video: {raw_path}")
                self.cap = None
                return False

    def read_next_frame(self) -> tuple[bool, np.ndarray | None]:
        """Reads and advances video frames accurately synchronized to real-world playback speed (0.25x - 2.0x)."""
        # Live camera stream mode: Instant real-time read without buffering delay
        if getattr(self, "is_live_stream", False):
            with self.lock:
                if self.cap is None or not self.cap.isOpened():
                    return False, None
                ret, frame = self.cap.read()
                if ret and frame is not None and frame.size > 0:
                    self.latest_frame = frame
                    self.is_new_frame = True
                    self.current_frame_idx += 1
                    return True, frame
                else:
                    time.sleep(0.02)
                    if self.latest_frame is not None:
                        return True, self.latest_frame
                    return False, None

        cur_frame = None
        sleep_rem = 0.0

        with self.lock:
            if self.is_paused:
                self.is_new_frame = False
                if self.latest_frame is not None:
                    return True, self.latest_frame
                return False, None

            if self.cap is None or not self.cap.isOpened():
                if self.current_video_path:
                    self.set_video_path(self.current_video_path)
                if self.cap is None or not self.cap.isOpened():
                    self.is_new_frame = False
                    return False, None

            now = time.perf_counter()
            effective_fps = max(0.25, (self.fps or 25.0) * self.playback_speed)
            target_interval = 1.0 / effective_fps

            if getattr(self, "_last_advance_time", 0.0) <= 0.0:
                self._last_advance_time = now

            elapsed = now - self._last_advance_time
            # Hold current frame if target duration for this frame has not elapsed yet (e.g. slow motion 0.25x holds each frame for 160ms)
            if self.latest_frame is not None and elapsed < target_interval:
                self.is_new_frame = False
                cur_frame = self.latest_frame
                sleep_rem = min(0.010, target_interval - elapsed)
                if sleep_rem > 0.001:
                    time.sleep(sleep_rem)
                if self.latest_frame is not None:
                    return True, self.latest_frame
                return False, None

            # Time to advance to next frame
            frames_to_advance = int(elapsed / target_interval)
            self._last_advance_time += frames_to_advance * target_interval
            if now - self._last_advance_time > 0.5:
                # Reset if gap is too large to avoid runaway loop
                self._last_advance_time = now
        # Release lock during sleep to prevent blocking API requests
        if cur_frame is not None:
            if sleep_rem > 0.001:
                time.sleep(sleep_rem)
            return True, cur_frame

            # If fast-forwarding (> 1 frame elapsed in dt), skip intermediate frames efficiently with grab()
            if frames_to_advance > 1:
                for _ in range(min(frames_to_advance - 1, 10)):
                    if not self.cap.grab():
                        break
        with self.lock:
            # Re-verify state after re-acquiring lock
            if self.is_paused or self.cap is None or not self.cap.isOpened():
                self.is_new_frame = False
                return (True, self.latest_frame) if self.latest_frame is not None else (False, None)

            now = time.perf_counter()
            effective_fps = max(0.25, (self.fps or 25.0) * self.playback_speed)
            target_interval = 1.0 / effective_fps
            elapsed = now - self._last_advance_time

            # Fast-forward skip only for high speed playback (> 1.0x)
            if self.playback_speed > 1.0 and self._last_advance_time > 0.0:
                skip = int(elapsed / target_interval)
                if skip > 1:
                    for _ in range(min(skip - 1, 10)):
                        if not self.cap.grab():
                            break

            self._last_advance_time = now

            ret, frame = self.cap.read()
            if not ret or frame is None or frame.size == 0:
                # End of File (EOF)
                if self.auto_next and len(self.playlist) > 1:
                    print(f"🎬 [VideoSource] Video kết thúc -> Tự động chuyển video tiếp theo...")
                    success, next_name = self.next_video()
                    if success and self.cap is not None:
                        ret, frame = self.cap.read()
                        if ret and frame is not None and frame.size > 0:
                            self.latest_frame = frame
                            self.current_frame_idx = 0
                            self._frame_accum = 0.0
                            self.discontinuity_flag = True
                            self.is_new_frame = True
                            return True, frame
                if self.loop and self.current_video_path:
                    self.cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                    ret, frame = self.cap.read()
                    if not ret or frame is None or frame.size == 0:
                        try:
                            self.cap.release()
                        except Exception:
                            pass
                        self.cap = cv2.VideoCapture(self.current_video_path, cv2.CAP_FFMPEG)
                        if self.cap.isOpened():
                            ret, frame = self.cap.read()
                    self.current_frame_idx = 0
                    self._frame_accum = 0.0
                    self.discontinuity_flag = True
                    if ret and frame is not None and frame.size > 0:
                        self.latest_frame = frame
                        self.is_new_frame = True
                        return True, frame
                else:
                    self.is_paused = True
                    self.is_new_frame = False
                    return True, self.latest_frame

            if ret and frame is not None and frame.size > 0:
                self.latest_frame = frame
                self.is_new_frame = True
                pos = self.cap.get(cv2.CAP_PROP_POS_FRAMES)
                if pos > 0:
                    self.current_frame_idx = int(pos)
                else:
                    self.current_frame_idx = (self.current_frame_idx + frames_to_advance) % max(1, self.frame_count)
                    self.current_frame_idx = (self.current_frame_idx + 1) % max(1, self.frame_count)
                return True, frame

            self.is_new_frame = False
            return False, None

    def read(self) -> tuple[bool, np.ndarray | None]:
        """Returns the latest available frame without advancing position."""
        with self.lock:
            if self.latest_frame is not None:
                return True, self.latest_frame
            return False, None

    def _capture_loop(self) -> None:
        """Continuous background thread for zero-lag frame reading and seamless 0ms loop rewind."""
        reopen_cooldown = 0.0
        while self.is_running:
            try:
                # If paused, hold current frame in memory and sleep
                if self.is_paused:
                    time.sleep(0.02)
                    continue

                need_reopen = False
                with self.lock:
                    if self.cap is None or not self.cap.isOpened():
                        if self.current_video_path and time.time() > reopen_cooldown:
                            need_reopen = True

                if need_reopen:
                    self.set_video_path(self.current_video_path)
                    reopen_cooldown = time.time() + 0.5
                    time.sleep(0.02)
                    continue

                with self.lock:
                    if self.cap is None or not self.cap.isOpened():
                        time.sleep(0.02)
                        continue

                    ret, frame = self.cap.read()

                    # Handle End of File (EOF)
                    if not ret or frame is None or frame.size == 0:
                        if self.loop and self.current_video_path:
                            # Direct 0ms rewind in memory without releasing VideoCapture
                            self.cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                            ret, frame = self.cap.read()
                            if not ret or frame is None or frame.size == 0:
                                try:
                                    self.cap.release()
                                except Exception:
                                    pass
                                self.cap = cv2.VideoCapture(self.current_video_path)
                                if self.cap.isOpened():
                                    ret, frame = self.cap.read()
                            if ret and frame is not None and frame.size > 0:
                                self.latest_frame = frame
                                self.current_frame_idx = 0
                                self.discontinuity_flag = True
                            time.sleep(0.005)
                            continue
                        else:
                            # Non-loop: Freeze on last frame gracefully without going black
                            self.is_paused = True
                            time.sleep(0.03)
                            continue

                    # Frame read successfully
                    self.latest_frame = frame
                    pos = self.cap.get(cv2.CAP_PROP_POS_FRAMES)
                    if pos > 0:
                        self.current_frame_idx = int(pos)
                    else:
                        self.current_frame_idx = (self.current_frame_idx + 1) % max(1, self.frame_count)

                # Regulate frame capture timing based on target FPS and playback speed
                if self.target_fps >= 500:
                    time.sleep(0.0005)  # Max uncapped speed
                else:
                    eff_fps = self.target_fps * self.playback_speed
                    target_interval = 1.0 / max(5.0, eff_fps)
                    time.sleep(max(0.0005, target_interval * 0.75))

            except Exception as e:
                print(f"⚠️ [VideoSource] Capture glitch: {e}")
                time.sleep(0.02)

    def get_discovered_videos(self, force_rescan: bool = False) -> list[dict]:
        """Scans the workspace for demonstration video files (with 15s caching)."""
        if not force_rescan and self._cached_videos and (time.time() - self._last_video_scan_time < 15.0):
            return self._cached_videos

        search_dirs = [
            self.workspace / "data" / "sources" / "8_calves" / "video",
            self.workspace / "data" / "sources" / "8_calves",
            self.workspace / "data" / "sources" / "videos" / "all",
            self.workspace / "data" / "sources" / "videos" / "external_commons",
            self.workspace / "data" / "sources" / "videos",
            self.workspace / "runs" / "pipeline" / "realtime_anti_jump",
            self.workspace / "runs" / "detect_demo_test",
            self.workspace / "runs" / "realtime_demo_output",
            self.workspace / "runs" / "pose_test_outputs",
            self.workspace / "data" / "videos",
            self.workspace / "runs",
            self.workspace,
        ]

        found_map: dict[str, dict] = {}
        for s_dir in search_dirs:
            if not s_dir.exists():
                continue
            for ext in ("*.mp4", "*.avi", "*.mov", "*.mkv"):
                for p in s_dir.glob(ext):
                    if p.name not in found_map and p.is_file() and p.stat().st_size > 1024 * 100:
                        size_mb = round(p.stat().st_size / (1024 * 1024), 1)
                        is_long = False
                        duration_str = ""
                        
                        # Identify long videos & durations
                        if "pmfeed_4_3_16" in p.name:
                            is_long = True
                            duration_str = "56.5 phút (67k frames)"
                        elif "zenodo_barn" in p.name:
                            is_long = True
                            duration_str = "60 phút (72k frames)"
                        elif size_mb >= 50.0:
                            is_long = True
                            duration_str = f"Video lớn ({size_mb} MB)"

                        found_map[p.name] = {
                            "name": p.name,
                            "path": str(p.resolve()),
                            "size_mb": size_mb,
                            "folder": p.parent.name,
                            "is_long": is_long,
                            "duration_str": duration_str,
                        }

        # Priority sort:
        # 1. pmfeed_4_3_16.mp4 (master calf video)
        # 2. Uploaded & test videos in runs/detect_demo_test
        # 3. Long videos (zenodo 1-hour videos, >50MB) sorted by size descending
        # 4. Other videos / clips
        def sort_priority(item: dict):
            name = item["name"]
            folder = item.get("folder", "")
            if name == "pmfeed_4_3_16.mp4":
                return (0, -item["size_mb"])
            if folder == "detect_demo_test" or "upload" in name:
                return (1, -item["size_mb"])
            if item.get("is_long", False):
                return (2, -item["size_mb"])
            return (3, -item["size_mb"])

        vids_sorted = sorted(found_map.values(), key=sort_priority)
        self._cached_videos = vids_sorted
        self.playlist = vids_sorted
        self._path_to_index = {v["path"].lower(): i for i, v in enumerate(vids_sorted)}
        for i, v in enumerate(vids_sorted):
            self._path_to_index[v["name"].lower()] = i
        self._update_playlist_index()
        self._last_video_scan_time = time.time()
        return self._cached_videos
