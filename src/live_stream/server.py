from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace", line_buffering=True)
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace", line_buffering=True)
except Exception:
    pass

import warnings
warnings.filterwarnings("ignore")

import argparse
from pathlib import Path
import shutil

# Ensure workspace root is in sys.path when executed directly as a script
_WORKSPACE_ROOT = Path(__file__).resolve().parent.parent.parent
if str(_WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(_WORKSPACE_ROOT))

import threading
import time
import os
import concurrent.futures
import torch
import cv2
import numpy as np
import uvicorn
from fastapi import FastAPI, UploadFile, File, BackgroundTasks, Query
from fastapi.responses import HTMLResponse, StreamingResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from src.live_stream.config import LiveConfig, WORKSPACE_ROOT
from src.live_stream.model_manager import ModelManager
from src.live_stream.video_source import VideoSource
from src.live_stream.tracker import TrackSmoother
from src.live_stream.visualizer import Visualizer
from src.live_stream.pipeline import InferencePipeline
from src.feed.feed_monitor import FeedMonitor

import queue
import os
os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"

import ctypes
try:
    # Set Windows multimedia timer resolution to 1ms (default is 15.6ms) for buttery-smooth 60 FPS pacing
    ctypes.windll.winmm.timeBeginPeriod(1)
except Exception:
    pass

# 0. Multi-Core CPU & GPU Acceleration Initialization
num_cpus = os.cpu_count() or 8
cv2.setNumThreads(num_cpus)
cv2.setUseOptimized(True)
torch.set_num_threads(num_cpus)
if torch.cuda.is_available():
    try:
        # Unleash up to 95% of RTX GPU VRAM for high-speed tensor buffers
        torch.cuda.set_per_process_memory_fraction(0.95, 0)
    except Exception:
        pass
    torch.backends.cudnn.benchmark = True
    try:
        torch.backends.cuda.matmul.allow_tf32 = True
        torch.backends.cudnn.allow_tf32 = True
        if hasattr(torch, "set_float32_matmul_precision"):
            torch.set_float32_matmul_precision("high")
    except Exception:
        pass

# 1. Global System Instances
config = LiveConfig()
model_manager = ModelManager(workspace_root=WORKSPACE_ROOT)
video_source = VideoSource(workspace_root=WORKSPACE_ROOT)
visualizer = Visualizer()
pipeline = InferencePipeline(model_manager=model_manager, visualizer=visualizer)
feed_monitor = FeedMonitor(db_path=WORKSPACE_ROOT / "data/health_records.db")

frame_lock = threading.Lock()
frame_cond = threading.Condition(frame_lock)
latest_jpeg_bytes: bytes | None = None
latest_frame_id: int = 0
worker_running = True

# Asynchronous zero-lag JPEG frame queue (size=1 to eliminate buffering latency)
_encode_queue: queue.Queue = queue.Queue(maxsize=1)

def _async_jpeg_encoder_loop():
    """Dedicated high-throughput JPEG encoder thread.
    Encodes frames asynchronously so the GPU inference worker NEVER waits for CPU JPEG compression.
    """
    global latest_jpeg_bytes, latest_frame_id
    while worker_running:
        try:
            frame_to_encode = _encode_queue.get(timeout=0.02)
            # Ultra-crisp quality 85 JPEG encoding (~280 FPS throughput)
            _, buffer = cv2.imencode('.jpg', frame_to_encode, [cv2.IMWRITE_JPEG_QUALITY, 85])
            encoded = buffer.tobytes()
            with frame_cond:
                latest_jpeg_bytes = encoded
                latest_frame_id += 1
                frame_cond.notify_all()
        except queue.Empty:
            continue
        except Exception as e:
            print(f"⚠️ Encode error: {e}", flush=True)

def push_frame_for_encode(frame_to_encode: np.ndarray):
    """Zero-lag non-blocking frame push: drops stale frame if encoder is busy (0ms GPU wait)."""
    try:
        if _encode_queue.full():
            try:
                _encode_queue.get_nowait()
            except queue.Empty:
                pass
        _encode_queue.put_nowait(frame_to_encode)
    except Exception:
        pass

# Direct thread-safe JPEG frame storage with multi-client broadcast
def _encode_and_update(frame_to_encode: np.ndarray):
    push_frame_for_encode(frame_to_encode)

# 2. FastAPI Application Setup
app = FastAPI(title="Cow Monitoring Live Stream Server", version="2.0.0")

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

static_dir = Path(__file__).resolve().parent / "static"
app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")

pipeline_lock = threading.RLock()
models_ready_event = threading.Event()

def process_single_frame_now():
    """Immediately processes and updates the latest frame into the live MJPEG stream with 0ms latency."""
    ret, frame = video_source.get_current_raw_frame()
    if ret and frame is not None and frame.size > 0:
        with pipeline_lock:
            if getattr(video_source, "discontinuity_flag", False):
                video_source.discontinuity_flag = False
                pipeline.reset()
            if pipeline.is_ready():
                try:
                    annotated = pipeline.process_frame(frame, config)
                except Exception:
                    annotated = frame
            else:
                annotated = frame
            _encode_and_update(annotated)

# 3. Background Inference Worker Loop
def inference_worker_loop():
    """Continuous high-throughput thread reading from VideoSource and running InferencePipeline with smooth pacing."""
    print("🎬 [Server] Inference worker loop started!", flush=True)
    fps_counter = 0
    t_start = time.perf_counter()
    err_count = 0
    total_frames_processed = 0
    cached_annotated = None

    while worker_running:
        try:
            t_frame_start = time.perf_counter()

            if video_source.is_paused:
                cached_annotated = None
                if getattr(video_source, "needs_frame_process", False):
                    video_source.needs_frame_process = False
                    process_single_frame_now()
                time.sleep(0.02)
                continue

            ret, frame = video_source.read_next_frame()
            if not ret or frame is None or frame.size == 0:
                time.sleep(0.01)
                continue

            fps_counter += 1
            total_frames_processed += 1
            elapsed = time.perf_counter() - t_start
            if elapsed >= 0.6:
                config.current_fps = round(fps_counter / elapsed, 1)
                status_ready = "⚡ AI HOẠT ĐỘNG" if (models_ready_event.is_set() and pipeline.is_ready()) else "⏳ Khởi động..."
                print(f"⚡ [Live Stream] {status_ready} | {config.current_fps:.1f} FPS (Target: {config.target_fps}) | Tổng: {total_frames_processed} frames", flush=True)
                fps_counter = 0
                t_start = time.perf_counter()

            if getattr(video_source, "discontinuity_flag", False):
                video_source.discontinuity_flag = False
                cached_annotated = None
                with pipeline_lock:
                    pipeline.reset()

            is_new_frame = getattr(video_source, "is_new_frame", True)

            # If AI models are ready, run full inference or reuse cached frame for intermediate high-fps steps
            if models_ready_event.is_set() and pipeline.is_ready():
                try:
                    if is_new_frame or cached_annotated is None:
                        with pipeline_lock:
                            annotated = pipeline.process_frame(frame, config)
                        cached_annotated = annotated
                    else:
                        annotated = cached_annotated
                    err_count = 0
                except Exception as pipe_err:
                    err_count += 1
                    if err_count % 15 == 1:
                        import traceback
                        print(f"⚠️ [Server] Pipeline error (recovering): {pipe_err}", flush=True)
                        traceback.print_exc()
                    annotated = frame
            else:
                annotated = frame

            # Encode frame directly and broadcast to stream generator
            _encode_and_update(annotated)

            # Precise stream framerate pacing matching target_fps
            eff_fps = float(config.target_fps) if config.target_fps < 500 else 999.0
            if eff_fps < 500:
                target_frame_time = 1.0 / max(5.0, eff_fps)
                work_time = time.perf_counter() - t_frame_start
                sleep_time = target_frame_time - work_time
                if sleep_time > 0.0005:
                    time.sleep(sleep_time)

        except Exception as loop_err:
            import traceback
            print(f"⚠️ [Server] Worker loop glitch: {loop_err}", flush=True)
            traceback.print_exc()
            time.sleep(0.01)

# 4. Stream Generator (Zero-lag multi-client broadcast with exact Content-Length)
def stream_generator():
    """Generates continuous multipart MJPEG stream frames synchronized to GPU inference with 0ms buffering lag."""
    last_sent_id = -1
    while worker_running:
        try:
            with frame_cond:
                if latest_frame_id == last_sent_id or latest_jpeg_bytes is None:
                    frame_cond.wait(timeout=0.015)
                jpeg = latest_jpeg_bytes
                cur_id = latest_frame_id

            if jpeg is not None and cur_id != last_sent_id:
                last_sent_id = cur_id
                yield (
                    b'--frame\r\n'
                    b'Content-Type: image/jpeg\r\n\r\n'
                    + jpeg
                    + b'\r\n'
                )
            else:
                time.sleep(0.001)
        except GeneratorExit:
            break
        except Exception:
            time.sleep(0.01)

