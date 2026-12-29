from __future__ import annotations

import sys
from pathlib import Path
import os
import time
import threading
import random
import cv2
import numpy as np
import uvicorn
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, StreamingResponse, JSONResponse
from pydantic import BaseModel

_WORKSPACE_ROOT = Path(__file__).resolve().parent.parent.parent
if str(_WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(_WORKSPACE_ROOT))

app = FastAPI(title="Sumo Video Broadcaster Studio", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class BroadcasterState:
    def __init__(self):
        self.lock = threading.Lock()
        self.cam_code = f"CAM-REAL-{random.randint(1000, 9999)}"
        self.cam_name = "Camera Thật Chuồng 01"
        self.source_type = "file"  # "file", "webcam", "rtsp"
        self.source_value = ""
        self.cap: cv2.VideoCapture | None = None
        self.is_running = True
        self.is_paused = False
        self.is_loop = True
        
        # Video settings
        self.target_fps = 30
        self.actual_fps = 30.0
        self.brightness = 0       # -100 to +100
        self.contrast = 1.0       # 0.5 to 2.0
        self.flip_h = False
        self.flip_v = False
        self.resolution = "auto"   # "auto", "720p", "1080p"
        
        self.latest_frame: np.ndarray | None = None
        self.latest_jpeg: bytes | None = None
        self.frame_id = 0
        self.cond = threading.Condition(self.lock)

        # Default sample video if available
        sample_path = _WORKSPACE_ROOT / "web" / "public" / "media" / "cbvd5_housing_barn.mp4"
        if sample_path.exists():
            self.source_value = str(sample_path)
            self._open_source()
        else:
            # Try any mp4 in data
            for p in _WORKSPACE_ROOT.rglob("*.mp4"):
                if "node_modules" not in str(p) and "dist" not in str(p):
                    self.source_value = str(p)
                    self._open_source()
                    break

    def _open_source(self):
        if self.cap is not None:
            try:
                self.cap.release()
            except Exception:
                pass
            self.cap = None

        val = self.source_value.strip()
        if not val:
            return False

        if self.source_type == "webcam" or val.isdigit():
            idx = int(val)
            self.cap = cv2.VideoCapture(idx, cv2.CAP_DSHOW)
            if not self.cap.isOpened():
                self.cap = cv2.VideoCapture(idx)
        elif self.source_type == "rtsp" or val.startswith(("rtsp://", "http://", "https://")):
            self.cap = cv2.VideoCapture(val, cv2.CAP_FFMPEG)
        else:
            # File path
            p = Path(val)
            if not p.is_absolute():
                p = _WORKSPACE_ROOT / val
            if p.exists():
                self.cap = cv2.VideoCapture(str(p), cv2.CAP_FFMPEG)

        if self.cap and self.cap.isOpened():
            fps = self.cap.get(cv2.CAP_PROP_FPS)
            if fps and 5.0 <= fps <= 120.0:
                self.actual_fps = float(fps)
            return True
        return False

    def update_settings(self, data: dict):
        with self.lock:
            if "cam_code" in data and data["cam_code"]:
                self.cam_code = str(data["cam_code"]).strip()
            if "cam_name" in data and data["cam_name"]:
                self.cam_name = str(data["cam_name"]).strip()
            if "fps" in data:
                self.target_fps = max(5, min(60, int(data["fps"])))
            if "brightness" in data:
                self.brightness = max(-100, min(100, int(data["brightness"])))
            if "contrast" in data:
                self.contrast = max(0.5, min(2.5, float(data["contrast"])))
            if "flip_h" in data:
                self.flip_h = bool(data["flip_h"])
            if "flip_v" in data:
                self.flip_v = bool(data["flip_v"])
            if "resolution" in data:
                self.resolution = str(data["resolution"])
            if "is_paused" in data:
                self.is_paused = bool(data["is_paused"])
            if "is_loop" in data:
                self.is_loop = bool(data["is_loop"])

    def set_source(self, source_type: str, source_value: str):
        with self.lock:
            self.source_type = source_type
            self.source_value = source_value.strip()
            return self._open_source()

state = BroadcasterState()

def frame_grabber_loop():
    """Background thread continuously grabbing, processing and encoding frames."""
    fps_time = time.perf_counter()
    frame_count = 0
    
    while state.is_running:
        t_start = time.perf_counter()
        with state.lock:
            cap = state.cap
            is_paused = state.is_paused
            is_loop = state.is_loop
            target_fps = state.target_fps
            bright = state.brightness
            contrast = state.contrast
            flip_h = state.flip_h
            flip_v = state.flip_v
            res_mode = state.resolution

        if cap is None or not cap.isOpened() or is_paused:
            time.sleep(0.04)
            continue

        ret, frame = cap.read()
        if not ret or frame is None or frame.size == 0:
            if is_loop and state.source_type == "file":
                with state.lock:
                    if state.cap:
                        state.cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                time.sleep(0.02)
                continue
            else:
                time.sleep(0.04)
                continue

        # Adjust Brightness & Contrast if modified
        if bright != 0 or contrast != 1.0:
            frame = cv2.convertScaleAbs(frame, alpha=contrast, beta=bright)

        # Flips
        if flip_h and flip_v:
            frame = cv2.flip(frame, -1)
        elif flip_h:
            frame = cv2.flip(frame, 1)
        elif flip_v:
            frame = cv2.flip(frame, 0)

        # Resolution resize if requested
        if res_mode == "720p":
            h, w = frame.shape[:2]
            if w != 1280 or h != 720:
                frame = cv2.resize(frame, (1280, 720), interpolation=cv2.INTER_LINEAR)
        elif res_mode == "1080p":
            h, w = frame.shape[:2]
            if w != 1920 or h != 1080:
                frame = cv2.resize(frame, (1920, 1080), interpolation=cv2.INTER_LINEAR)

        # Encode JPEG
        ret_enc, jpeg_buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
        if ret_enc:
            with state.cond:
                state.latest_frame = frame
                state.latest_jpeg = jpeg_buf.tobytes()
                state.frame_id += 1
                state.cond.notify_all()

        frame_count += 1
        now = time.perf_counter()
        if now - fps_time >= 1.0:
            state.actual_fps = round(frame_count / (now - fps_time), 1)
            frame_count = 0
            fps_time = now

        # Pace to target FPS
        sleep_needed = (1.0 / max(5, target_fps)) - (time.perf_counter() - t_start)
        if sleep_needed > 0.001:
            time.sleep(sleep_needed)

# Start grabber thread
worker_thread = threading.Thread(target=frame_grabber_loop, daemon=True)
worker_thread.start()

def stream_generator():
    last_id = -1
    while state.is_running:
        with state.cond:
            if state.frame_id == last_id or state.latest_jpeg is None:
                state.cond.wait(timeout=0.03)
            jpeg = state.latest_jpeg
            cur_id = state.frame_id

        if jpeg is not None and cur_id != last_id:
            last_id = cur_id
            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n"
                + jpeg
                + b"\r\n"
            )
        else:
            time.sleep(0.005)

