"""Multi-Channel Camera Simulator for Smart Dairy Farm.
Simulates real IP PoE Cameras (CAM 01 -> CAM 08) by looping local MP4 video files
at real-time 25-30 FPS, providing live MJPEG streams, snapshots, and REST API.
"""
from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import os
import time
import threading
from pathlib import Path
from typing import Dict, Any

import cv2
import uvicorn
from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent

app = FastAPI(title="Farm Camera Simulator", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Camera Channel Definition
CAMERA_CHANNELS = [
    {
        "id": "CAM 01",
        "code": "CAM-01",
        "name": "Chuồng Nuôi 01 - Dãy Đông (Bò Vắt Sữa)",
        "barn": "Chuồng Nuôi B-01",
        "video": "web/public/media/cbvd5_housing_barn.mp4",
        "fps": 25,
        "width": 1920,
        "height": 1080,
    },
    {
        "id": "CAM 02",
        "code": "CAM-02",
        "name": "Máng Cỏ TMR Chuồng Nuôi 01",
        "barn": "Chuồng Nuôi B-01",
        "video": "web/public/media/cbvd5_feedline.mp4",
        "fps": 25,
        "width": 1920,
        "height": 1080,
    },
    {
        "id": "CAM 03",
        "code": "CAM-03",
        "name": "Trung Tâm Vắt Sữa Mâm Xoay 72 Chỗ",
        "barn": "Khu Vắt Sữa Rotary",
        "video": "web/public/media/cbvd5_milking_barn.mp4",
        "fps": 25,
        "width": 1920,
        "height": 1080,
    },
    {
        "id": "CAM 04",
        "code": "CAM-04",
        "name": "Chuồng Nuôi 02 - Dãy Tây",
        "barn": "Chuồng Nuôi B-02",
        "video": "web/public/media/media1.mp4",
        "fps": 25,
        "width": 1920,
        "height": 1080,
    },
    {
        "id": "CAM 05",
        "code": "CAM-05",
        "name": "Khu Vực Chổi Cọ Massage Tự Động",
        "barn": "Chuồng Nuôi B-01",
        "video": "web/public/media/media2.mp4",
        "fps": 25,
        "width": 1920,
        "height": 1080,
    },
    {
        "id": "CAM 06",
        "code": "CAM-06",
        "name": "Khu Vực Cách Ly Y Tế & Gọt Móng T-02",
        "barn": "Bệnh Xá T-02",
        "video": "web/public/media/media3.mp4",
        "fps": 25,
        "width": 1920,
        "height": 1080,
    },
    {
        "id": "CAM 07",
        "code": "CAM-07",
        "name": "Chuồng Bò Cạn Sữa & Chờ Đẻ",
        "barn": "Chuồng Nuôi B-03",
        "video": "web/public/media/intro_cows.mp4",
        "fps": 25,
        "width": 1920,
        "height": 1080,
    },
    {
        "id": "CAM 08",
        "code": "CAM-08",
        "name": "Sân Vận Động Đồng Cỏ & Cổng Dồn Bò",
        "barn": "Sân Đồng Cỏ",
        "video": "web/public/media/intro_pasture.mp4",
        "fps": 25,
        "width": 1920,
        "height": 1080,
    },
]


class CameraWorker:
    """Streams a single video file continuously in a seamless loop at native FPS."""

    def __init__(self, cam_info: dict):
        self.cam_info = cam_info
        self.id = cam_info["id"]
        self.code = cam_info["code"]
        self.video_rel = cam_info["video"]
        self.video_path = WORKSPACE_ROOT / self.video_rel
        self.target_fps = cam_info.get("fps", 25)
        self.frame_delay = 1.0 / self.target_fps
        self.lock = threading.Lock()
        self.latest_jpeg: bytes | None = None
        self.frame_idx = 0
        self.running = False
        self.thread: threading.Thread | None = None

    def start(self):
        if not self.video_path.exists():
            print(f"⚠️ [CameraWorker {self.id}] Video file not found: {self.video_path}")
            return
        self.running = True
        self.thread = threading.Thread(target=self._run_loop, daemon=True, name=f"Worker-{self.id}")
        self.thread.start()
        print(f"📡 [CameraWorker {self.id}] Started live feed from {self.video_path.name} ({self.target_fps} FPS)")

    def _run_loop(self):
        while self.running:
            cap = cv2.VideoCapture(str(self.video_path))
            if not cap.isOpened():
                print(f"❌ [CameraWorker {self.id}] Failed to open {self.video_path}")
                time.sleep(2.0)
                continue

            fps = cap.get(cv2.CAP_PROP_FPS) or self.target_fps
            frame_delay = 1.0 / fps

            while self.running:
                t0 = time.perf_counter()
                ret, frame = cap.read()
                if not ret or frame is None or frame.size == 0:
                    # Seamless rewind to frame 0
                    break

                self.frame_idx += 1

                # Encode JPEG
                ret_enc, jpeg_buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                if ret_enc:
                    with self.lock:
                        self.latest_jpeg = jpeg_buf.tobytes()

                # Sleep to maintain true realtime pacing
                elapsed = time.perf_counter() - t0
                sleep_dur = frame_delay - elapsed
                if sleep_dur > 0:
                    time.sleep(sleep_dur)

            cap.release()

    def get_latest_jpeg(self) -> bytes | None:
        with self.lock:
            return self.latest_jpeg


workers: Dict[str, CameraWorker] = {}


@app.on_event("startup")
def startup_event():
    print("🚀 [Camera Simulator] Initializing all 8 barn camera streams...")
    for cam in CAMERA_CHANNELS:
        worker = CameraWorker(cam)
        worker.start()
        workers[cam["id"]] = worker
        workers[cam["code"]] = worker
        # Also map without space (e.g. cam01, cam-01, 1)
        workers[cam["id"].replace(" ", "").lower()] = worker
        workers[cam["code"].replace("-", "").lower()] = worker


@app.get("/")
def get_root():
    return {
        "service": "Farm Camera Feed Simulator",
        "status": "ONLINE",
        "channels_count": len(CAMERA_CHANNELS),
        "endpoints": {
            "list_cameras": "/api/cameras",
            "mjpeg_stream": "/stream/{cam_id}",
            "snapshot_frame": "/snapshot/{cam_id}",
        },
    }


@app.get("/api/cameras")
def list_cameras():
    data = []
    for c in CAMERA_CHANNELS:
        w = workers.get(c["id"])
        data.append({
            "id": c["id"],
            "code": c["code"],
            "name": c["name"],
            "barn": c["barn"],
            "status": "ONLINE" if (w and w.running) else "OFFLINE",
            "resolution": f"{c['width']}x{c['height']}",
            "fps": c["fps"],
            "stream_url": f"http://localhost:8554/stream/{c['code']}",
            "snapshot_url": f"http://localhost:8554/snapshot/{c['code']}",
            "video_source": c["video"],
        })
    return JSONResponse(data)


@app.get("/snapshot/{cam_id}")
def get_snapshot(cam_id: str):
    worker = workers.get(cam_id) or workers.get(cam_id.upper())
    if not worker:
        return Response(status_code=404, content=b"Camera not found")

    jpeg = worker.get_latest_jpeg()
    if not jpeg:
        return Response(status_code=503, content=b"Camera stream buffering...")

    return Response(content=jpeg, media_type="image/jpeg")


@app.get("/stream/{cam_id}")
def get_stream(cam_id: str):
    worker = workers.get(cam_id) or workers.get(cam_id.upper())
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
            time.sleep(0.033)  # ~30 FPS

    return StreamingResponse(gen(), media_type="multipart/x-mixed-replace; boundary=frame")


if __name__ == "__main__":
    print("=" * 70)
    print("[*] VIRTUAL IP CAMERA FEED SIMULATOR (FARM RTSP/MJPEG SERVER)")
    print("Port: 8554 | http://localhost:8554")
    print("=" * 70)
    uvicorn.run(app, host="0.0.0.0", port=8554, log_level="warning")