# 5. REST API Schemas
class SettingsPayload(BaseModel):
    mode: str | None = None
    view_mode: str | None = None
    conf: float | None = None
    conf_kpt: float | None = None
    iou_filter_thresh: float | None = None
    imgsz: int | None = None
    layer_mask: bool | None = None
    layer_skeleton: bool | None = None
    layer_obb: bool | None = None
    layer_box: bool | None = None
    layer_id: bool | None = None
    layer_health: bool | None = None
    layer_depth: bool | None = None
    layer_eartag: bool | None = None
    eartag_conf: float | None = None
    layer_mastitis: bool | None = None
    layer_behavior: bool | None = None
    show_hud_banner: bool | None = None
    crop_zoom_pose: bool | None = None
    crop_imgsz: int | None = None
    turbo_mode: bool | None = None
    engine_type: str | None = None
    enable_tta: bool | None = None
    focused_cow_id: int | None = None
    clear_focus: bool | None = None
    target_fps: int | None = None
    enable_anti_duplicate: bool | None = None
    image_filter: str | None = None
    ambient_temperature_c: float | None = None
    ambient_humidity_pct: float | None = None
    heat_stress_enabled: bool | None = None

class SelectModelPayload(BaseModel):
    model_id: str
    path: str
    mode: str = "all_in_one"
    model_type: str | None = None  # "detect", "pose", "seg"
    imgsz: int | None = 1024

class SelectVideoPayload(BaseModel):
    path: str

# 6. Routes & Endpoints
@app.get("/", response_class=HTMLResponse)
def index():
    html_path = static_dir / "index.html"
    return HTMLResponse(content=html_path.read_text(encoding="utf-8"))

@app.get("/video_feed")
def video_feed():
    return StreamingResponse(stream_generator(), media_type="multipart/x-mixed-replace; boundary=frame")

@app.get("/api/health_analytics")
def get_health_analytics():
    """Returns realtime clinical diagnostics & health reports for all tracked cows."""
    cows = pipeline.latest_health_summaries
    total = len(cows)
    healthy_count = sum(1 for c in cows if c.get("health_status") == "HEALTHY")
    warn_count = sum(1 for c in cows if "WARN" in c.get("health_status", ""))
    alert_count = sum(1 for c in cows if "ALERT" in c.get("health_status", ""))
    avg_score = round(sum(c.get("health_score", 95) for c in cows) / max(1, total), 1) if total > 0 else 100.0

    return JSONResponse({
        "total_active_cows": total,
        "healthy_count": healthy_count,
        "warning_count": warn_count,
        "alert_count": alert_count,
        "average_health_score": avg_score,
        "cows": cows,
    })

@app.get("/api/state")
def get_state():
    presets = model_manager.discover_all_presets()
    videos = video_source.get_discovered_videos()
    
    # Sync config model names with model manager
    if not config.detect_model_name and model_manager.active_detect_name:
        config.detect_model_name = model_manager.active_detect_name
        config.detect_model_path = model_manager.active_detect_path
    if not config.pose_model_name and model_manager.active_pose_name:
        config.pose_model_name = model_manager.active_pose_name
        config.pose_model_path = model_manager.active_pose_path
    if not config.depth_model_name and model_manager.active_depth_name:
        config.depth_model_name = model_manager.active_depth_name
        config.depth_model_path = model_manager.active_depth_path

    return JSONResponse({
        "mode": config.mode,
        "view_mode": getattr(config, "view_mode", "overlay"),
        "model_name": config.model_name,
        "model_path": config.model_path,
        "detect_model_name": config.detect_model_name or model_manager.active_detect_name,
        "detect_model_path": config.detect_model_path or model_manager.active_detect_path,
        "pose_model_name": config.pose_model_name or model_manager.active_pose_name,
        "pose_model_path": config.pose_model_path or model_manager.active_pose_path,
        "seg_model_name": config.seg_model_name or model_manager.active_seg_name,
        "seg_model_path": config.seg_model_path or model_manager.active_seg_path,
        "depth_model_name": config.depth_model_name or model_manager.active_depth_name,
        "depth_model_path": config.depth_model_path or model_manager.active_depth_path,
        "eartag_model_name": config.eartag_model_name or model_manager.active_eartag_name,
        "eartag_model_path": config.eartag_model_path or model_manager.active_eartag_path,
        "ocr_model_name": getattr(config, "ocr_model_name", "🏷️ CRNN Ear Tag OCR v1") or model_manager.active_ocr_name,
        "ocr_model_path": getattr(config, "ocr_model_path", "") or model_manager.active_ocr_path,
        "conf": config.conf,
        "conf_kpt": config.conf_kpt,
        "iou_filter_thresh": config.iou_filter_thresh,
        "imgsz": config.imgsz,
        "layer_mask": config.layer_mask,
        "layer_skeleton": config.layer_skeleton,
        "layer_obb": getattr(config, "layer_obb", False),
        "layer_box": config.layer_box,
        "layer_id": config.layer_id,
        "layer_health": getattr(config, "layer_health", True),
        "layer_depth": getattr(config, "layer_depth", False),
        "layer_eartag": getattr(config, "layer_eartag", True),
        "layer_mastitis": getattr(config, "layer_mastitis", True),
        "layer_behavior": getattr(config, "layer_behavior", True),
        "show_hud_banner": getattr(config, "show_hud_banner", False),
        "crop_zoom_pose": getattr(config, "crop_zoom_pose", True),
        "crop_imgsz": getattr(config, "crop_imgsz", 640),
        "turbo_mode": getattr(config, "turbo_mode", True),
        "engine_type": getattr(config, "engine_type", "pytorch"),
        "enable_tta": getattr(config, "enable_tta", False),
        "focused_cow_id": getattr(config, "focused_cow_id", None),
        "target_fps": getattr(config, "target_fps", 30),
        "enable_anti_duplicate": config.enable_anti_duplicate,
        "image_filter": config.image_filter,
        "ambient_temperature_c": config.ambient_temperature_c,
        "ambient_humidity_pct": config.ambient_humidity_pct,
        "heat_stress_enabled": config.heat_stress_enabled,
        "current_video_path": video_source.current_video_path,
        "current_fps": round(config.current_fps, 1),
        "current_cow_count": config.current_cow_count,
        "total_unique_cows": config.total_unique_cows,
        "health_data": pipeline.latest_health_summaries,
        "kinematics": pipeline.get_kinematics_summary(),
        "presets": presets,
        "videos": videos,
    })

@app.get("/api/kinematics_summary")
def get_kinematics_summary():
    return JSONResponse(pipeline.get_kinematics_summary())

@app.post("/api/export_tensorrt")
def export_tensorrt(payload: dict = None):
    try:
        model_key = payload.get("model_key", "pose") if payload else "pose"
        half = payload.get("half", True) if payload else True
        imgsz = payload.get("imgsz", 1024) if payload else 1024
        res = model_manager.export_tensorrt(model_key=model_key, half=half, imgsz=imgsz)
        return JSONResponse(res)
    except Exception as e:
        return JSONResponse({"status": "error", "message": str(e)}, status_code=500)

@app.post("/api/export_openvino")
def export_openvino(payload: dict = None):
    try:
        model_key = payload.get("model_key", "pose") if payload else "pose"
        half = payload.get("half", True) if payload else True
        imgsz = payload.get("imgsz", 1024) if payload else 1024
        res = model_manager.export_openvino(model_key=model_key, half=half, imgsz=imgsz)
        return JSONResponse(res)
    except Exception as e:
        return JSONResponse({"status": "error", "message": str(e)}, status_code=500)