# =========================================================================
# UNIFIED CAMERA SIMULATOR (PORT 8554): 30 FARM CHANNELS
# =========================================================================
CAMERA_CHANNELS = [
    {"id": "CAM 01", "code": "CAM-01", "aliases": ["CAM 01", "CAM-01", "H-CAM-01", "CAM01"], "name": "3 Hàng Ô Nằm Bắc · Khoang A", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd5_housing_barn.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 02", "code": "CAM-02", "aliases": ["CAM 02", "CAM-02", "H-CAM-02", "CAM02"], "name": "3 Hàng Ô Nằm Bắc · Khoang B", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd5_feedline.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 03", "code": "CAM-03", "aliases": ["CAM 03", "CAM-03", "H-CAM-03", "CAM03"], "name": "3 Hàng Ô Nằm Bắc · Khoang C", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/100.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 04", "code": "CAM-04", "aliases": ["CAM 04", "CAM-04", "H-CAM-04", "CAM04"], "name": "3 Hàng Ô Nằm Bắc · Khoang D", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/12.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 05", "code": "CAM-05", "aliases": ["CAM 05", "CAM-05", "H-CAM-05", "CAM05"], "name": "Rào Ăn Headlock Bắc · Khoang A", "barn": "Chuồng Nuôi 01", "video": "web/public/media/media1.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 06", "code": "CAM-06", "aliases": ["CAM 06", "CAM-06", "H-CAM-06", "CAM06"], "name": "Rào Ăn Headlock Bắc · Khoang B", "barn": "Chuồng Nuôi 01", "video": "web/public/media/media2.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 07", "code": "CAM-07", "aliases": ["CAM 07", "CAM-07", "H-CAM-07", "CAM07"], "name": "Rào Ăn Headlock Bắc · Khoang C", "barn": "Chuồng Nuôi 01", "video": "web/public/media/media3.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 08", "code": "CAM-08", "aliases": ["CAM 08", "CAM-08", "H-CAM-08", "CAM08"], "name": "Rào Ăn Headlock Bắc · Khoang D", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/1.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 09", "code": "CAM-09", "aliases": ["CAM 09", "CAM-09", "H-CAM-09", "CAM09"], "name": "Rào Ăn Headlock Bắc · Khoang E", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/10.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 10", "code": "CAM-10", "aliases": ["CAM 10", "CAM-10", "H-CAM-10", "CAM10"], "name": "Rào Ăn Headlock Bắc · Khoang F", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/18.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 11", "code": "CAM-11", "aliases": ["CAM 11", "CAM-11", "H-CAM-11", "CAM11"], "name": "Trạm Nước & Chổi Massage #1", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/25.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 12", "code": "CAM-12", "aliases": ["CAM 12", "CAM-12", "H-CAM-12", "CAM12"], "name": "Trạm Nước & Chổi Massage #2", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/30.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 13", "code": "CAM-13", "aliases": ["CAM 13", "CAM-13", "H-CAM-13", "CAM13"], "name": "Trạm Nước & Chổi Massage #3", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/35.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 14", "code": "CAM-14", "aliases": ["CAM 14", "CAM-14", "H-CAM-14", "CAM14"], "name": "Trạm Nước & Chổi Massage #4", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/42.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 15", "code": "CAM-15", "aliases": ["CAM 15", "CAM-15", "H-CAM-15", "CAM15"], "name": "Rào Ăn Headlock Nam · Khoang A", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/5.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 16", "code": "CAM-16", "aliases": ["CAM 16", "CAM-16", "H-CAM-16", "CAM16"], "name": "Rào Ăn Headlock Nam · Khoang B", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/50.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 17", "code": "CAM-17", "aliases": ["CAM 17", "CAM-17", "H-CAM-17", "CAM17"], "name": "Rào Ăn Headlock Nam · Khoang C", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/60.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 18", "code": "CAM-18", "aliases": ["CAM 18", "CAM-18", "H-CAM-18", "CAM18"], "name": "Rào Ăn Headlock Nam · Khoang D", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/65.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 19", "code": "CAM-19", "aliases": ["CAM 19", "CAM-19", "H-CAM-19", "CAM19"], "name": "Rào Ăn Headlock Nam · Khoang E", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/75.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 20", "code": "CAM-20", "aliases": ["CAM 20", "CAM-20", "H-CAM-20", "CAM20"], "name": "Rào Ăn Headlock Nam · Khoang F", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/80.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 21", "code": "CAM-21", "aliases": ["CAM 21", "CAM-21", "CAM X-01", "CAM-X-01", "CAM X01", "H-CAM-X01", "H-CAM-21"], "name": "Crossover 1 (0m Bắc) · Máng Nước & Lối Chuyển Đàn", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/95.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 22", "code": "CAM-22", "aliases": ["CAM 22", "CAM-22", "CAM X-02", "CAM-X-02", "CAM X02", "H-CAM-X02", "H-CAM-22"], "name": "Crossover 1 (43m Bắc) · Chổi Massage #1 & Nước", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/110.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 23", "code": "CAM-23", "aliases": ["CAM 23", "CAM-23", "CAM X-03", "CAM-X-03", "CAM X03", "H-CAM-X03", "H-CAM-23"], "name": "Crossover 2 (83m Nam) · Máng Nước Đôi Inox", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/115.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM 24", "code": "CAM-24", "aliases": ["CAM 24", "CAM-24", "CAM X-04", "CAM-X-04", "CAM X04", "H-CAM-X04", "H-CAM-24"], "name": "Crossover 3 (126m Nam) · Chổi Massage #2 & Nước", "barn": "Chuồng Nuôi 01", "video": "web/public/media/cbvd_extracted/125.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM V-01", "code": "CAM-V-01", "aliases": ["CAM V-01", "CAM-V-01", "CAM V01", "M-CAM-1", "M-CAM-01", "MCAM1"], "name": "Sân Chờ Dồn Bò Vào Mâm Vắt", "barn": "Khu Vắt Sữa Rotary", "video": "web/public/media/cbvd5_milking_barn.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM V-02", "code": "CAM-V-02", "aliases": ["CAM V-02", "CAM-V-02", "CAM V02", "M-CAM-2", "M-CAM-02", "MCAM2"], "name": "Cổng Soi Thẻ Tai RFID Vào Mâm", "barn": "Khu Vắt Sữa Rotary", "video": "web/public/media/cbvd_extracted/800.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM V-03", "code": "CAM-V-03", "aliases": ["CAM V-03", "CAM-V-03", "CAM V03", "M-CAM-3", "M-CAM-03", "MCAM3"], "name": "Buồng Vắt Sữa 01 - 24", "barn": "Khu Vắt Sữa Rotary", "video": "web/public/media/cbvd_extracted/815.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM V-04", "code": "CAM-V-04", "aliases": ["CAM V-04", "CAM-V-04", "CAM V04", "M-CAM-4", "M-CAM-04", "MCAM4"], "name": "Buồng Vắt Sữa 25 - 48", "barn": "Khu Vắt Sữa Rotary", "video": "web/public/media/cbvd_extracted/830.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM V-05", "code": "CAM-V-05", "aliases": ["CAM V-05", "CAM-V-05", "CAM V05", "M-CAM-5", "M-CAM-05", "MCAM5"], "name": "Buồng Vắt Sữa 49 - 72", "barn": "Khu Vắt Sữa Rotary", "video": "web/public/media/cbvd_extracted/850.mp4", "fps": 25, "width": 1920, "height": 1080},
    {"id": "CAM V-06", "code": "CAM-V-06", "aliases": ["CAM V-06", "CAM-V-06", "CAM V06", "M-CAM-6", "M-CAM-06", "MCAM6"], "name": "Hành Lang Ra & Nhúng Móng Khử Trùng", "barn": "Khu Vắt Sữa Rotary", "video": "web/public/media/cbvd_extracted/865.mp4", "fps": 25, "width": 1920, "height": 1080},
]

class SimCameraWorker:
    """Streams a camera channel video continuously in a seamless loop at native FPS."""
    def __init__(self, cam_info: dict):
        self.cam_info = cam_info
        self.id = cam_info["id"]
        self.code = cam_info["code"]
        self.video_rel = cam_info["video"]
        self.video_path = _WORKSPACE_ROOT / self.video_rel
        self.target_fps = cam_info.get("fps", 25)
        self.lock = threading.Lock()
        self.latest_jpeg: bytes | None = None
        self.frame_idx = 0
        self.running = False
        self.thread: threading.Thread | None = None

    def start(self):
        if self.running:
            return
        if not self.video_path.exists():
            print(f"⚠️ [SimCameraWorker] File not found: {self.video_path}")
            return
        self.running = True
        self.thread = threading.Thread(target=self._run_loop, daemon=True, name=f"SimWorker-{self.code}")
        self.thread.start()

    def _run_loop(self):
        while self.running:
            cap = cv2.VideoCapture(str(self.video_path), cv2.CAP_FFMPEG)
            if not cap.isOpened():
                time.sleep(1.0)
                continue
            fps = cap.get(cv2.CAP_PROP_FPS) or self.target_fps
            frame_delay = 1.0 / max(10, fps)
            while self.running:
                t0 = time.perf_counter()
                ret, frame = cap.read()
                if not ret or frame is None or frame.size == 0:
                    break
                self.frame_idx += 1
                ret_enc, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
                if ret_enc:
                    with self.lock:
                        self.latest_jpeg = buf.tobytes()
                elapsed = time.perf_counter() - t0
                sleep_dur = frame_delay - elapsed
                if sleep_dur > 0:
                    time.sleep(sleep_dur)
            cap.release()

    def get_latest_jpeg(self) -> bytes | None:
        with self.lock:
            return self.latest_jpeg

sim_workers: dict[str, SimCameraWorker] = {}

def get_or_create_sim_worker(cam_id: str) -> SimCameraWorker | None:
    raw = (cam_id or "").strip().upper()
    norm = raw.replace(" ", "-").replace("_", "-")
    clean = raw.replace(" ", "").replace("-", "").replace("_", "")
    if norm in sim_workers:
        w = sim_workers[norm]
        w.start()
        return w
    if clean in sim_workers:
        w = sim_workers[clean]
        w.start()
        return w
    for c in CAMERA_CHANNELS:
        c_code = c["code"].upper().replace(" ", "-")
        c_id = c["id"].upper().replace(" ", "-")
        c_clean = c["id"].upper().replace(" ", "").replace("-", "")
        c_aliases = [a.upper().replace(" ", "").replace("-", "") for a in c.get("aliases", [])]
        if norm in (c_code, c_id) or clean in (c_clean, c_code.replace("-", "")) or clean in c_aliases:
            w = SimCameraWorker(c)
            w.start()
            sim_workers[norm] = w
            sim_workers[clean] = w
            sim_workers[c_code] = w
            sim_workers[c_id] = w
            return w
    if CAMERA_CHANNELS:
        w = SimCameraWorker(CAMERA_CHANNELS[0])
        w.start()
        sim_workers[norm] = w
        return w
    return None

@app.on_event("startup")
def init_sim_workers():
    for c in CAMERA_CHANNELS[:6]:
        w = SimCameraWorker(c)
        w.start()
        sim_workers[c["code"]] = w
        sim_workers[c["id"]] = w

@app.get("/api/cameras")
def api_list_cameras(request: Request):
    host = request.headers.get("host", "localhost:8554")
    data = []
    for c in CAMERA_CHANNELS:
        w = sim_workers.get(c["code"])
        data.append({
            "id": c["id"],
            "code": c["code"],
            "name": c["name"],
            "barn": c["barn"],
            "status": "ONLINE" if (w and w.running) else "ONLINE",
            "resolution": f"{c['width']}x{c['height']}",
            "fps": c["fps"],
            "stream_url": f"http://{host}/stream/{c['code']}",
            "snapshot_url": f"http://{host}/snapshot/{c['code']}",
            "video_source": c["video"],
        })
    return JSONResponse(data)

@app.get("/snapshot/{cam_id}")
def get_snapshot(cam_id: str):
    worker = get_or_create_sim_worker(cam_id)
    if not worker:
        return Response(status_code=404, content=b"Camera not found")
    jpeg = worker.get_latest_jpeg()
    if not jpeg:
        return Response(status_code=503, content=b"Camera stream buffering...")
    return Response(content=jpeg, media_type="image/jpeg")

@app.get("/stream/{cam_id}")
def get_stream(cam_id: str):
    worker = get_or_create_sim_worker(cam_id)
    if not worker:
        return Response(status_code=404, content=b"Camera not found")

    def gen():
        while True:
            jpeg = worker.get_latest_jpeg()
            if jpeg:
                yield (
                    b"--frame\r\n"
                    b"Content-Type: image/jpeg\r\n\r\n" + jpeg + b"\r\n"
                )
            time.sleep(0.033)

    return StreamingResponse(gen(), media_type="multipart/x-mixed-replace; boundary=frame")

@app.get("/video_feed")
def get_video_feed():
    return StreamingResponse(
        stream_generator(),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@app.get("/api/status")
def get_status(request: Request):
    host = request.headers.get("host", "localhost:8554")
    stream_url = f"http://{host}/video_feed"
    
    # Check if webbo is available on port 8090
    webbo_online = False
    try:
        import urllib.request
        with urllib.request.urlopen("http://localhost:8090/api/state", timeout=0.8) as r:
            if r.status == 200:
                webbo_online = True
    except Exception:
        webbo_online = False

    with state.lock:
        return {
            "cam_code": state.cam_code,
            "cam_name": state.cam_name,
            "stream_url": stream_url,
            "source_type": state.source_type,
            "source_value": Path(state.source_value).name if state.source_type == "file" else state.source_value,
            "full_source": state.source_value,
            "is_opened": state.cap is not None and state.cap.isOpened(),
            "target_fps": state.target_fps,
            "actual_fps": state.actual_fps,
            "brightness": state.brightness,
            "contrast": state.contrast,
            "flip_h": state.flip_h,
            "flip_v": state.flip_v,
            "resolution": state.resolution,
            "is_paused": state.is_paused,
            "is_loop": state.is_loop,
            "webbo_online": webbo_online
        }

class SourcePayload(BaseModel):
    source_type: str
    source_value: str

@app.post("/api/set_source")
def api_set_source(payload: SourcePayload):
    ok = state.set_source(payload.source_type, payload.source_value)
    return {"status": "ok" if ok else "error", "is_opened": ok}

@app.post("/api/settings")
def api_update_settings(payload: dict):
    state.update_settings(payload)
    return {"status": "ok"}

@app.get("/api/sample_videos")
def api_get_sample_videos():
    results = []
    # Search in web/public/media and data
    search_dirs = [
        _WORKSPACE_ROOT / "web" / "public" / "media",
        _WORKSPACE_ROOT / "data" / "sources"
    ]
    for d in search_dirs:
        if d.exists():
            for p in d.rglob("*.mp4"):
                results.append({
                    "name": p.name,
                    "path": str(p),
                    "size_mb": round(p.stat().st_size / (1024 * 1024), 1)
                })
    return {"videos": results}

@app.post("/api/connect_to_webbo")
def api_connect_to_webbo(request: Request):
    """Sends active stream information directly to Webbo (localhost:8090)."""
    import urllib.request
    import json
    host = request.headers.get("host", "localhost:8554")
    # For webbo to consume locally, use localhost or 127.0.0.1
    local_port = host.split(":")[-1] if ":" in host else "8554"
    stream_url = f"http://127.0.0.1:{local_port}/video_feed"

    payload = {
        "cam_code": state.cam_code,
        "stream_url": stream_url,
        "location": state.cam_name
    }
    
    try:
        req = urllib.request.Request(
            "http://127.0.0.1:8090/api/camera/connect_tool",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=3.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return {"status": "ok", "message": data.get("message", "Đã kết nối thành công vào Webbo!")}
    except Exception as e:
        return JSONResponse(status_code=500, content={
            "status": "error",
            "message": f"Không thể gửi lệnh sang Webbo (Port 8090). Hãy chắc chắn Webbo đang chạy! Lỗi: {e}"
        })

# HTML UI Template (Studio Broadcaster)
HTML_CONTENT = """<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SUMO CAM BROADCASTER // TRẠM PHÁT VIDEO CHUYÊN DỤNG</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; background-color: #07080a; }
    .font-mono { font-family: 'JetBrains Mono', monospace; }
  </style>
</head>
<body class="text-neutral-200 min-h-screen flex flex-col selection:bg-blue-600 selection:text-white">
  
  <!-- TOP HEADER -->
  <header class="px-6 py-3.5 bg-[#0e1014] border-b border-white/[0.08] flex items-center justify-between sticky top-0 z-30 shadow-md">
    <div class="flex items-center gap-3">
      <div class="w-8 h-8 rounded bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center font-bold text-white shadow-xs">
        📹
      </div>
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-sm font-bold font-mono tracking-tight text-white uppercase">SUMO CAM BROADCASTER</h1>
          <span class="text-[10px] font-mono uppercase bg-red-500/15 text-red-400 border border-red-500/30 px-1.5 py-0.5 rounded font-bold flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
            LIVE TRANSMITTER
          </span>
        </div>
        <p class="text-[11px] text-neutral-400">Trạm phát luồng camera thực địa &amp; kết nối trực tiếp vào Webbo AI</p>
      </div>
    </div>

    <!-- Status pill -->
    <div class="flex items-center gap-3">
      <div id="webboStatusBadge" class="hidden sm:flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded border border-white/10 bg-white/[0.03]">
        <span id="webboLed" class="w-2 h-2 rounded-full bg-amber-400"></span>
        <span id="webboStatusText" class="text-neutral-300">Đang dò Webbo...</span>
      </div>
      <a href="http://localhost:5174/?admin=1" target="_blank" class="px-3 py-1.5 rounded text-xs font-mono font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/20 transition flex items-center gap-1.5 shadow-xs">
        <span>Mở Web Admin ↗</span>
      </a>
    </div>
  </header>

  <!-- MAIN CONTAINER -->
  <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
    
    <!-- LEFT COLUMN: VIDEO MONITOR & CONTROLS (7 COLS) -->
    <div class="lg:col-span-7 flex flex-col gap-4">
      
      <!-- Video Monitor Card -->
      <div class="bg-[#0e1014] border border-white/[0.08] rounded-xl overflow-hidden shadow-lg flex flex-col">
        <div class="px-4 py-2.5 bg-black/40 border-b border-white/[0.08] flex items-center justify-between text-xs font-mono">
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span class="text-white font-bold" id="headerCamName">Camera Thật Chuồng 01</span>
          </div>
          <div class="flex items-center gap-3 text-neutral-400 text-[11px]">
            <span>FPS: <strong id="valActualFps" class="text-white font-mono">30.0</strong></span>
            <span>|</span>
            <span id="valResolution" class="text-white font-mono">AUTO</span>
          </div>
        </div>

        <!-- The Video Screen -->
        <div class="relative bg-black aspect-video flex items-center justify-center overflow-hidden group">
          <img id="videoPreview" src="/video_feed" class="w-full h-full object-contain" alt="Live Feed Preview" />
          <div class="absolute top-3 left-3 bg-black/70 backdrop-blur-xs border border-white/10 px-2 py-0.5 rounded text-[10px] font-mono text-neutral-300 flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
            <span>BROADCASTING FEED // 0ms BUFFER</span>
          </div>
          <div class="absolute bottom-3 left-3 bg-black/80 backdrop-blur-xs border border-white/10 px-2.5 py-1 rounded text-xs font-mono text-white flex items-center gap-2">
            <span class="text-neutral-400">Mã:</span>
            <span id="overlayCamCode" class="text-blue-400 font-bold">CAM-REAL-8821</span>
          </div>
        </div>

        <!-- Playback toolbar -->
        <div class="px-4 py-2.5 bg-[#12141a] border-t border-white/[0.08] flex items-center justify-between text-xs">
          <div class="flex items-center gap-2">
            <button id="btnTogglePlay" onclick="togglePlay()" class="px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-mono transition flex items-center gap-1">
              <span id="playIcon">⏸️</span>
              <span id="playText">Tạm dừng</span>
            </button>
            <button onclick="toggleLoop()" id="btnLoop" class="px-2.5 py-1 rounded bg-blue-600/20 text-blue-300 border border-blue-500/40 font-mono transition text-[11px]">
              🔁 Lặp lại
            </button>
          </div>

          <div class="flex items-center gap-2 text-neutral-400 font-mono text-[11px]">
            <span>Trạng thái:</span>
            <span id="sourceStatus" class="text-emerald-400 font-semibold">Đang truyền trực tiếp</span>
          </div>
        </div>
      </div>

      <!-- Video Fine-Tuning Settings (Như Tool Live) -->
      <div class="bg-[#0e1014] border border-white/[0.08] rounded-xl p-4 shadow-sm flex flex-col gap-3.5">
        <h3 class="text-xs font-mono uppercase font-bold text-neutral-300 tracking-wider flex items-center gap-2">
          <span>⚙️ VIDEO REALTIME SETTINGS (ĐIỀU CHỈNH THÔNG SỐ PHÁT)</span>
        </h3>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
          <!-- FPS Slider -->
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between text-neutral-400">
              <span>Tốc độ khung hình (Target FPS):</span>
              <span id="lblFps" class="text-white font-bold">30 FPS</span>
            </div>
            <input type="range" id="sliderFps" min="10" max="60" step="5" value="30" oninput="onSettingsChange()" class="accent-blue-500 cursor-pointer">
          </div>

          <!-- Resolution Selector -->
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between text-neutral-400">
              <span>Độ phân giải luồng:</span>
              <span id="lblResolution" class="text-white font-bold">Gốc (Auto)</span>
            </div>
            <select id="selResolution" onchange="onSettingsChange()" class="bg-[#181a20] border border-white/10 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-blue-500">
              <option value="auto">Gốc (Tối ưu theo camera)</option>
              <option value="720p">720P HD (1280 x 720)</option>
              <option value="1080p">1080P Full HD (1920 x 1080)</option>
            </select>
          </div>

          <!-- Brightness Slider -->
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between text-neutral-400">
              <span>Độ sáng (Brightness):</span>
              <span id="lblBrightness" class="text-white font-bold">0</span>
            </div>
            <input type="range" id="sliderBrightness" min="-80" max="80" step="5" value="0" oninput="onSettingsChange()" class="accent-blue-500 cursor-pointer">
          </div>

          <!-- Contrast Slider -->
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between text-neutral-400">
              <span>Độ tương phản (Contrast):</span>
              <span id="lblContrast" class="text-white font-bold">1.0x</span>
            </div>
            <input type="range" id="sliderContrast" min="0.5" max="2.0" step="0.1" value="1.0" oninput="onSettingsChange()" class="accent-blue-500 cursor-pointer">
          </div>
        </div>

        <!-- Flips Checkbox -->
        <div class="flex items-center gap-4 pt-2 border-t border-white/[0.08] text-xs font-mono">
          <label class="flex items-center gap-2 cursor-pointer text-neutral-300">
            <input type="checkbox" id="chkFlipH" onchange="onSettingsChange()" class="rounded accent-blue-500">
            <span>Lật gương ngang (Flip H)</span>
          </label>
          <label class="flex items-center gap-2 cursor-pointer text-neutral-300">
            <input type="checkbox" id="chkFlipV" onchange="onSettingsChange()" class="rounded accent-blue-500">
            <span>Lật ngược dọc (Flip V)</span>
          </label>
          <button onclick="resetSettings()" class="ml-auto text-[11px] text-neutral-400 hover:text-white underline">
            Đặt lại mặc định
          </button>
        </div>
      </div>
    </div>

    <!-- RIGHT COLUMN: PAIRING CODE & SOURCE SELECTOR (5 COLS) -->
    <div class="lg:col-span-5 flex flex-col gap-4">
      
      <!-- 🌟 HIGHLIGHT BOX: PAIRING CODE & DIRECT CONNECT TO WEBBO -->
      <div class="bg-gradient-to-b from-blue-950/40 to-[#0e1014] border-2 border-blue-500/50 rounded-xl p-5 shadow-xl flex flex-col gap-4 relative overflow-hidden">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-mono uppercase tracking-wider text-blue-300 font-bold flex items-center gap-1.5">
            <span>🔑 THÔNG TIN KẾT NỐI CAMERA THẬT</span>
          </span>
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
        </div>

        <!-- Big Cam Code Card -->
        <div class="bg-black/60 border border-blue-500/30 rounded-lg p-3.5 flex items-center justify-between">
          <div>
            <div class="text-[10px] font-mono uppercase text-neutral-400">Mã Định Danh Camera (Cam Code):</div>
            <div id="displayCamCode" class="text-2xl font-black font-mono tracking-wider text-blue-400 mt-0.5">
              CAM-REAL-8821
            </div>
          </div>
          <button onclick="copyCamCode()" id="btnCopyCode" class="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold transition flex items-center gap-1.5 shadow-sm">
            <span>📋 Sao chép</span>
          </button>
        </div>

        <!-- Stream URL -->
        <div class="text-xs font-mono space-y-1">
          <div class="text-neutral-400 text-[11px]">Địa chỉ luồng stream trực tiếp:</div>
          <div id="displayStreamUrl" class="bg-black/40 border border-white/10 rounded px-2.5 py-1.5 text-neutral-200 text-[11px] select-all truncate font-mono">
            http://localhost:8554/video_feed
          </div>
        </div>

        <!-- 🚀 QUICK 1-BOX CONNECT: CHỈ CẦN DÁN 1 LINK RTSP -->
        <div class="pt-2 border-t border-white/10 flex flex-col gap-2">
          <div class="text-[11px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
            ⚡ Dán nhanh 1 link camera (Tự điền &amp; Kết nối luôn)
          </div>
          <div class="flex gap-2">
            <input
              type="text"
              id="quickRtspInput"
              placeholder="rtsp://admin:password@192.168.1.201:554/Streaming/Channels/101"
              onkeydown="if(event.key==='Enter'){quickConnectLink();}"
              oninput="const rt=document.getElementById('rtspUrlInput'); if(rt) rt.value=this.value;"
              class="flex-1 bg-black/60 border border-emerald-500/40 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 font-mono focus:outline-none focus:border-emerald-400"
            />
            <button
              onclick="quickConnectLink()"
              id="btnQuickConnect"
              class="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold transition shrink-0 cursor-pointer"
            >
              Kết nối luôn
            </button>
          </div>
        </div>

        <!-- 🚀 1-CLICK ACTION: KẾT NỐI TRỰC TIẾP VỚI WEBBO -->
        <div class="pt-2 border-t border-white/10 flex flex-col gap-2">
          <button onclick="connectToWebbo()" id="btnAutoConnect" class="w-full py-3 px-4 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-mono font-bold text-sm transition shadow-lg flex items-center justify-center gap-2 cursor-pointer">
            <span>⚡ KẾT NỐI NGAY VÀO WEBBO (1-CLICK)</span>
          </button>
          <div id="connectFeedback" class="text-[11px] font-mono text-center text-neutral-400 min-h-[16px]">
            Bấm nút trên để tự động truyền camera này sang Webbo và kích hoạt AI realtime!
          </div>
        </div>
      </div>

      <!-- SOURCE SELECTION TABS -->
      <div class="bg-[#0e1014] border border-white/[0.08] rounded-xl p-4 shadow-sm flex flex-col gap-3">
        <h3 class="text-xs font-mono uppercase font-bold text-neutral-300 tracking-wider">
          CHỌN NGUỒN PHÁT VIDEO (INPUT SOURCE):
        </h3>

        <!-- Source tabs -->
        <div class="grid grid-cols-3 gap-1.5 p-1 bg-black/40 border border-white/10 rounded-lg text-xs font-mono">
          <button onclick="switchTab('file')" id="tabFile" class="py-1.5 rounded transition font-bold bg-white/15 text-white">
            📁 File Video
          </button>
          <button onclick="switchTab('rtsp')" id="tabRtsp" class="py-1.5 rounded transition text-neutral-400 hover:text-white">
            📡 RTSP / IP Cam
          </button>
          <button onclick="switchTab('webcam')" id="tabWebcam" class="py-1.5 rounded transition text-neutral-400 hover:text-white">
            📹 Webcam USB
          </button>
        </div>

        <!-- TAB CONTENT: FILE VIDEO -->
        <div id="contentFile" class="space-y-3 pt-1">
          <div class="text-xs text-neutral-400">Chọn video thực địa quay tại chuồng trại bò sữa:</div>
          <div id="sampleVideoList" class="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
            <div class="text-xs text-neutral-500">Đang quét video mẫu...</div>
          </div>
          <div class="pt-2 border-t border-white/[0.08] flex items-center gap-2">
            <input type="text" id="customFilePath" placeholder="Nhập đường dẫn file video .mp4 tùy ý..." class="flex-1 bg-[#181a20] border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono">
            <button onclick="applyCustomFile()" class="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-white font-mono text-xs font-semibold">Phát</button>
          </div>
        </div>

        <!-- TAB CONTENT: RTSP -->
        <div id="contentRtsp" class="hidden space-y-3 pt-1">
          <div class="text-xs text-neutral-400">Nhập luồng RTSP từ Camera IP Hikvision / Dahua / Phone IP Cam:</div>
          <input type="text" id="rtspUrlInput" placeholder="rtsp://admin:123456@192.168.1.64:554/stream1" class="w-full bg-[#181a20] border border-white/10 rounded px-2.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500 font-mono">
          <div class="flex gap-2">
            <button onclick="applyRtsp()" class="flex-1 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold transition">
              Kết Nối RTSP
            </button>
          </div>
          <div class="text-[11px] text-neutral-500 leading-relaxed">
            * Lưu ý: Hãy đảm bảo máy tính kết nối cùng mạng WiFi/LAN với Camera IP hoặc điện thoại phát RTSP.
          </div>
        </div>

        <!-- TAB CONTENT: WEBCAM -->
        <div id="contentWebcam" class="hidden space-y-3 pt-1">
          <div class="text-xs text-neutral-400">Chọn thiết bị Camera USB hoặc Webcam tích hợp trên máy tính:</div>
          <div class="grid grid-cols-2 gap-2">
            <button onclick="applyWebcam(0)" class="py-2.5 px-3 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-left">
              <div class="font-bold text-white">Camera 0</div>
              <div class="text-[10px] text-neutral-400">Webcam mặc định</div>
            </button>
            <button onclick="applyWebcam(1)" class="py-2.5 px-3 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-left">
              <div class="font-bold text-white">Camera 1</div>
              <div class="text-[10px] text-neutral-400">Camera cắm ngoài USB</div>
            </button>
          </div>
        </div>
      </div>

    </div>
  </main>

  <script>
    let currentTab = 'file';
    let currentState = {};

    async function loadStatus() {
      try {
        const res = await fetch('/api/status');
        const data = await res.json();
        currentState = data;

        document.getElementById('displayCamCode').textContent = data.cam_code;
        document.getElementById('overlayCamCode').textContent = data.cam_code;
        document.getElementById('displayStreamUrl').textContent = data.stream_url;
        document.getElementById('headerCamName').textContent = data.cam_name || 'Camera Thật Chuồng 01';
        document.getElementById('valActualFps').textContent = data.actual_fps.toFixed(1);
        document.getElementById('valResolution').textContent = data.resolution.toUpperCase();

        document.getElementById('sliderFps').value = data.target_fps;
        document.getElementById('lblFps').textContent = data.target_fps + ' FPS';
        document.getElementById('sliderBrightness').value = data.brightness;
        document.getElementById('lblBrightness').textContent = data.brightness;
        document.getElementById('sliderContrast').value = data.contrast;
        document.getElementById('lblContrast').textContent = data.contrast.toFixed(1) + 'x';
        document.getElementById('chkFlipH').checked = data.flip_h;
        document.getElementById('chkFlipV').checked = data.flip_v;
        document.getElementById('selResolution').value = data.resolution;

        if (data.webbo_online) {
          document.getElementById('webboLed').className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
          document.getElementById('webboStatusText').textContent = 'Webbo Đang Mở (Port 8090)';
        } else {
          document.getElementById('webboLed').className = 'w-2 h-2 rounded-full bg-neutral-600';
          document.getElementById('webboStatusText').textContent = 'Webbo Chưa Mở (Chạy webbo.bat)';
        }
      } catch (e) {
        console.warn('Status poll error:', e);
      }
    }

    async function loadSampleVideos() {
      try {
        const res = await fetch('/api/sample_videos');
        const data = await res.json();
        const list = document.getElementById('sampleVideoList');
        if (data.videos && data.videos.length > 0) {
          list.innerHTML = data.videos.map(v => `
            <div onclick="selectSampleVideo('${v.path.replace(/\\\\/g, '/')}')" class="p-2 rounded bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] cursor-pointer transition flex items-center justify-between text-xs font-mono">
              <span class="truncate text-neutral-200">${v.name}</span>
              <span class="text-[10px] text-neutral-400 ml-2 shrink-0">${v.size_mb} MB</span>
            </div>
          `).join('');
        } else {
          list.innerHTML = '<div class="text-xs text-neutral-500">Không tìm thấy video mẫu nào.</div>';
        }
      } catch (e) {}
    }

    async function selectSampleVideo(path) {
      await fetch('/api/set_source', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({source_type: 'file', source_value: path})
      });
      loadStatus();
    }

    async function applyCustomFile() {
      const val = document.getElementById('customFilePath').value.trim();
      if (!val) return;
      await fetch('/api/set_source', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({source_type: 'file', source_value: val})
      });
      loadStatus();
    }

    async function applyRtsp() {
      const val = document.getElementById('rtspUrlInput').value.trim();
      if (!val) return;
      await fetch('/api/set_source', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({source_type: 'rtsp', source_value: val})
      });
      loadStatus();
    }

    async function applyWebcam(idx) {
      await fetch('/api/set_source', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({source_type: 'webcam', source_value: String(idx)})
      });
      loadStatus();
    }

    async function onSettingsChange() {
      const fps = parseInt(document.getElementById('sliderFps').value);
      const brightness = parseInt(document.getElementById('sliderBrightness').value);
      const contrast = parseFloat(document.getElementById('sliderContrast').value);
      const flip_h = document.getElementById('chkFlipH').checked;
      const flip_v = document.getElementById('chkFlipV').checked;
      const resolution = document.getElementById('selResolution').value;

      document.getElementById('lblFps').textContent = fps + ' FPS';
      document.getElementById('lblBrightness').textContent = brightness;
      document.getElementById('lblContrast').textContent = contrast.toFixed(1) + 'x';
      document.getElementById('lblResolution').textContent = resolution.toUpperCase();

      await fetch('/api/settings', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({fps, brightness, contrast, flip_h, flip_v, resolution})
      });
    }

    function resetSettings() {
      document.getElementById('sliderFps').value = 30;
      document.getElementById('sliderBrightness').value = 0;
      document.getElementById('sliderContrast').value = 1.0;
      document.getElementById('chkFlipH').checked = false;
      document.getElementById('chkFlipV').checked = false;
      document.getElementById('selResolution').value = 'auto';
      onSettingsChange();
    }

    function switchTab(tab) {
      currentTab = tab;
      ['file', 'rtsp', 'webcam'].forEach(t => {
        const btn = document.getElementById('tab' + t.charAt(0).toUpperCase() + t.slice(1));
        const content = document.getElementById('content' + t.charAt(0).toUpperCase() + t.slice(1));
        if (t === tab) {
          btn.className = 'py-1.5 rounded transition font-bold bg-white/15 text-white';
          content.classList.remove('hidden');
        } else {
          btn.className = 'py-1.5 rounded transition text-neutral-400 hover:text-white';
          content.classList.add('hidden');
        }
      });
    }

    function copyCamCode() {
      const code = document.getElementById('displayCamCode').textContent.trim();
      navigator.clipboard.writeText(code).then(() => {
        const btn = document.getElementById('btnCopyCode');
        btn.innerHTML = '<span>✓ Đã chép!</span>';
        setTimeout(() => { btn.innerHTML = '<span>📋 Sao chép</span>'; }, 2000);
      });
    }

    async function quickConnectLink() {
      const input = document.getElementById('quickRtspInput');
      const url = (input.value || '').trim();
      const feedback = document.getElementById('connectFeedback');
      const btn = document.getElementById('btnQuickConnect');
      if (!url) {
        feedback.innerHTML = '<span class="text-amber-400">Vui lòng dán link camera (VD: rtsp://admin:password@192.168.1.201:554/Streaming/Channels/101)</span>';
        return;
      }

      // Tự đồng bộ sang ô RTSP bên dưới và chuyển tab RTSP
      const rtspTabInput = document.getElementById('rtspUrlInput');
      if (rtspTabInput) rtspTabInput.value = url;
      switchTab('rtsp');

      btn.disabled = true;
      btn.textContent = 'Đang nối...';
      feedback.innerHTML = '<span class="text-blue-300">Đang mở nguồn ' + url + ' và kết nối sang Webbo...</span>';

      try {
        const srcType = (url.startsWith('rtsp://') || url.startsWith('rtsps://') || url.startsWith('http://') || url.startsWith('https://')) ? 'rtsp' : 'file';
        const srcRes = await fetch('/api/set_source', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({source_type: srcType, source_value: url})
        });
        const srcData = await srcRes.json();
        if (!srcData.is_opened) {
          feedback.innerHTML = '<span class="text-rose-400">Không mở được luồng: ' + url + ' (kiểm tra IP/cổng/mạng LAN).</span>';
        } else {
          const webRes = await fetch('/api/connect_to_webbo', { method: 'POST' });
          const webData = await webRes.json();
          if (webData.status === 'ok') {
            feedback.innerHTML = '<span class="text-emerald-400 font-bold">✓ Đã kết nối nhanh thành công! ' + webData.message + '</span>';
          } else {
            feedback.innerHTML = '<span class="text-amber-400">Đã mở cam nhưng lỗi nối Webbo: ' + (webData.message || '') + '</span>';
          }
        }
        loadStatus();
      } catch (err) {
        feedback.innerHTML = '<span class="text-rose-400">Lỗi kết nối: ' + err + '</span>';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Kết nối luôn';
      }
    }

    async function connectToWebbo() {
      const feedback = document.getElementById('connectFeedback');
      const btn = document.getElementById('btnAutoConnect');
      btn.disabled = true;
      btn.innerHTML = '<span>⏳ Đang kết nối sang Webbo...</span>';
      feedback.textContent = 'Đang thiết lập handshake với Webbo backend (port 8090)...';

      try {
        const res = await fetch('/api/connect_to_webbo', { method: 'POST' });
        const data = await res.json();
        if (data.status === 'ok') {
          btn.innerHTML = '<span>✓ KẾT NỐI THÀNH CÔNG!</span>';
          feedback.innerHTML = '<span class="text-emerald-400 font-bold">✓ ' + data.message + ' Mở Web Admin hoặc Web Khách để xem AI phân tích trực tiếp!</span>';
        } else {
          btn.innerHTML = '<span>⚠️ KẾT NỐI THẤT BẠI</span>';
          feedback.innerHTML = '<span class="text-rose-400">' + data.message + '</span>';
        }
      } catch (err) {
        btn.innerHTML = '<span>⚠️ LỖI KẾT NỐI</span>';
        feedback.innerHTML = '<span class="text-rose-400">Không tìm thấy Webbo trên port 8090. Hãy chạy webbo.bat trước!</span>';
      }

      setTimeout(() => {
        btn.disabled = false;
        btn.innerHTML = '<span>⚡ KẾT NỐI NGAY VÀO WEBBO (1-CLICK)</span>';
      }, 4000);
    }

    function togglePlay() {
      const isPaused = !currentState.is_paused;
      fetch('/api/settings', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({is_paused: isPaused})
      }).then(() => loadStatus());
    }

    function toggleLoop() {
      const isLoop = !currentState.is_loop;
      fetch('/api/settings', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({is_loop: isLoop})
      }).then(() => loadStatus());
    }

    // Init
    loadStatus();
    loadSampleVideos();
    setInterval(loadStatus, 2000);
  </script>
</body>
</html>
"""

@app.get("/", response_class=HTMLResponse)
def index_page():
    return HTMLResponse(content=HTML_CONTENT)

def main():
    import argparse
    parser = argparse.ArgumentParser(description="Sumo Video Broadcaster Studio")
    parser.add_argument("--port", type=int, default=8554, help="Port to run broadcaster")
    parser.add_argument("--host", type=str, default="0.0.0.0", help="Host IP")
    parser.add_argument("--open", action="store_true", help="Auto open browser")
    args = parser.parse_args()

    print("=" * 75)
    print("      SUMO VIDEO BROADCASTER -- TRẠM PHÁT VIDEO CAMERA THẬT")
    print(f"      ► Giao diện Studio: http://localhost:{args.port}")
    print(f"      ► Mã Camera phát:  {state.cam_code}")
    print(f"      ► Luồng phát:      http://localhost:{args.port}/video_feed")
    print("=" * 75)
    
    if args.open:
        def _open():
            time.sleep(1.2)
            import webbrowser
            webbrowser.open(f"http://localhost:{args.port}")
        threading.Thread(target=_open, daemon=True).start()

    uvicorn.run(app, host=args.host, port=args.port, log_level="warning")

if __name__ == "__main__":
    main()