@app.post("/api/settings")
@app.post("/api/config")
def update_settings(payload: SettingsPayload):
    if payload.mode is not None and payload.mode != config.mode:
        old_mode = config.mode
        config.mode = payload.mode
        print(f"\n🔄 [Server] Chuyển chế độ hoạt động: [{old_mode.upper()}] ➔ [{config.mode.upper()}]", flush=True)

        if config.mode == "all_in_one":
            config.model_name = "🌟 YOLO26 Hybrid Engine (4-in-1 Detect + Pose + EarTag)"
        elif config.mode == "pose":
            config.model_name = f"🦴 {model_manager.active_pose_name or 'YOLO26 Pose'}"
        elif config.mode == "detect":
            config.model_name = f"🎯 {model_manager.active_detect_name or 'YOLO26 Detect'}"
        elif config.mode == "seg":
            config.model_name = f"🔮 {model_manager.active_seg_name or 'YOLO26 Seg'}"
        elif config.mode == "depth":
            config.model_name = f"🌊 {model_manager.active_depth_name or 'YOLO26 Depth'}"

        pipeline.reset()
        print(f"✅ [Server] Chế độ [{config.mode.upper()}] ({config.model_name}) đã kích hoạt sẵn sàng!", flush=True)

    if payload.view_mode is not None and payload.view_mode != config.view_mode:
        config.view_mode = payload.view_mode
        print(f"📺 [Server] Chuyển chế độ hiển thị: {config.view_mode.upper()}", flush=True)
    if payload.conf is not None: config.conf = max(0.01, min(1.0, payload.conf))
    if payload.conf_kpt is not None: config.conf_kpt = max(0.01, min(1.0, payload.conf_kpt))
    if payload.iou_filter_thresh is not None: config.iou_filter_thresh = max(0.05, min(1.0, payload.iou_filter_thresh))
    if payload.imgsz is not None: config.imgsz = payload.imgsz
    if payload.layer_mask is not None: config.layer_mask = payload.layer_mask
    if payload.layer_skeleton is not None: config.layer_skeleton = payload.layer_skeleton
    if payload.layer_obb is not None: config.layer_obb = payload.layer_obb
    if payload.layer_box is not None: config.layer_box = payload.layer_box
    if payload.layer_id is not None: config.layer_id = payload.layer_id
    if payload.layer_health is not None: config.layer_health = payload.layer_health
    if payload.layer_depth is not None: config.layer_depth = payload.layer_depth
    if payload.layer_eartag is not None: config.layer_eartag = payload.layer_eartag
    if payload.eartag_conf is not None: config.eartag_conf = max(0.01, min(1.0, payload.eartag_conf))
    if payload.layer_mastitis is not None: config.layer_mastitis = payload.layer_mastitis
    if payload.layer_behavior is not None: config.layer_behavior = payload.layer_behavior
    if payload.show_hud_banner is not None: config.show_hud_banner = payload.show_hud_banner
    if payload.crop_zoom_pose is not None: config.crop_zoom_pose = payload.crop_zoom_pose
    if payload.crop_imgsz is not None: config.crop_imgsz = payload.crop_imgsz
    if payload.turbo_mode is not None: config.turbo_mode = payload.turbo_mode
    if payload.engine_type is not None:
        print(f"⚙️ [Server] Đang nạp engine: {payload.engine_type.upper()}...", flush=True)
        eng_res = model_manager.set_engine(payload.engine_type)
        config.engine_type = model_manager._active_engine
        if eng_res.get("status") == "error":
            print(f"❌ [Server] Lỗi nạp engine: {eng_res.get('message')}", flush=True)
            return JSONResponse({"status": "error", "message": eng_res.get("message"), "engine_type": config.engine_type}, status_code=400)
        print(f"✅ [Server] Đã kích hoạt engine: {config.engine_type.upper()}", flush=True)
    if payload.enable_tta is not None: config.enable_tta = payload.enable_tta
    if payload.clear_focus:
        config.focused_cow_id = None
    elif payload.focused_cow_id is not None:
        config.focused_cow_id = payload.focused_cow_id if payload.focused_cow_id > 0 else None
    if payload.target_fps is not None:
        config.target_fps = payload.target_fps
        video_source.set_target_fps(payload.target_fps)
    if payload.enable_anti_duplicate is not None: config.enable_anti_duplicate = payload.enable_anti_duplicate
    if payload.image_filter is not None: config.image_filter = payload.image_filter
    if payload.ambient_temperature_c is not None:
        config.ambient_temperature_c = max(-20.0, min(60.0, payload.ambient_temperature_c))
    if payload.ambient_humidity_pct is not None:
        config.ambient_humidity_pct = max(0.0, min(100.0, payload.ambient_humidity_pct))
    if payload.heat_stress_enabled is not None:
        config.heat_stress_enabled = payload.heat_stress_enabled

    return JSONResponse({"status": "success"})

class CameraConnectPayload(BaseModel):
    cam_code: str = "CAM-REAL-8821"
    stream_url: str
    location: str = "Chuồng Nuôi 01"

active_live_camera: dict = {
    "code": "CAM-05",
    "name": "Hành lang di chuyển Chuồng 01",
    "url": "",
    "is_real_camera": False,
    "source_type": "file",
    "connected_at": None
}

@app.post("/api/camera/connect_tool")
def api_connect_camera_tool(payload: CameraConnectPayload):
    global active_live_camera
    url = payload.stream_url.strip()
    print(f"\n📡 [Server] Nhận yêu cầu kết nối từ Tool Phát Cam: Mã {payload.cam_code} -> URL: {url}", flush=True)
    success = video_source.set_video_path(url)
    if success:
        active_live_camera = {
            "code": payload.cam_code,
            "name": payload.location,
            "url": url,
            "is_real_camera": True,
            "source_type": "live_stream" if url.startswith(("http", "rtsp")) else "webcam",
            "connected_at": time.strftime("%H:%M:%S")
        }
        print(f"✅ [Server] ĐÃ KẾT NỐI CAMERA THẬT THÀNH CÔNG: {payload.cam_code} (AI REALTIME ACTIVE)!", flush=True)
        return {"status": "ok", "message": f"Đã kết nối thành công Camera {payload.cam_code}!", "camera": active_live_camera}
    else:
        print(f"❌ [Server] Không thể mở luồng từ {url}", flush=True)
        return JSONResponse(status_code=400, content={"status": "error", "message": f"Không thể mở luồng từ {url}"})

@app.get("/api/camera/status")
def api_get_camera_status():
    return {
        **active_live_camera,
        "current_fps": config.current_fps,
        "ai_ready": pipeline.is_ready(),
        "active_cows_detected": len(pipeline.latest_health_summaries)
    }

@app.post("/api/camera/disconnect")
def api_disconnect_camera():
    global active_live_camera
    active_live_camera = {
        "code": "CAM-05",
        "name": "Hành lang di chuyển Chuồng 01",
        "url": "",
        "is_real_camera": False,
        "source_type": "file",
        "connected_at": None
    }
    sample = WORKSPACE_ROOT / "web" / "public" / "media" / "cbvd5_housing_barn.mp4"
    if sample.exists():
        video_source.set_video_path(str(sample))
    return {"status": "ok", "message": "Đã ngắt kết nối camera thật, quay lại chế độ mặc định."}

@app.post("/api/select_model")
def select_model(payload: SelectModelPayload):
    try:
        m_type = payload.model_type
        if m_type == "detect" or payload.mode == "detect":
            model = model_manager.load_detect_model(payload.path)
            config.detect_model_name = model_manager.active_detect_name
            config.detect_model_path = model_manager.active_detect_path
        elif m_type == "pose" or payload.mode == "pose":
            model = model_manager.load_pose_model(payload.path)
            config.pose_model_name = model_manager.active_pose_name
            config.pose_model_path = model_manager.active_pose_path
        elif m_type == "seg" or payload.mode == "seg":
            model = model_manager.load_seg_model(payload.path)
            config.seg_model_name = model_manager.active_seg_name
            config.seg_model_path = model_manager.active_seg_path
        elif m_type == "depth" or payload.mode == "depth":
            model = model_manager.load_depth_model(payload.path)
            config.depth_model_name = model_manager.active_depth_name
            config.depth_model_path = model_manager.active_depth_path
        elif m_type == "eartag" or "eartag" in payload.path.lower() or "ear-tag" in payload.path.lower():
            model = model_manager.load_eartag_model(payload.path)
            config.eartag_model_name = model_manager.active_eartag_name
            config.eartag_model_path = model_manager.active_eartag_path
        elif m_type == "ocr" or "ocr" in payload.path.lower():
            model = model_manager.load_ocr_model(payload.path)
            config.ocr_model_name = model_manager.active_ocr_name
            config.ocr_model_path = model_manager.active_ocr_path
        else:
            model = model_manager.load_custom_model(payload.path, mode=payload.mode, model_type=payload.model_type)

        if config.mode == "all_in_one":
            config.model_name = f"{config.detect_model_name} + {config.pose_model_name}"
        elif config.mode == "pose":
            config.model_name = config.pose_model_name
        elif config.mode == "detect":
            config.model_name = config.detect_model_name
        elif config.mode == "seg":
            config.model_name = config.seg_model_name
        elif config.mode == "depth":
            config.model_name = config.depth_model_name

        if payload.imgsz:
            config.imgsz = payload.imgsz

        pipeline.reset()

        return JSONResponse({
            "status": "success",
            "model_name": config.model_name,
            "detect_model_name": config.detect_model_name,
            "pose_model_name": config.pose_model_name,
            "depth_model_name": config.depth_model_name,
            "imgsz": config.imgsz
        })
    except Exception as e:
        return JSONResponse({"status": "error", "message": str(e)}, status_code=400)

@app.post("/api/select_video")
def select_video(payload: SelectVideoPayload):
    global export_state
    success = video_source.set_video_path(payload.path)
    if success:
        visualizer.reset_counter()
        config.total_unique_cows = 0
        export_state = {
            "active": False,
            "progress": 0,
            "current_frame": 0,
            "total_frames": 0,
            "status_text": "",
            "download_url": "",
            "filename": "",
            "error": ""
        }
        # Instant response: Push raw frame 0 immediately (< 1ms)
        ret, frame = video_source.read()
        if ret and frame is not None and frame.size > 0:
            _encode_and_update(frame)
            video_source.needs_frame_process = True

        return JSONResponse({"status": "success", "path": video_source.current_video_path, "state": video_source.get_player_state()})
    return JSONResponse({"status": "error", "message": "Failed to open video file"}, status_code=400)

@app.post("/api/upload_video")
async def upload_video(file: UploadFile = File(...)):
    global export_state
    import re
    try:
        upload_dir = WORKSPACE_ROOT / "runs" / "detect_demo_test"
        upload_dir.mkdir(parents=True, exist_ok=True)

        # 1. Sanitize filename to safe ASCII for Windows & OpenCV
        orig_name = file.filename or "uploaded_video.mp4"
        ext = Path(orig_name).suffix.lower() or ".mp4"
        clean_base = re.sub(r'[^a-zA-Z0-9_-]', '_', Path(orig_name).stem)
        timestamp = int(time.time())
        safe_filename = f"upload_{timestamp}_{clean_base[:32]}{ext}"
        target_path = upload_dir / safe_filename

        # 2. Fast C-buffered disk writing
        with open(target_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer, length=4 * 1024 * 1024)

        # 3. Direct load into VideoSource (single-pass, avoids double open)
        success = video_source.set_video_path(str(target_path.resolve()))
        if not success:
            return JSONResponse({"status": "error", "message": "File video không đúng định dạng hoặc bị lỗi codec."}, status_code=400)

        # 4. Register video into playlist and reset trackers
        size_mb = round(target_path.stat().st_size / (1024 * 1024), 1)
        video_info = {
            "name": safe_filename,
            "path": str(target_path.resolve()),
            "size_mb": size_mb,
            "folder": upload_dir.name,
            "is_long": False,
            "duration_str": f"{round(video_source.frame_count / max(1, video_source.fps), 1)}s" if video_source.fps > 0 else "",
        }
        video_source.add_uploaded_video(video_info)
        visualizer.reset_counter()
        config.total_unique_cows = 0
        export_state = {
            "active": False,
            "progress": 0,
            "current_frame": 0,
            "total_frames": 0,
            "status_text": "",
            "download_url": "",
            "filename": "",
            "error": ""
        }

        # 5. Push frame 0 immediately for instant live view
        ret, frame = video_source.read()
        if ret and frame is not None and frame.size > 0:
            _encode_and_update(frame)
            video_source.needs_frame_process = True

        print(f"✅ [Server] Successfully uploaded & switched to: {safe_filename}")
        return JSONResponse({
            "status": "success",
            "filename": orig_name,
            "path": str(target_path.resolve()),
            "state": video_source.get_player_state()
        })

    except Exception as e:
        print(f"❌ [Server] Upload failed: {e}")
        return JSONResponse({"status": "error", "message": f"Lỗi upload: {str(e)}"}, status_code=500)

@app.post("/api/reset_counter")
def reset_counter():
    visualizer.reset_counter()
    config.total_unique_cows = 0
    pipeline.reset()
    return JSONResponse({"status": "success"})

# =============================================================================
# 6.4 VETERINARY HEALTH & BIOMECHANICS APIS
# =============================================================================
class AlertAcknowledgePayload(BaseModel):
    status: str = "confirmed_true"
    user: str = "Staff"

@app.get("/api/health_overview")
def get_health_overview():
    overview = pipeline.get_health_overview()
    overview["ambient_temperature_c"] = config.ambient_temperature_c
    overview["ambient_humidity_pct"] = config.ambient_humidity_pct
    overview["heat_stress_enabled"] = config.heat_stress_enabled
    return JSONResponse(overview)

@app.get("/api/health_alerts")
def get_health_alerts(limit: int = 50, status: str | None = None, cow_id: str | None = None):
    alerts = pipeline.alert_generator.get_recent_alerts(limit=limit, status=status, cow_id=cow_id)
    counts = pipeline.alert_generator.get_counts()
    return JSONResponse({"alerts": alerts, "counts": counts})

@app.post("/api/health_alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: str, payload: AlertAcknowledgePayload):
    success = pipeline.alert_generator.acknowledge(alert_id, status=payload.status, user=payload.user)
    return JSONResponse({"status": "success" if success else "error", "alert_id": alert_id})

@app.get("/api/health_cow/{cow_id}/history")
def get_cow_health_history(cow_id: str, days: int = 7):
    history = pipeline.activity_tracker.get_history(cow_id, days=days)
    baseline = pipeline.activity_tracker.get_baseline(cow_id)
    return JSONResponse({"cow_id": cow_id, "history": history, "baseline": baseline})

# =============================================================================
# 6.4.2 RGB-D FEED MONITORING & ACCESSIBILITY APIS (STAGE 8-11 / PRIORITY 2)
# =============================================================================
class FeedSettingsPayload(BaseModel):
    feed_type: str | None = None
    moisture_percent: float | None = None

class FeedApprovalPayload(BaseModel):
    measurement_id: int
    user: str = "Admin"

@app.get("/api/feed/status")
def get_feed_status():
    return JSONResponse(feed_monitor.get_status())

@app.get("/api/feed/history")
def get_feed_history(limit: int = 50):
    return JSONResponse({"history": feed_monitor.get_history(limit=limit)})

@app.post("/api/feed/calibrate_baseline")
def calibrate_feed_baseline():
    ok = feed_monitor.calibrate_baseline()
    return JSONResponse({"status": "success" if ok else "failed"})

@app.post("/api/feed/settings")
def update_feed_settings(payload: FeedSettingsPayload):
    if payload.feed_type:
        feed_monitor.set_feed_type(payload.feed_type, payload.moisture_percent)
        feed_monitor.process_frame()
    return JSONResponse({
        "status": "success",
        "feed_type": feed_monitor.feed_type,
        "moisture_percent": feed_monitor.moisture_percent
    })

@app.post("/api/feed/decision/approve")
def approve_feed_decision(payload: FeedApprovalPayload):
    ok = feed_monitor.approve_action(payload.measurement_id, user=payload.user)
    return JSONResponse({"status": "success" if ok else "failed"})

# =============================================================================
# 6.5 YOUTUBE-STYLE VIDEO PLAYER CONTROLLER APIs
# =============================================================================
class SeekPayload(BaseModel):
    frame: int | None = None
    percent: float | None = None

class StepPayload(BaseModel):
    delta: int = 1

class JumpPayload(BaseModel):
    delta: float = 5.0

class SpeedPayload(BaseModel):
    speed: float = 1.0

class LoopPayload(BaseModel):
    loop: bool = True

@app.get("/api/player_state")
def get_player_state():
    return JSONResponse(video_source.get_player_state())

@app.post("/api/player_play")
def player_play():
    video_source.play()
    ret, frame = video_source.get_current_raw_frame()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
    video_source.needs_frame_process = True
    return JSONResponse({"status": "success", "is_paused": video_source.is_paused, "state": video_source.get_player_state()})

@app.post("/api/player_pause")
def player_pause():
    video_source.pause()
    ret, frame = video_source.get_current_raw_frame()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
    video_source.needs_frame_process = True
    return JSONResponse({"status": "success", "is_paused": video_source.is_paused, "state": video_source.get_player_state()})

@app.post("/api/player_toggle")
def player_toggle():
    is_paused = video_source.toggle_pause()
    ret, frame = video_source.get_current_raw_frame()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
    video_source.needs_frame_process = True
    return JSONResponse({"status": "success", "is_paused": is_paused, "state": video_source.get_player_state()})

@app.post("/api/player_replay")
def player_replay():
    video_source.replay()
    ret, frame = video_source.get_current_raw_frame()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
    video_source.needs_frame_process = True
    return JSONResponse({"status": "success", "is_paused": video_source.is_paused, "state": video_source.get_player_state()})

class AutoNextPayload(BaseModel):
    auto_next: bool = True

@app.post("/api/player_seek")
def player_seek(payload: SeekPayload):
    if payload.frame is not None:
        video_source.seek_frame(payload.frame)
    elif payload.percent is not None:
        video_source.seek_percent(payload.percent)
    
    # Fast path: immediately push raw frame to stream for instant 60 FPS scrub response!
    ret, frame = video_source.get_current_raw_frame()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
    video_source.needs_frame_process = True
    return JSONResponse({"status": "success", "state": video_source.get_player_state()})

@app.post("/api/player_step")
def player_step(payload: StepPayload):
    video_source.step_frame(payload.delta)
    ret, frame = video_source.get_current_raw_frame()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
    video_source.needs_frame_process = True
    return JSONResponse({"status": "success", "state": video_source.get_player_state()})

@app.post("/api/player_jump")
def player_jump(payload: JumpPayload):
    video_source.jump_seconds(payload.delta)
    ret, frame = video_source.get_current_raw_frame()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
    video_source.needs_frame_process = True
    return JSONResponse({"status": "success", "state": video_source.get_player_state()})

@app.post("/api/player_next")
def player_next():
    success, next_name = video_source.next_video()
    visualizer.reset_counter()
    config.total_unique_cows = 0
    ret, frame = video_source.read()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
        video_source.needs_frame_process = True
    return JSONResponse({"status": "success" if success else "error", "video_name": next_name, "state": video_source.get_player_state()})

@app.post("/api/player_prev")
def player_prev():
    success, prev_name = video_source.prev_video()
    visualizer.reset_counter()
    config.total_unique_cows = 0
    ret, frame = video_source.read()
    if ret and frame is not None and frame.size > 0:
        _encode_and_update(frame)
        video_source.needs_frame_process = True
    return JSONResponse({"status": "success" if success else "error", "video_name": prev_name, "state": video_source.get_player_state()})

@app.post("/api/player_auto_next")
def player_auto_next(payload: AutoNextPayload):
    video_source.set_auto_next(payload.auto_next)
    return JSONResponse({"status": "success", "auto_next": video_source.auto_next, "state": video_source.get_player_state()})

@app.get("/api/videos")
def get_videos(force_rescan: bool = False):
    return JSONResponse(video_source.get_discovered_videos(force_rescan=force_rescan))

@app.post("/api/player_speed")
def player_speed(payload: SpeedPayload):
    video_source.set_playback_speed(payload.speed)
    config.playback_speed = video_source.playback_speed
    return JSONResponse({"status": "success", "playback_speed": video_source.playback_speed, "state": video_source.get_player_state()})

class FpsPayload(BaseModel):
    fps: int

@app.post("/api/player_fps")
def player_fps(payload: FpsPayload):
    video_source.set_target_fps(payload.fps)
    config.target_fps = payload.fps
    return JSONResponse({"status": "success", "target_fps": payload.fps, "state": video_source.get_player_state()})

@app.post("/api/player_loop")
def player_loop(payload: LoopPayload):
    video_source.set_loop(payload.loop)
    return JSONResponse({"status": "success", "loop": video_source.loop, "auto_next": video_source.auto_next})

# =============================================================================
# 7. INTERACTIVE KEYPOINT CORRECTION & CONTINUAL LEARNING APIs
# =============================================================================
IMPROVED_DIR = WORKSPACE_ROOT / "data" / "active" / "framcai_tien"
IMPROVED_IMG_DIR = IMPROVED_DIR / "images"
IMPROVED_LBL_DIR = IMPROVED_DIR / "labels"
IMPROVED_VIS_DIR = IMPROVED_DIR / "visual_review"
IMPROVED_MANIFEST = IMPROVED_DIR / "manifest.json"

for p in [IMPROVED_IMG_DIR, IMPROVED_LBL_DIR, IMPROVED_VIS_DIR]:
    p.mkdir(parents=True, exist_ok=True)

if not IMPROVED_MANIFEST.exists():
    IMPROVED_MANIFEST.write_text("[]", encoding="utf-8")

KEYPOINT_NAMES_16 = [
    "head_top", "neck", "spine",
    "right_front_root", "right_front_knee", "right_front_hoof",
    "left_front_root", "left_front_knee", "left_front_hoof",
    "coccyx",
    "right_hind_root", "right_hind_knee", "right_hind_hoof",
    "left_hind_root", "left_hind_knee", "left_hind_hoof"
]

SKELETON_EDGES_16 = [
    (0, 1, (255, 200, 0)),    # Head -> Neck
    (1, 2, (0, 255, 255)),    # Neck -> Spine
    (2, 9, (0, 200, 255)),    # Spine -> Coccyx
    (2, 3, (255, 100, 0)), (3, 4, (255, 150, 0)), (4, 5, (255, 220, 0)),     # Front Right (Spine -> Root)
    (2, 6, (0, 255, 100)), (6, 7, (0, 220, 150)), (7, 8, (0, 255, 220)),     # Front Left (Spine -> Root)
    (9, 10, (200, 0, 255)), (10, 11, (220, 50, 255)), (11, 12, (255, 100, 255)), # Hind Right
    (9, 13, (0, 100, 255)), (13, 14, (0, 150, 255)), (14, 15, (50, 200, 255)),   # Hind Left
]

class ImprovedKeypointItem(BaseModel):
    id: int
    name: str | None = None
    x: float
    y: float
    v: int = 2

class ImprovedCowItem(BaseModel):
    id: int | None = 1
    box: list[float]  # [x1, y1, x2, y2]
    angle: float = 0.0
    keypoints: list[ImprovedKeypointItem]

class SaveImprovedPayload(BaseModel):
    image_base64: str | None = None
    objects: list[ImprovedCowItem]
    auto_learn: bool = False

# -----------------------------------------------------------------------------
# DETECT ANNOTATION STORAGE (ISOLATED IN data/active/detect_framcai_tien)
# -----------------------------------------------------------------------------
DETECT_IMPROVED_DIR = WORKSPACE_ROOT / "data" / "active" / "detect_framcai_tien"
DETECT_IMPROVED_IMG_DIR = DETECT_IMPROVED_DIR / "images"
DETECT_IMPROVED_LBL_DIR = DETECT_IMPROVED_DIR / "labels"
DETECT_IMPROVED_OBB_DIR = DETECT_IMPROVED_DIR / "labels_obb"
DETECT_IMPROVED_VIS_DIR = DETECT_IMPROVED_DIR / "visual_review"
DETECT_IMPROVED_MANIFEST = DETECT_IMPROVED_DIR / "manifest.json"

for _p in [DETECT_IMPROVED_IMG_DIR, DETECT_IMPROVED_LBL_DIR, DETECT_IMPROVED_OBB_DIR, DETECT_IMPROVED_VIS_DIR]:
    _p.mkdir(parents=True, exist_ok=True)

if not DETECT_IMPROVED_MANIFEST.exists():
    DETECT_IMPROVED_MANIFEST.write_text("[]", encoding="utf-8")

_detect_yaml = DETECT_IMPROVED_DIR / "dataset.yaml"
if not _detect_yaml.exists():
    _dir_posix = DETECT_IMPROVED_DIR.resolve().as_posix()
    _detect_yaml.write_text(f"""# YOLO Detection Dataset
path: {_dir_posix}
train: images
val: images
nc: 1
names: ['cow']
""", encoding="utf-8")

class DetectBoxItem(BaseModel):
    id: int | None = 1
    box: list[float]  # [x1, y1, x2, y2]
    angle: float = 0.0  # degrees
    cls_id: int = 0
    name: str = "cow"

class SaveDetectPayload(BaseModel):
    image_base64: str | None = None
    objects: list[DetectBoxItem]
    auto_learn: bool = False

@app.get("/api/pause_frame")
def pause_frame():
    """Pauses the video and returns current pristine frame + AI detections & keypoints for interactive editing."""
    import base64
    video_source.pause()
    ret, frame = video_source.get_current_raw_frame()
    if not ret or frame is None or frame.size == 0:
        return JSONResponse({"status": "error", "message": "Không thể chụp khung hình hiện tại."}, status_code=400)
    
    h, w = frame.shape[:2]
    
    # Run active detector & pose model on this frame to extract initial keypoints
    detected_objects = []
    try:
        det_m = model_manager.get_detect_model()
        pose_m = model_manager.get_pose_model()
        
        if det_m is not None:
            det_res = det_m.predict(frame, conf=0.15, imgsz=config.imgsz, device=config.device, verbose=False)[0]
            if det_res.boxes is not None and len(det_res.boxes) > 0:
                boxes = det_res.boxes.xyxy.cpu().numpy()
                for b_idx, box in enumerate(boxes):
                    x1, y1, x2, y2 = [float(v) for v in box]
                    x1_c, y1_c = max(0, int(x1)), max(0, int(y1))
                    x2_c, y2_c = min(w, int(x2)), min(h, int(y2))
                    
                    cow_kpts = []
                    if x2_c > x1_c and y2_c > y1_c and pose_m is not None:
                        crop = frame[y1_c:y2_c, x1_c:x2_c]
                        pose_res = pose_m.predict(crop, conf=0.10, imgsz=640, device=config.device, verbose=False)[0]
                        if pose_res.keypoints is not None and len(pose_res.keypoints) > 0:
                            raw_kp = pose_res.keypoints.data[0].cpu().numpy()
                            for k_i in range(16):
                                if k_i < len(raw_kp):
                                    kx = float(raw_kp[k_i, 0] + x1_c)
                                    ky = float(raw_kp[k_i, 1] + y1_c)
                                    kc = float(raw_kp[k_i, 2])
                                    kv = 2 if kc >= 0.40 else (1 if kc >= 0.15 else 0)
                                else:
                                    kx, ky, kv = (x1 + x2) / 2.0, (y1 + y2) / 2.0, 0
                                cow_kpts.append({
                                    "id": k_i,
                                    "name": KEYPOINT_NAMES_16[k_i],
                                    "x": round(kx, 1),
                                    "y": round(ky, 1),
                                    "v": kv
                                })
                    
                    # Fallback if no pose output
                    if not cow_kpts:
                        for k_i in range(16):
                            cow_kpts.append({
                                "id": k_i,
                                "name": KEYPOINT_NAMES_16[k_i],
                                "x": round((x1 + x2) / 2.0, 1),
                                "y": round((y1 + y2) / 2.0, 1),
                                "v": 1
                            })
                    
                    detected_objects.append({
                        "id": b_idx + 1,
                        "box": [round(x1, 1), round(y1, 1), round(x2, 1), round(y2, 1)],
                        "angle": 0.0,
                        "keypoints": cow_kpts
                    })
    except Exception as e:
        print(f"⚠️ [PauseFrame] Inference assist note: {e}")

    # Fallback default box if none detected
    if not detected_objects:
        default_box = [round(w * 0.2, 1), round(h * 0.2, 1), round(w * 0.8, 1), round(h * 0.8, 1)]
        default_kpts = []
        for k_i in range(16):
            default_kpts.append({
                "id": k_i,
                "name": KEYPOINT_NAMES_16[k_i],
                "x": round(w * 0.5, 1),
                "y": round(h * 0.5, 1),
                "v": 2
            })
        detected_objects.append({"id": 1, "box": default_box, "angle": 0.0, "keypoints": default_kpts})

    # Encode raw frame to Base64
    _, buf = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 95])
    img_b64 = "data:image/jpeg;base64," + base64.b64encode(buf).decode('utf-8')

    return JSONResponse({
        "status": "success",
        "image_base64": img_b64,
        "width": w,
        "height": h,
        "objects": detected_objects,
        "keypoint_names": KEYPOINT_NAMES_16,
        "skeleton_edges": [(e[0], e[1]) for e in SKELETON_EDGES_16],
        "message": "Đã tạm dừng video thành công. Bạn có thể chỉnh sửa keypoint trực tiếp."
    })

@app.post("/api/resume_stream")
def resume_stream():
    """Resumes the video playback."""
    video_source.resume()
    return JSONResponse({"status": "success", "message": "Đã tiếp tục phát video."})

@app.post("/api/save_improved_frame")
def save_improved_frame(payload: SaveImprovedPayload, background_tasks: BackgroundTasks):
    """Saves the user-corrected frame and 16 keypoints to data/active/framcai_tien and optionally runs online learning."""
    import base64
    import json
    
    # 1. Fetch raw frame from video_source or payload
    ret, frame = video_source.get_current_raw_frame()
    if payload.image_base64 and "," in payload.image_base64:
        try:
            b64_data = payload.image_base64.split(",", 1)[1]
            img_bytes = base64.b64decode(b64_data)
            nparr = np.frombuffer(img_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        except Exception:
            pass

    if frame is None or frame.size == 0:
        return JSONResponse({"status": "error", "message": "Không tìm thấy dữ liệu ảnh để lưu."}, status_code=400)

    h, w = frame.shape[:2]
    timestamp = time.strftime("%Y%m%d_%H%M%S")
    unique_id = f"{timestamp}_{int(time.time() * 1000) % 10000:04d}"
    sample_stem = f"frame_improved_{unique_id}"

    img_path = IMPROVED_IMG_DIR / f"{sample_stem}.jpg"
    lbl_path = IMPROVED_LBL_DIR / f"{sample_stem}.txt"
    vis_path = IMPROVED_VIS_DIR / f"{sample_stem}_overlay.jpg"

    # 2. Save high-res JPEG image
    cv2.imwrite(str(img_path.resolve()), frame, [cv2.IMWRITE_JPEG_QUALITY, 95])

    # 3. Format & Save YOLO Pose label (.txt)
    label_lines = []
    vis_img = frame.copy()

    for obj in payload.objects:
        bx1, by1, bx2, by2 = obj.box
        bw = max(1.0, bx2 - bx1)
        bh = max(1.0, by2 - by1)
        cx = (bx1 + bx2) / (2.0 * w)
        cy = (by1 + by2) / (2.0 * h)
        norm_w = bw / w
        norm_h = bh / h

        line_parts = [f"0 {cx:.6f} {cy:.6f} {norm_w:.6f} {norm_h:.6f}"]

        # Draw box on overlay
        cv2.rectangle(vis_img, (int(bx1), int(by1)), (int(bx2), int(by2)), (0, 255, 128), 2)

        kpt_map = {k.id: k for k in obj.keypoints}
        kpts_ordered = []
        for i in range(16):
            if i in kpt_map:
                k_obj = kpt_map[i]
                norm_kx = max(0.0, min(1.0, k_obj.x / w))
                norm_ky = max(0.0, min(1.0, k_obj.y / h))
                v_state = int(k_obj.v)
            else:
                norm_kx, norm_ky, v_state = cx, cy, 0

            line_parts.append(f"{norm_kx:.6f} {norm_ky:.6f} {v_state}")
            kpts_ordered.append((norm_kx * w, norm_ky * h, v_state))

        label_lines.append(" ".join(line_parts))

        # Draw skeleton on overlay
        for (idx1, idx2, color) in SKELETON_EDGES_16:
            p1 = kpts_ordered[idx1]
            p2 = kpts_ordered[idx2]
            if p1[2] > 0 and p2[2] > 0:
                cv2.line(vis_img, (int(p1[0]), int(p1[1])), (int(p2[0]), int(p2[1])), color, 3, cv2.LINE_AA)

        for i, (px, py, pv) in enumerate(kpts_ordered):
            if pv > 0:
                color = (0, 255, 0) if pv == 2 else (0, 255, 255)
                cv2.circle(vis_img, (int(px), int(py)), 6, color, -1, cv2.LINE_AA)
                cv2.circle(vis_img, (int(px), int(py)), 7, (0, 0, 0), 1, cv2.LINE_AA)

    lbl_path.write_text("\n".join(label_lines) + "\n", encoding="utf-8")
    cv2.imwrite(str(vis_path.resolve()), vis_img)

    # 4. Update manifest.json
    manifest_data = []
    try:
        if IMPROVED_MANIFEST.exists():
            manifest_data = json.loads(IMPROVED_MANIFEST.read_text(encoding="utf-8"))
    except Exception:
        manifest_data = []

    manifest_data.append({
        "sample_id": sample_stem,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "video_source": Path(video_source.current_video_path or "live").name,
        "cows_count": len(payload.objects),
        "img_path": str(img_path.relative_to(WORKSPACE_ROOT)),
        "lbl_path": str(lbl_path.relative_to(WORKSPACE_ROOT)),
        "vis_path": str(vis_path.relative_to(WORKSPACE_ROOT)),
        "auto_learned": payload.auto_learn
    })
    IMPROVED_MANIFEST.write_text(json.dumps(manifest_data, indent=2, ensure_ascii=False), encoding="utf-8")

    total_count = len(manifest_data)
    print(f"💾 [FrameCaiTien] Saved improved frame #{total_count}: {sample_stem} ({len(payload.objects)} cows)")

    # 5. Online Auto-Learn (Fine-tuning step) if requested
    if payload.auto_learn:
        def run_quick_learn():
            try:
                print(f"⚡ [AutoLearn] Triggering single-batch keypoint gradient update on {sample_stem}...")
                pose_m = model_manager.get_pose_model()
                # Create a mini temporary data yaml for the single frame
                mini_yaml = IMPROVED_DIR / "mini_train.yaml"
                mini_yaml.write_text(f"""
path: {str(IMPROVED_DIR.resolve())}
train: images
val: images
names:
  0: cow
kpt_shape: [16, 3]
flip_idx: [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]
""", encoding="utf-8")
                # Run 1 quick fast epoch in background
                pose_m.train(
                    data=str(mini_yaml.resolve()),
                    epochs=1,
                    imgsz=640,
                    batch=1,
                    device=config.device,
                    pose=5.0,
                    kobj=2.0,
                    verbose=False,
                    plots=False,
                    val=False,
                    project=str(WORKSPACE_ROOT / "runs/pose_online"),
                    name="online_learn",
                    exist_ok=True
                )
                print(f"🎉 [AutoLearn] Model successfully updated from {sample_stem}!")
            except Exception as le:
                print(f"⚠️ [AutoLearn] Note: {le}")

        background_tasks.add_task(run_quick_learn)

    # 6. Resume video stream
    video_source.resume()

    return JSONResponse({
        "status": "success",
        "sample_id": sample_stem,
        "total_improved_frames": total_count,
        "saved_image": str(img_path.relative_to(WORKSPACE_ROOT)),
        "saved_label": str(lbl_path.relative_to(WORKSPACE_ROOT)),
        "auto_learned": payload.auto_learn,
        "message": f"Đã lưu thành công frame cải tiến vào data/active/framcai_tien! Tổng số mẫu đã lưu: {total_count}"
    })

@app.get("/api/improved_stats")
def get_improved_stats():
    """Returns statistics about frames stored in data/active/framcai_tien."""
    import json
    manifest_data = []
    try:
        if IMPROVED_MANIFEST.exists():
            manifest_data = json.loads(IMPROVED_MANIFEST.read_text(encoding="utf-8"))
    except Exception:
        manifest_data = []

    return JSONResponse({
        "total_count": len(manifest_data),
        "recent_samples": manifest_data[-10:],
        "directory": str(IMPROVED_DIR.resolve())
    })

@app.post("/api/save_detect_frame")
def save_detect_frame(payload: SaveDetectPayload, background_tasks: BackgroundTasks):
    """Saves user-annotated bounding boxes & rotated OBB to data/active/detect_framcai_tien."""
    import base64
    import json
    import math

    # 1. Fetch raw frame from video_source or payload
    ret, frame = video_source.get_current_raw_frame()
    if payload.image_base64 and "," in payload.image_base64:
        try:
            b64_data = payload.image_base64.split(",", 1)[1]
            img_bytes = base64.b64decode(b64_data)
            nparr = np.frombuffer(img_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        except Exception:
            pass

    if frame is None or frame.size == 0:
        return JSONResponse({"status": "error", "message": "Không tìm thấy dữ liệu ảnh để lưu."}, status_code=400)

    h, w = frame.shape[:2]
    timestamp = time.strftime("%Y%m%d_%H%M%S")
    unique_id = f"{timestamp}_{int(time.time() * 1000) % 10000:04d}"
    sample_stem = f"frame_detect_{unique_id}"

    img_path = DETECT_IMPROVED_IMG_DIR / f"{sample_stem}.jpg"
    lbl_path = DETECT_IMPROVED_LBL_DIR / f"{sample_stem}.txt"
    lbl_obb_path = DETECT_IMPROVED_OBB_DIR / f"{sample_stem}.txt"
    vis_path = DETECT_IMPROVED_VIS_DIR / f"{sample_stem}_overlay.jpg"

    # 2. Save high-res JPEG image
    cv2.imwrite(str(img_path.resolve()), frame, [cv2.IMWRITE_JPEG_QUALITY, 95])

    # 3. Format & Save standard YOLO detect label AND YOLO OBB label
    std_lines = []
    obb_lines = []
    vis_img = frame.copy()

    for obj in payload.objects:
        bx1, by1, bx2, by2 = obj.box
        bw = max(1.0, bx2 - bx1)
        bh = max(1.0, by2 - by1)
        cx = (bx1 + bx2) / 2.0
        cy = (by1 + by2) / 2.0
        norm_cx = cx / w
        norm_cy = cy / h
        norm_w = bw / w
        norm_h = bh / h
        cls_id = getattr(obj, "cls_id", 0)
        angle = getattr(obj, "angle", 0.0)

        # Standard YOLO Detection line: cls cx cy w h
        std_lines.append(f"{cls_id} {norm_cx:.6f} {norm_cy:.6f} {norm_w:.6f} {norm_h:.6f}")

        # YOLO OBB 4 corners (TL, TR, BR, BL) rotated by angle
        rad = math.radians(angle)
        cos_a = math.cos(rad)
        sin_a = math.sin(rad)
        corners = [
            (-bw / 2.0, -bh / 2.0),
            (bw / 2.0, -bh / 2.0),
            (bw / 2.0, bh / 2.0),
            (-bw / 2.0, bh / 2.0)
        ]
        poly_pts = []
        obb_coords = []
        for ox, oy in corners:
            px = cx + ox * cos_a - oy * sin_a
            py = cy + ox * sin_a + oy * cos_a
            poly_pts.append([int(round(px)), int(round(py))])
            obb_coords.append(f"{max(0.0, min(1.0, px / w)):.6f} {max(0.0, min(1.0, py / h)):.6f}")

        obb_lines.append(f"{cls_id} " + " ".join(obb_coords))

        # Render on visual review image
        poly_np = np.array(poly_pts, dtype=np.int32).reshape((-1, 1, 2))
        cv2.polylines(vis_img, [poly_np], isClosed=True, color=(0, 230, 115), thickness=2, lineType=cv2.LINE_AA)

        # Draw orientation vector pointing to top/front edge (heading)
        top_mid_x = int(round(cx + 0.0 * cos_a - (-bh / 2.0) * sin_a))
        top_mid_y = int(round(cy + 0.0 * sin_a + (-bh / 2.0) * cos_a))
        cv2.arrowedLine(vis_img, (int(cx), int(cy)), (top_mid_x, top_mid_y), (0, 255, 255), 2, tipLength=0.25)

        # Label tag
        tag_text = f"Cow #{obj.id or 1} [{angle:.1f}\u00b0]"
        cv2.putText(vis_img, tag_text, (int(bx1), max(18, int(by1) - 6)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 230, 115), 1, cv2.LINE_AA)

    lbl_path.write_text("\n".join(std_lines) + "\n", encoding="utf-8")
    lbl_obb_path.write_text("\n".join(obb_lines) + "\n", encoding="utf-8")
    cv2.imwrite(str(vis_path.resolve()), vis_img)

    # 4. Update manifest.json for Detect
    manifest_data = []
    try:
        if DETECT_IMPROVED_MANIFEST.exists():
            manifest_data = json.loads(DETECT_IMPROVED_MANIFEST.read_text(encoding="utf-8"))
    except Exception:
        manifest_data = []

    manifest_data.append({
        "sample_id": sample_stem,
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "video_source": Path(video_source.current_video_path or "live").name,
        "cows_count": len(payload.objects),
        "boxes": [{"id": o.id, "box": o.box, "angle": o.angle} for o in payload.objects],
        "img_path": str(img_path.relative_to(WORKSPACE_ROOT)),
        "lbl_path": str(lbl_path.relative_to(WORKSPACE_ROOT)),
        "lbl_obb_path": str(lbl_obb_path.relative_to(WORKSPACE_ROOT)),
        "vis_path": str(vis_path.relative_to(WORKSPACE_ROOT)),
        "auto_learned": payload.auto_learn
    })
    DETECT_IMPROVED_MANIFEST.write_text(json.dumps(manifest_data, indent=2, ensure_ascii=False), encoding="utf-8")
    total_count = len(manifest_data)
    print(f"\ud83d\udce6 [DetectFramCaiTien] Saved detect frame #{total_count}: {sample_stem} ({len(payload.objects)} boxes)")

    # 5. Online Auto-Learn for Detection (Fine-tunes detection model, completely separate from Pose)
    if payload.auto_learn:
        def run_quick_learn_detect():
            try:
                print(f"\u26a1 [AutoLearnDetect] Triggering single-batch detection fine-tuning on {sample_stem}...")
                det_m = model_manager.get_detect_model()
                if det_m is not None:
                    mini_yaml = DETECT_IMPROVED_DIR / "mini_train.yaml"
                    _dir_posix = DETECT_IMPROVED_DIR.resolve().as_posix()
                    mini_yaml.write_text(f"""
path: {_dir_posix}
train: images
val: images
nc: 1
names: ['cow']
""", encoding="utf-8")
                    det_m.train(
                        data=str(mini_yaml.resolve()),
                        epochs=1,
                        imgsz=config.imgsz,
                        batch=1,
                        device=config.device,
                        verbose=False,
                        plots=False,
                        val=False,
                        project=str(WORKSPACE_ROOT / "runs/detect_online"),
                        name="online_learn",
                        exist_ok=True
                    )
                    print(f"\ud83c\udf89 [AutoLearnDetect] Detection model successfully fine-tuned with {sample_stem}!")
            except Exception as le:
                print(f"\u26a0\ufe0f [AutoLearnDetect] Note: {le}")

        background_tasks.add_task(run_quick_learn_detect)

    # 6. Resume video stream
    video_source.resume()

    return JSONResponse({
        "status": "success",
        "sample_id": sample_stem,
        "total_detect_frames": total_count,
        "saved_image": str(img_path.relative_to(WORKSPACE_ROOT)),
        "saved_label": str(lbl_path.relative_to(WORKSPACE_ROOT)),
        "saved_label_obb": str(lbl_obb_path.relative_to(WORKSPACE_ROOT)),
        "auto_learned": payload.auto_learn,
        "message": f"Đã lưu thành công frame detect vào data/active/detect_framcai_tien! Tổng số mẫu đã lưu: {total_count}"
    })

@app.get("/api/detect_improved_stats")
def get_detect_improved_stats():
    """Returns statistics about detection frames stored in data/active/detect_framcai_tien."""
    import json
    manifest_data = []
    try:
        if DETECT_IMPROVED_MANIFEST.exists():
            manifest_data = json.loads(DETECT_IMPROVED_MANIFEST.read_text(encoding="utf-8"))
    except Exception:
        manifest_data = []

    return JSONResponse({
        "total_count": len(manifest_data),
        "recent_samples": manifest_data[-10:],
        "directory": str(DETECT_IMPROVED_DIR.resolve())
    })

# 7. Video Export & Download APIs
class StartExportPayload(BaseModel):
    view_mode: str = "overlay"  # "overlay", "split_screen", "black_canvas"
    mode: str = "all_in_one"
    layer_skeleton: bool = True
    layer_mask: bool = False
    layer_box: bool = True
    layer_id: bool = True
    max_frames: int | None = None  # None or 0 means full video
    conf: float | None = None
    conf_kpt: float | None = None

export_state: dict[str, Any] = {
    "active": False,
    "progress": 0,
    "current_frame": 0,
    "total_frames": 0,
    "status_text": "Sẵn sàng",
    "download_url": "",
    "filename": "",
    "error": ""
}

def export_video_task(source_video: str, output_file: Path, cfg_copy: LiveConfig, max_frames: int | None = None):
    global export_state
    try:
        export_state["active"] = True
        export_state["progress"] = 0
        export_state["error"] = ""
        export_state["status_text"] = "Đang khởi tạo AI Engine..."
        
        cap = cv2.VideoCapture(source_video)
        if not cap.isOpened():
            export_state["active"] = False
            export_state["error"] = "Không thể mở file video nguồn"
            export_state["status_text"] = "Lỗi nạp video"
            return
            
        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_in_vid = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        if max_frames and max_frames > 0:
            total_frames = min(total_in_vid if total_in_vid > 0 else max_frames, max_frames)
        else:
            total_frames = total_in_vid if total_in_vid > 0 else 500
            
        export_state["total_frames"] = total_frames
        
        # Calculate correct output dimensions based on view mode (split-screen is 2 * w)
        out_w = (w * 2) if cfg_copy.view_mode == "split_screen" else w
        out_h = h
        
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        out = cv2.VideoWriter(str(output_file.resolve()), fourcc, fps, (out_w, out_h))
        
        export_pipeline = pipeline  # Use active pipeline
        frame_idx = 0
        
        while frame_idx < total_frames:
            ret, frame = cap.read()
            if not ret:
                break
                
            frame_idx += 1
            annotated = export_pipeline.process_frame(frame, cfg_copy)
            
            # Ensure frame size strictly matches video writer specification
            if annotated.shape[1] != out_w or annotated.shape[0] != out_h:
                annotated = cv2.resize(annotated, (out_w, out_h))
                
            out.write(annotated)
            
            pct = int((frame_idx / total_frames) * 100)
            export_state["progress"] = pct
            export_state["current_frame"] = frame_idx
            export_state["status_text"] = f"Đang xuất AI ({cfg_copy.view_mode}): {frame_idx}/{total_frames} khung hình ({pct}%)"
            
        cap.release()
        out.release()
        
        export_state["active"] = False
        export_state["progress"] = 100
        export_state["status_text"] = "Xuất video AI thành công!"
        export_state["filename"] = output_file.name
        export_state["download_url"] = f"/api/download_file?filename={output_file.name}"
        print(f"🎉 [Export] Successfully saved AI video: {output_file.name} ({out_w}x{out_h})")
        
    except Exception as e:
        print(f"❌ [Export] Error: {e}")
        export_state["active"] = False
        export_state["error"] = str(e)
        export_state["status_text"] = f"Lỗi xuất video: {str(e)}"

@app.post("/api/start_export")
def start_export(payload: StartExportPayload, background_tasks: BackgroundTasks):
    global export_state
    if export_state["active"]:
        return JSONResponse({"status": "busy", "message": "Đang có tiến trình xuất video khác đang chạy.", "progress": export_state["progress"]})
        
    cur_vid = video_source.current_video_path
    if not cur_vid or not Path(cur_vid).exists():
        return JSONResponse({"status": "error", "message": "Chưa chọn file video nguồn hợp lệ."}, status_code=400)
        
    export_dir = WORKSPACE_ROOT / "runs" / "detect_demo_test"
    export_dir.mkdir(parents=True, exist_ok=True)
    
    timestamp = int(time.time())
    v_mode = payload.view_mode or getattr(config, "view_mode", "overlay")
    out_name = f"cow_ai_{payload.mode}_{v_mode}_{timestamp}.mp4"
    out_path = export_dir / out_name
    
    # Create custom config for export
    import copy
    cfg_copy = copy.copy(config)
    cfg_copy.view_mode = v_mode
    cfg_copy.mode = payload.mode
    cfg_copy.layer_skeleton = payload.layer_skeleton
    cfg_copy.layer_mask = payload.layer_mask
    cfg_copy.layer_box = payload.layer_box
    cfg_copy.layer_id = payload.layer_id
    if payload.conf is not None: cfg_copy.conf = payload.conf
    if payload.conf_kpt is not None: cfg_copy.conf_kpt = payload.conf_kpt
    
    background_tasks.add_task(export_video_task, cur_vid, out_path, cfg_copy, payload.max_frames)
    return JSONResponse({
        "status": "started",
        "filename": out_name,
        "view_mode": v_mode,
        "message": f"Bắt đầu xuất video AI ({v_mode})..."
    })

@app.get("/api/export_status")
def get_export_status():
    return JSONResponse(export_state)

@app.get("/api/download_file")
def download_file(filename: str = Query(...)):
    export_dir = WORKSPACE_ROOT / "runs" / "detect_demo_test"
    target_file = export_dir / Path(filename).name
    if not target_file.exists():
        return JSONResponse({"status": "error", "message": "File không tồn tại hoặc đã bị xóa."}, status_code=404)
        
    return FileResponse(
        path=str(target_file.resolve()),
        filename=target_file.name,
        media_type="video/mp4"
    )

@app.get("/api/download_raw_video")
def download_raw_video():
    cur_vid = video_source.current_video_path
    if not cur_vid or not Path(cur_vid).exists():
        return JSONResponse({"status": "error", "message": "Chưa có video nguồn."}, status_code=404)
        
    p = Path(cur_vid)
    return FileResponse(
        path=str(p.resolve()),
        filename=p.name,
        media_type="video/mp4"
    )

# 8. Launcher Entry Point
def run_server(port: int = 8090, device: str = "0", video: str | None = None):
    import webbrowser
    config.device = device
    video_source.start(video)

    # Pre-encode first frame immediately so stream never starts empty/black
    ret, initial_frame = video_source.read()
    if ret and initial_frame is not None and initial_frame.size > 0:
        _encode_and_update(initial_frame)

    # 1. Launch video streaming inference worker and async JPEG encoder immediately
    threading.Thread(target=_async_jpeg_encoder_loop, daemon=True).start()
    worker_t = threading.Thread(target=inference_worker_loop, daemon=True)
    worker_t.start()

    # 2. Preload active models in background thread with instant kernel warmup
    def _bg_warmup():
        with pipeline_lock:
            try:
                print("⏳ [Server] Đang nạp mô hình AI chính (Detect + Pose) vào GPU VRAM...", flush=True)
                m_det = model_manager.get_detect_model()
                m_pose = model_manager.get_pose_model()
                
                # Khởi động sẵn CUDA kernels để ngay khi mở web đạt ngay 45-60 FPS mượt mà
                if torch.cuda.is_available() and str(device) != "cpu":
                    dummy = np.zeros((config.imgsz, config.imgsz, 3), dtype=np.uint8)
                    if m_det: m_det.predict(dummy, imgsz=config.imgsz, device=device, verbose=False)
                    if m_pose: m_pose.predict(dummy, imgsz=config.imgsz, device=device, verbose=False)
                    torch.cuda.synchronize()

                config.model_name = "🌟 YOLO26 Hybrid Engine (Detect + Pose)"
                vram_used = torch.cuda.memory_allocated() / (1024**3) if torch.cuda.is_available() else 0.0
                print(f"⚡ [Server] ĐÃ NẠP SẴN MÔ HÌNH VÀO GPU VRAM ({vram_used:.2f} GB)! Peak 60+ FPS Ready!", flush=True)
            except Exception as e:
                print(f"⚠️ Preload warning: {e}", flush=True)
            finally:
                models_ready_event.set()

    threading.Thread(target=_bg_warmup, daemon=True).start()

    # 3. Open browser automatically (if not already handled by startup launcher)
    if not os.environ.get("NO_BROWSER_AUTO"):
        def _open_browser():
            time.sleep(1.0)
            try:
                webbrowser.open(f"http://localhost:{port}")
            except Exception:
                pass

        threading.Thread(target=_open_browser, daemon=True).start()

    print("\n" + "🚀" * 38)
    print(" 🐮 ENTERPRISE COW MONITORING LIVE TOOL (3-IN-1)")
    print(f" 🌐 ACCESS WEB GUI: http://localhost:{port}")
    print("🚀" * 38 + "\n")

    uvicorn.run(app, host="0.0.0.0", port=port, log_level="warning")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Cow Monitoring Live Stream Server")
    parser.add_argument("--port", type=int, default=8090, help="Web server port")
    parser.add_argument("--device", default="0", help="CUDA device")
    parser.add_argument("--video", default=None, help="Initial video path to stream (e.g. 56-minute full cow video)")
    args = parser.parse_args()
    run_server(port=args.port, device=args.device, video=args.video)
