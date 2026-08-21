"""Realtime Mobile Cow Monitoring Server (FastAPI + WebSockets + YOLO Anti-Jump Pose).

Mở link trên điện thoại qua Wi-Fi / Mã QR code để xem camera live thời gian thực 
vừa Detection vừa Pose estimation trực tiếp trên điện thoại.

Usage:
    python scripts/run_realtime_mobile.py --port 8088 --device 0
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path

# Force UTF-8 stdout & stderr on Windows to prevent UnicodeEncodeError crashes
if sys.stdout and hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
if sys.stderr and hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
import cv2
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
import uvicorn

# 16 Cow Keypoint Connections
SKELETON_16 = [
    (0, 1), (1, 2), (2, 9),
    (1, 3), (3, 4), (4, 5),
    (1, 6), (6, 7), (7, 8),
    (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15),
]

COLOR_SPINE = (0, 255, 255)       # Yellow
COLOR_FRONT_RIGHT = (0, 165, 255) # Orange
COLOR_FRONT_LEFT = (0, 255, 0)    # Green
COLOR_HIND_RIGHT = (255, 191, 0)  # Cyan
COLOR_HIND_LEFT = (255, 0, 255)   # Magenta

BONE_COLORS = [
    COLOR_SPINE, COLOR_SPINE, COLOR_SPINE,
    COLOR_FRONT_RIGHT, COLOR_FRONT_RIGHT, COLOR_FRONT_RIGHT,
    COLOR_FRONT_LEFT, COLOR_FRONT_LEFT, COLOR_FRONT_LEFT,
    COLOR_HIND_RIGHT, COLOR_HIND_RIGHT, COLOR_HIND_RIGHT,
    COLOR_HIND_LEFT, COLOR_HIND_LEFT, COLOR_HIND_LEFT,
]

SIGMAS_16 = np.array([
    0.05, 0.05, 0.06,
    0.08, 0.08, 0.09,
    0.08, 0.08, 0.09,
    0.06,
    0.08, 0.08, 0.09,
    0.08, 0.08, 0.09,
], dtype=np.float32)


def compute_oks(kpts_a: np.ndarray, kpts_b: np.ndarray, box_area: float) -> float:
    val_a = kpts_a[:, 2] >= 0.20
    val_b = kpts_b[:, 2] >= 0.20
    valid_mask = val_a & val_b
    if not np.any(valid_mask):
        return 0.0
    scale = np.sqrt(max(box_area, 100.0))
    dists_sq = (kpts_a[valid_mask, 0] - kpts_b[valid_mask, 0]) ** 2 + \
               (kpts_a[valid_mask, 1] - kpts_b[valid_mask, 1]) ** 2
    sigmas_v = SIGMAS_16[valid_mask]
    oks_vals = np.exp(-dists_sq / (2 * (scale ** 2) * (sigmas_v ** 2) + 1e-6))
    return float(np.mean(oks_vals))


class BoxEMAFilter:
    def __init__(self, alpha: float = 0.40):
        self.alpha = alpha
        self.history: dict[int, list[float]] = {}

    def update(self, track_id: int, box: list[float]) -> list[float]:
        if track_id not in self.history:
            self.history[track_id] = list(box)
            return list(box)
        prev = self.history[track_id]
        smoothed = [
            self.alpha * curr + (1.0 - self.alpha) * p
            for curr, p in zip(box, prev)
        ]
        self.history[track_id] = smoothed
        return smoothed


class OneEuroFilter1D:
    def __init__(self, freq: float = 25.0, mincutoff: float = 0.3, beta: float = 0.05, dcutoff: float = 1.0):
        self.freq = freq
        self.mincutoff = mincutoff
        self.beta = beta
        self.dcutoff = dcutoff
        self.x_prev = None
        self.dx_prev = None

    def alpha(self, cutoff: float) -> float:
        tau = 1.0 / (2.0 * np.pi * cutoff + 1e-6)
        te = 1.0 / self.freq
        return 1.0 / (1.0 + tau / te)

    def filter(self, x: float) -> float:
        if self.x_prev is None:
            self.x_prev = float(x)
            self.dx_prev = 0.0
            return float(x)
        dx = (x - self.x_prev) * self.freq
        edx = self.alpha(self.dcutoff) * dx + (1.0 - self.alpha(self.dcutoff)) * self.dx_prev
        self.dx_prev = edx
        cutoff = self.mincutoff + self.beta * abs(edx)
        a = self.alpha(cutoff)
        x_filtered = a * x + (1.0 - a) * self.x_prev
        self.x_prev = x_filtered
        return x_filtered


class CowOKSOneEuroPoseFilter:
    def __init__(self, num_keypoints: int = 16, freq: float = 25.0, mincutoff: float = 0.05, beta: float = 0.08, min_conf: float = 0.15):
        self.num_keypoints = num_keypoints
        self.freq = freq
        self.mincutoff = mincutoff
        self.beta = beta
        self.min_conf = min_conf
        self.track_prev_kpts: dict[int, np.ndarray] = {}
        self.filters: dict[int, list[tuple[OneEuroFilter1D, OneEuroFilter1D]]] = {}

    def select_best_candidate(self, track_id: int, candidates: list[np.ndarray], target_box: list[float]) -> np.ndarray | None:
        if not candidates:
            return None
        x1, y1, x2, y2 = target_box
        box_w, box_h = max(1.0, x2 - x1), max(1.0, y2 - y1)
        box_area = box_w * box_h
        box_cx, box_cy = (x1 + x2) / 2.0, (y1 + y2) / 2.0
        prev_kpts = self.track_prev_kpts.get(track_id, None)

        best_cand = None
        best_score = -1e9
        fallback_cand = candidates[0]
        fallback_score = -1e9

        for cand in candidates:
            mean_conf = float(np.mean(cand[:, 2]))
            if mean_conf > fallback_score:
                fallback_score = mean_conf
                fallback_cand = cand
            valid_mask = cand[:, 2] >= 0.12
            if not np.any(valid_mask):
                continue
            cand_cx = float(np.mean(cand[valid_mask, 0]))
            cand_cy = float(np.mean(cand[valid_mask, 1]))
            margin_x = box_w * 0.20
            margin_y = box_h * 0.20
            if not (x1 - margin_x <= cand_cx <= x2 + margin_x and y1 - margin_y <= cand_cy <= y2 + margin_y):
                continue
            dist_center = np.hypot(cand_cx - box_cx, cand_cy - box_cy)
            center_score = 1.0 - (dist_center / (np.hypot(box_w, box_h) + 1e-5))
            oks_score = 1.0
            if prev_kpts is not None:
                oks_score = compute_oks(cand, prev_kpts, box_area)
                if oks_score < 0.15:
                    continue
            total_score = 0.5 * mean_conf + 0.3 * center_score + 0.2 * oks_score
            if total_score > best_score:
                best_score = total_score
                best_cand = cand
        return best_cand if best_cand is not None else fallback_cand

    def update(self, track_id: int, kpts: np.ndarray, box: list[float]) -> np.ndarray:
        x1, y1, x2, y2 = box
        box_w, box_h = max(1.0, x2 - x1), max(1.0, y2 - y1)
        clamped_kpts = kpts.copy()
        margin_x = box_w * 0.10
        margin_y = box_h * 0.10

        for k in range(self.num_keypoints):
            kx, ky, kc = clamped_kpts[k]
            if not (x1 - margin_x <= kx <= x2 + margin_x and y1 - margin_y <= ky <= y2 + margin_y):
                clamped_kpts[k, 2] = 0.0
                kc = 0.0
            if kc >= self.min_conf:
                clamped_kpts[k, 0] = np.clip(kx, x1 - margin_x, x2 + margin_x)
                clamped_kpts[k, 1] = np.clip(ky, y1 - margin_y, y2 + margin_y)

        if track_id not in self.filters:
            self.filters[track_id] = [
                (OneEuroFilter1D(self.freq, self.mincutoff, self.beta),
                 OneEuroFilter1D(self.freq, self.mincutoff, self.beta))
                for _ in range(self.num_keypoints)
            ]
            self.track_prev_kpts[track_id] = clamped_kpts.copy()

        filters = self.filters[track_id]
        prev = self.track_prev_kpts[track_id]
        smoothed = clamped_kpts.copy()

        for k in range(self.num_keypoints):
            kx, ky, kc = clamped_kpts[k]
            pkx, pky, pkc = prev[k]

            if kc >= self.min_conf:
                box_dim = max(box_w, box_h)
                dist_prev = np.hypot(kx - pkx, ky - pky) if pkc >= self.min_conf else 0.0
                if pkc >= self.min_conf and dist_prev > box_dim * 0.25:
                    fx = filters[k][0].filter(pkx)
                    fy = filters[k][1].filter(pky)
                    smoothed[k, 0] = fx
                    smoothed[k, 1] = fy
                    smoothed[k, 2] = pkc * 0.85
                else:
                    fx = filters[k][0].filter(kx)
                    fy = filters[k][1].filter(ky)
                    smoothed[k, 0] = fx
                    smoothed[k, 1] = fy
                    smoothed[k, 2] = kc
            else:
                if pkc >= self.min_conf:
                    fx = filters[k][0].filter(pkx)
                    fy = filters[k][1].filter(pky)
                    smoothed[k, 0] = fx
                    smoothed[k, 1] = fy
                    smoothed[k, 2] = pkc * 0.85
                else:
                    smoothed[k] = clamped_kpts[k]

        self.track_prev_kpts[track_id] = smoothed.copy()
        return smoothed


def draw_cow_overlay(img: np.ndarray, track_id: int, box: list[float], kpts: np.ndarray, conf: float, min_vis_conf: float = 0.10) -> None:
    x1, y1, x2, y2 = map(int, box)
    color_box = (255, 140, 0)
    cv2.rectangle(img, (x1, y1), (x2, y2), color_box, 2)

    label = f"Cow #{track_id} ({conf:.2f})"
    t_size, _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
    cv2.rectangle(img, (x1, y1 - t_size[1] - 6), (x1 + t_size[0] + 4, y1), color_box, -1)
    cv2.putText(img, label, (x1 + 2, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)

    for idx, (p1_idx, p2_idx) in enumerate(SKELETON_16):
        if p1_idx < len(kpts) and p2_idx < len(kpts):
            x1_k, y1_k, c1 = kpts[p1_idx]
            x2_k, y2_k, c2 = kpts[p2_idx]
            if c1 >= min_vis_conf and c2 >= min_vis_conf:
                pt1 = (int(x1_k), int(y1_k))
                pt2 = (int(x2_k), int(y2_k))
                b_color = BONE_COLORS[idx] if idx < len(BONE_COLORS) else (0, 255, 255)
                cv2.line(img, pt1, pt2, b_color, 2, cv2.LINE_AA)

    for k_idx, (kx, ky, kconf) in enumerate(kpts):
        if kconf >= min_vis_conf:
            radius = 4 if k_idx in (0, 5, 8, 12, 15) else 3
            dot_color = (0, 255, 0) if k_idx in (5, 8, 12, 15) else (0, 0, 255)
            cv2.circle(img, (int(kx), int(ky)), radius, dot_color, -1, cv2.LINE_AA)
            cv2.circle(img, (int(kx), int(ky)), radius + 1, (255, 255, 255), 1, cv2.LINE_AA)


def compute_iou(box1: list[float] | np.ndarray, box2: list[float] | np.ndarray) -> float:
    x1 = max(box1[0], box2[0])
    y1 = max(box1[1], box2[1])
    x2 = min(box1[2], box2[2])
    y2 = min(box1[3], box2[3])
    inter = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    area1 = max(0.0, box1[2] - box1[0]) * max(0.0, box1[3] - box1[1])
    area2 = max(0.0, box2[2] - box2[0]) * max(0.0, box2[3] - box2[1])
    union = area1 + area2 - inter
    return float(inter / union) if union > 0 else 0.0


def suppress_duplicate_boxes(boxes: np.ndarray, confs: np.ndarray, track_ids: np.ndarray, iou_thresh: float = 0.45):
    if len(boxes) <= 1:
        return boxes, confs, track_ids
    order = np.argsort(-confs)
    keep = []
    while len(order) > 0:
        i = order[0]
        keep.append(i)
        if len(order) == 1:
            break
        rest = order[1:]
        ious = np.array([compute_iou(boxes[i], boxes[j]) for j in rest])
        order = rest[ious <= iou_thresh]
    keep = np.array(keep, dtype=int)
    return boxes[keep], confs[keep], track_ids[keep]


def get_local_ip() -> str:
    """Get primary LAN IPv4 address of host machine."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(0.5)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def print_ascii_qr(url: str):
    """Print ASCII QR Code or formatted link box in terminal."""
    try:
        import qrcode
        qr = qrcode.QRCode(border=1)
        qr.add_data(url)
        qr.make(fit=True)
        print("\n" + "=" * 60)
        print(" 📱 QUÉT MÃ QR DƯỚI ĐÂY BẰNG ĐIỆN THOẠI ĐỂ MỞ TOOL REALTIME:")
        print("=" * 60)
        qr.print_ascii(invert=True)
        print("=" * 60 + "\n")
    except ImportError:
        print("\n" + "=" * 60)
        print(f" 📱 MỞ LINK SAU TRÊN TRÌNH DUYỆT ĐIỆN THOẠI (CÙNG WI-FI):")
        print(f" 🔗 {url}")
        print("=" * 60 + "\n")


def start_cloudflare_tunnel(port: int):
    """Start cloudflared tunnel in a background thread to generate a secure HTTPS URL for mobile cameras."""
    root_dir = Path(__file__).resolve().parent.parent
    cf_exe = root_dir / "cloudflared.exe"
    if cf_exe.exists():
        cloudflared_bin = str(cf_exe)
    else:
        cloudflared_bin = shutil.which("cloudflared")

    if not cloudflared_bin:
        print("[Tunnel] ⚠️ Không tìm thấy cloudflared.exe. Bỏ qua tạo đường truyền HTTPS Tunnel.")
        return

    cmd = [cloudflared_bin, "tunnel", "--url", f"http://127.0.0.1:{port}"]

    def monitor():
        try:
            proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
            printed = False
            for line in iter(proc.stdout.readline, ''):
                match = re.search(r'https://[a-zA-Z0-9-]+\.trycloudflare\.com', line)
                if match and not printed:
                    tunnel_url = match.group(0)
                    printed = True
                    print("\n" + "🔒" * 32)
                    print(" 🌐 LINK HTTPS DÀNH CHO ĐIỆN THOẠI (BẢO MẬT - MỞ ĐƯỢC CAMERA 100%):")
                    print(f" 🔗 {tunnel_url}")
                    print("🔒" * 32 + "\n")
                    print_ascii_qr(tunnel_url)
        except Exception as e:
            print(f"[Tunnel] ⚠️ Lỗi khi chạy Cloudflare Tunnel: {e}")

    t = threading.Thread(target=monitor, daemon=True)
    t.start()


# Initialize FastAPI app
app = FastAPI(title="Realtime Mobile Cow Detection & Pose Tool")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RealtimeAIEngine:
    def __init__(self):
        self.detector = None
        self.pose_model = None
        self.mode = "topdown"  # 'topdown' or 'direct_pose'
        self.box_filter = BoxEMAFilter(alpha=0.40)
        self.pose_filter = CowOKSOneEuroPoseFilter(
            num_keypoints=16, freq=25.0, mincutoff=0.3, beta=0.05, min_conf=0.12
        )
        self.device = "cpu"

    def load_models(self, detector_path: str, pose_path: str, device: str = "cpu", mode: str = "topdown"):
        self.device = device
        self.mode = mode

        print(f"[AI Engine] Loading models on device: {device} | Mode: {mode}...")
        try:
            from ultralytics import YOLO
        except Exception as e:
            print(f"[AI Engine] ⚠️ Error loading Ultralytics PyTorch: {e}")
            raise e

        try:
            if mode == "topdown":
                print(f"[AI Engine] Loading Detector: {detector_path}")
                self.detector = YOLO(detector_path)
                print(f"[AI Engine] Loading Pose Estimator: {pose_path}")
                self.pose_model = YOLO(pose_path)
            else:
                print(f"[AI Engine] Loading Direct Pose Model: {pose_path}")
                self.pose_model = YOLO(pose_path)
            print("[AI Engine] ✅ Models loaded successfully!")
        except Exception as e:
            if device != "cpu":
                print(f"[AI Engine] ⚠️ Error loading on GPU device '{device}': {e}")
                print(f"[AI Engine] 🔄 Automatically falling back to CPU device...")
                self.device = "cpu"
                if mode == "topdown":
                    self.detector = YOLO(detector_path)
                    self.pose_model = YOLO(pose_path)
                else:
                    self.pose_model = YOLO(pose_path)
                print("[AI Engine] ✅ Models loaded successfully on CPU!")
            else:
                raise e

    def process_frame(
        self,
        frame: np.ndarray,
        enable_detect: bool = True,
        enable_pose: bool = True,
        conf_det: float = 0.15,
        conf_kpt: float = 0.12,
        imgsz_det: int = 640,
        imgsz_crop: int = 384,
    ) -> tuple[np.ndarray, dict]:
        """Process frame and overlay bounding boxes + keypoints."""
        h, w = frame.shape[:2]
        cows_detected = 0
        t_start = time.time()

        if self.mode == "direct_pose" and self.pose_model is not None:
            results = self.pose_model.predict(
                frame, imgsz=imgsz_det, conf=conf_det, device=self.device, verbose=False
            )[0]
            if results.boxes is not None and len(results.boxes) > 0:
                cows_detected = len(results.boxes)
                boxes = results.boxes.xyxy.cpu().numpy()
                confs = results.boxes.conf.cpu().numpy()
                keypoints_data = (
                    results.keypoints.data.cpu().numpy()
                    if results.keypoints is not None
                    else None
                )

                for idx, (box, c_conf) in enumerate(zip(boxes, confs)):
                    t_id = idx + 1
                    smoothed_box = self.box_filter.update(t_id, box)

                    kpts = (
                        keypoints_data[idx]
                        if keypoints_data is not None and idx < len(keypoints_data)
                        else np.zeros((16, 3), dtype=np.float32)
                    )
                    smoothed_kpts = (
                        self.pose_filter.update(t_id, kpts, smoothed_box)
                        if enable_pose
                        else np.zeros((16, 3), dtype=np.float32)
                    )

                    if enable_detect or enable_pose:
                        draw_cow_overlay(
                            frame,
                            t_id,
                            smoothed_box,
                            smoothed_kpts if enable_pose else np.zeros((16, 3), dtype=np.float32),
                            float(c_conf),
                            min_vis_conf=conf_kpt,
                        )

        elif self.mode == "topdown" and self.detector is not None and self.pose_model is not None:
            cow_classes = [
                k for k, v in self.detector.names.items() if v.lower() == "cow"
            ]
            det_kwargs = {
                "persist": True,
                "tracker": "botsort.yaml",
                "conf": conf_det,
                "iou": 0.45,
                "device": self.device,
                "verbose": False,
            }
            if cow_classes:
                det_kwargs["classes"] = cow_classes

            det_results = self.detector.track(frame, imgsz=imgsz_det, **det_kwargs)[0]

            if (
                det_results.boxes is not None
                and len(det_results.boxes) > 0
                and det_results.boxes.id is not None
            ):
                raw_boxes = det_results.boxes.xyxy.cpu().numpy()
                raw_confs = det_results.boxes.conf.cpu().numpy()
                raw_track_ids = det_results.boxes.id.int().cpu().numpy()

                boxes, confs, track_ids = suppress_duplicate_boxes(
                    raw_boxes, raw_confs, raw_track_ids, iou_thresh=0.35
                )
                cows_detected = len(boxes)

                crop_batch = []
                crop_meta = []

                for box, t_id, c_conf in zip(boxes, track_ids, confs):
                    smoothed_box = self.box_filter.update(t_id, box)
                    rx1, ry1, rx2, ry2 = map(int, box)
                    box_w = max(1, rx2 - rx1)
                    box_h = max(1, ry2 - ry1)
                    bcx, bcy = (rx1 + rx2) / 2.0, (ry1 + ry2) / 2.0

                    side = int(max(box_w, box_h) * 1.30)
                    cx1 = max(0, int(bcx - side / 2.0))
                    cy1 = max(0, int(bcy - side / 2.0))
                    cx2 = min(w, int(bcx + side / 2.0))
                    cy2 = min(h, int(bcy + side / 2.0))

                    sub_crop = frame[cy1:cy2, cx1:cx2]
                    sub_h, sub_w = sub_crop.shape[:2]
                    if sub_h == 0 or sub_w == 0:
                        continue

                    square_side = max(sub_h, sub_w)
                    pad_crop = np.zeros((square_side, square_side, 3), dtype=np.uint8)
                    pad_x = (square_side - sub_w) // 2
                    pad_y = (square_side - sub_h) // 2
                    pad_crop[pad_y : pad_y + sub_h, pad_x : pad_x + sub_w] = sub_crop

                    crop_batch.append(pad_crop)
                    crop_meta.append((t_id, smoothed_box, c_conf, cx1, cy1, pad_x, pad_y))

                if enable_pose and crop_batch:
                    pose_results = self.pose_model.predict(
                        crop_batch, imgsz=imgsz_crop, conf=conf_kpt, device=self.device, verbose=False
                    )

                    for meta, p_res in zip(crop_meta, pose_results):
                        t_id, orig_box, c_conf, cx1, cy1, pad_x, pad_y = meta
                        best_kpts = None
                        if p_res.keypoints is not None and len(p_res.keypoints) > 0:
                            candidates_crop = p_res.keypoints.data.cpu().numpy()
                            candidates_global = []
                            for cand in candidates_crop:
                                cand_g = cand.copy()
                                cand_g[:, 0] = (cand[:, 0] - pad_x) + cx1
                                cand_g[:, 1] = (cand[:, 1] - pad_y) + cy1
                                candidates_global.append(cand_g)

                            best_kpts = self.pose_filter.select_best_candidate(
                                t_id, candidates_global, orig_box
                            )

                        if best_kpts is None:
                            best_kpts = np.zeros((16, 3), dtype=np.float32)

                        smoothed_kpts = self.pose_filter.update(t_id, best_kpts, orig_box)
                        draw_cow_overlay(
                            frame, t_id, orig_box, smoothed_kpts, c_conf, min_vis_conf=conf_kpt
                        )
                else:
                    for meta in crop_meta:
                        t_id, orig_box, c_conf, _, _, _, _ = meta
                        draw_cow_overlay(
                            frame,
                            t_id,
                            orig_box,
                            np.zeros((16, 3), dtype=np.float32),
                            c_conf,
                            min_vis_conf=conf_kpt,
                        )

        infer_time = (time.time() - t_start) * 1000.0
        stats = {
            "cows": cows_detected,
            "infer_ms": round(infer_time, 1),
            "fps": round(1000.0 / (infer_time + 1e-6), 1),
        }
        return frame, stats


ai_engine = RealtimeAIEngine()


MOBILE_HTML_TEMPLATE = """<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>AI Cow Monitoring — Realtime Live Mobile</title>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&display=swap" rel="stylesheet">
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; font-family: 'Outfit', sans-serif; }
        body { background: #0b0f19; color: #f3f4f6; height: 100vh; overflow: hidden; display: flex; flex-direction: column; }
        
        header {
            display: flex; justify-content: space-between; align-items: center;
            padding: 12px 16px; background: rgba(15, 23, 42, 0.85);
            backdrop-filter: blur(10px); border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            z-index: 10;
        }
        .logo { font-size: 1.1rem; font-weight: 700; background: linear-gradient(135deg, #38bdf8, #818cf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .status-badge { display: flex; align-items: center; gap: 6px; font-size: 0.8rem; background: rgba(16, 185, 129, 0.15); color: #34d399; padding: 4px 10px; border-radius: 20px; border: 1px solid rgba(52, 211, 153, 0.3); }
        .status-dot { width: 8px; height: 8px; background: #34d399; border-radius: 50%; animation: pulse 1.5s infinite; }
        @keyframes pulse { 0% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(1.2); } 100% { opacity: 1; transform: scale(1); } }

        .video-wrapper {
            position: relative; flex: 1; display: flex; justify-content: center; align-items: center; background: #000; overflow: hidden;
        }
        video { display: none; }
        canvas { width: 100%; height: 100%; object-fit: contain; }
        
        .stats-panel {
            position: absolute; top: 12px; left: 12px;
            background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(8px);
            padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.1);
            font-size: 0.78rem; display: flex; flex-direction: column; gap: 4px; z-index: 5;
        }
        .stat-item { display: flex; gap: 8px; justify-content: space-between; }
        .stat-val { font-weight: 700; color: #38bdf8; }

        footer {
            background: rgba(15, 23, 42, 0.95); backdrop-filter: blur(12px);
            padding: 16px; border-top: 1px solid rgba(255, 255, 255, 0.1);
            display: flex; flex-direction: column; gap: 12px; z-index: 10;
        }
        .control-row { display: flex; justify-content: space-around; align-items: center; gap: 10px; }
        
        .btn {
            flex: 1; padding: 12px 14px; border: none; border-radius: 12px; font-weight: 600; font-size: 0.9rem;
            cursor: pointer; transition: all 0.2s ease; display: flex; justify-content: center; align-items: center; gap: 6px;
            color: #fff; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15);
        }
        .btn-active { background: linear-gradient(135deg, #0284c7, #2563eb); border-color: #38bdf8; box-shadow: 0 4px 14px rgba(2, 132, 199, 0.4); }
        .btn-toggle-on { background: linear-gradient(135deg, #059669, #10b981); border-color: #34d399; }
        
        .select-box {
            background: #1e293b; color: #fff; border: 1px solid rgba(255, 255, 255, 0.2); padding: 10px; border-radius: 10px; font-size: 0.85rem; outline: none; width: 100%;
        }

        .overlay-loader {
            position: absolute; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(11, 15, 25, 0.92); display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 14px; z-index: 20; padding: 24px; text-align: center;
        }
        .spinner { width: 44px; height: 44px; border: 4px solid rgba(56, 189, 248, 0.2); border-top-color: #38bdf8; border-radius: 50%; animation: spin 1s infinite linear; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        
        .alert-box {
            background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.3); color: #fbbf24;
            padding: 12px 14px; border-radius: 12px; font-size: 0.82rem; line-height: 1.4; text-align: left; max-width: 360px;
        }
    </style>
</head>
<body>

    <header>
        <div class="logo"> 🐮 CowAI Live Mobile</div>
        <div class="status-badge" id="connBadge">
            <div class="status-dot" id="connDot"></div>
            <span id="connText">Connecting...</span>
        </div>
    </header>

    <div class="video-wrapper">
        <video id="webcam" playsinline autoplay muted></video>
        <canvas id="outputCanvas"></canvas>
        <canvas id="hiddenCanvas" style="display:none;"></canvas>

        <div class="stats-panel">
            <div class="stat-item"><span>Cows:</span> <span class="stat-val" id="statCows">0</span></div>
            <div class="stat-item"><span>AI FPS:</span> <span class="stat-val" id="statFps">0</span></div>
            <div class="stat-item"><span>Ping:</span> <span class="stat-val" id="statPing">0 ms</span></div>
        </div>

        <div class="overlay-loader" id="loader">
            <div class="spinner"></div>
            <div style="color: #94a3b8; font-size: 0.9rem;" id="loaderText">Đang khởi động Camera...</div>
            
            <div id="httpNotice" class="alert-box" style="display:none;">
                <strong>⚠️ Chú ý về Camera trên Di Động:</strong><br>
                Trình duyệt (Safari iOS / Chrome Android) chỉ cho phép bật Camera qua <strong>HTTPS</strong> hoặc <strong>localhost</strong>.<br>
                👉 <strong>Giải pháp:</strong> Quét <strong>mã QR link HTTPS</strong> (do Cloudflare Tunnel tự tạo ở cửa sổ CMD) HOẶC chọn file Video từ điện thoại dưới đây!
            </div>

            <div style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;">
                <button class="btn btn-active" onclick="startCamera()" style="flex: none; width: 150px;">📷 Bật Camera</button>
                <button class="btn" onclick="document.getElementById('fileInput').click()" style="flex: none; width: 180px; background: rgba(56, 189, 248, 0.15); border-color: #38bdf8;">📁 Chọn Video từ máy</button>
            </div>
            <input type="file" id="fileInput" accept="video/*,image/*" style="display:none;" onchange="handleFileUpload(event)">
        </div>
    </div>

    <footer>
        <div class="control-row">
            <button class="btn btn-toggle-on" id="btnDetect" onclick="toggleDetect()">🔍 Detect: ON</button>
            <button class="btn btn-toggle-on" id="btnPose" onclick="togglePose()">🦴 Pose: ON</button>
        </div>
        <div class="control-row">
            <button class="btn" onclick="switchCamera()">🔄 Đổi Cam</button>
            <button class="btn" onclick="document.getElementById('fileInput').click()">📁 Chọn File Video</button>
            <select class="select-box" id="resSelect" onchange="changeResolution()">
                <option value="480" selected>480p (Mượt / Fast 60FPS)</option>
                <option value="720">720p (HD Sharp)</option>
                <option value="360">360p (Siêu nhẹ / Low Latency)</option>
            </select>
        </div>
    </footer>

    <script>
        const video = document.getElementById('webcam');
        const outputCanvas = document.getElementById('outputCanvas');
        const hiddenCanvas = document.getElementById('hiddenCanvas');
        const outCtx = outputCanvas.getContext('2d');
        const hidCtx = hiddenCanvas.getContext('2d');

        let currentFacingMode = "environment";
        let isDetectOn = true;
        let isPoseOn = true;
        let targetWidth = 640;
        let targetHeight = 480;

        let ws = null;
        let isProcessingFrame = false;
        let lastPingTime = 0;

        function updateStatus(connected, msg) {
            const badge = document.getElementById('connBadge');
            const dot = document.getElementById('connDot');
            const text = document.getElementById('connText');
            if (connected) {
                dot.style.background = '#34d399';
                badge.style.background = 'rgba(16, 185, 129, 0.15)';
                badge.style.color = '#34d399';
                text.innerText = msg || 'Live WebSocket';
            } else {
                dot.style.background = '#ef4444';
                badge.style.background = 'rgba(239, 68, 68, 0.15)';
                badge.style.color = '#f87171';
                text.innerText = msg || 'Disconnected';
            }
        }

        async function startCamera() {
            document.getElementById('loaderText').innerText = "Đang xin quyền truy cập Camera...";
            
            if (!window.isSecureContext && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') {
                document.getElementById('httpNotice').style.display = 'block';
            }

            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                console.warn("navigator.mediaDevices.getUserMedia is unavailable");
                document.getElementById('loaderText').innerHTML = "❌ Trình duyệt không cấp quyền Camera trên IP HTTP thường.<br>Vui lòng dùng <strong>Link HTTPS (Cloudflare Tunnel)</strong> hoặc <strong>Chọn Video từ máy</strong>!";
                document.getElementById('httpNotice').style.display = 'block';
                return;
            }

            try {
                if (video.srcObject) {
                    video.srcObject.getTracks().forEach(track => track.stop());
                    video.srcObject = null;
                }

                const constraints = {
                    video: {
                        facingMode: currentFacingMode,
                        width: { ideal: targetWidth },
                        height: { ideal: targetHeight }
                    },
                    audio: false
                };

                const stream = await navigator.mediaDevices.getUserMedia(constraints);
                video.srcObject = stream;

                video.onloadedmetadata = () => {
                    video.play();
                    outputCanvas.width = video.videoWidth;
                    outputCanvas.height = video.videoHeight;
                    hiddenCanvas.width = video.videoWidth;
                    hiddenCanvas.height = video.videoHeight;
                    document.getElementById('loader').style.display = 'none';
                    initWebSocket();
                };
            } catch (err) {
                console.error("Camera Error:", err);
                document.getElementById('loaderText').innerHTML = "❌ Không thể mở Camera: " + err.message;
                document.getElementById('httpNotice').style.display = 'block';
            }
        }

        function handleFileUpload(event) {
            const file = event.target.files[0];
            if (!file) return;

            document.getElementById('loaderText').innerText = "Đang tải video...";
            const fileUrl = URL.createObjectURL(file);
            
            if (video.srcObject) {
                video.srcObject.getTracks().forEach(track => track.stop());
                video.srcObject = null;
            }

            video.src = fileUrl;
            video.loop = true;
            video.onloadedmetadata = () => {
                video.play();
                outputCanvas.width = video.videoWidth;
                outputCanvas.height = video.videoHeight;
                hiddenCanvas.width = video.videoWidth;
                hiddenCanvas.height = video.videoHeight;
                document.getElementById('loader').style.display = 'none';
                if (!ws || ws.readyState !== WebSocket.OPEN) {
                    initWebSocket();
                }
            };
        }

        function switchCamera() {
            currentFacingMode = (currentFacingMode === "environment") ? "user" : "environment";
            document.getElementById('loader').style.display = 'flex';
            startCamera();
        }

        function changeResolution() {
            const val = parseInt(document.getElementById('resSelect').value);
            if (val === 720) { targetWidth = 1280; targetHeight = 720; }
            else if (val === 480) { targetWidth = 640; targetHeight = 480; }
            else { targetWidth = 480; targetHeight = 360; }
            document.getElementById('loader').style.display = 'flex';
            startCamera();
        }

        function toggleDetect() {
            isDetectOn = !isDetectOn;
            const btn = document.getElementById('btnDetect');
            btn.innerText = `🔍 Detect: ${isDetectOn ? 'ON' : 'OFF'}`;
            btn.className = isDetectOn ? 'btn btn-toggle-on' : 'btn';
        }

        function togglePose() {
            isPoseOn = !isPoseOn;
            const btn = document.getElementById('btnPose');
            btn.innerText = `🦴 Pose: ${isPoseOn ? 'ON' : 'OFF'}`;
            btn.className = isPoseOn ? 'btn btn-toggle-on' : 'btn';
        }

        function initWebSocket() {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const wsUrl = `${protocol}//${window.location.host}/ws/live`;
            
            ws = new WebSocket(wsUrl);
            ws.binaryType = 'arraybuffer';

            ws.onopen = () => {
                updateStatus(true, "WebSocket Active");
                sendNextFrame();
            };

            ws.onmessage = (event) => {
                const ping = Date.now() - lastPingTime;
                document.getElementById('statPing').innerText = `${ping} ms`;

                if (typeof event.data === "string") {
                    const stats = JSON.parse(event.data);
                    document.getElementById('statCows').innerText = stats.cows || 0;
                    document.getElementById('statFps').innerText = stats.fps || 0;
                } else {
                    const blob = new Blob([event.data], { type: 'image/jpeg' });
                    const url = URL.createObjectURL(blob);
                    const img = new Image();
                    img.onload = () => {
                        outCtx.drawImage(img, 0, 0, outputCanvas.width, outputCanvas.height);
                        URL.revokeObjectURL(url);
                        isProcessingFrame = false;
                        requestAnimationFrame(sendNextFrame);
                    };
                    img.src = url;
                }
            };

            ws.onclose = () => {
                updateStatus(false, "Reconnecting...");
                setTimeout(initWebSocket, 2000);
            };

            ws.onerror = (err) => {
                console.error("WS Error:", err);
                ws.close();
            };
        }

        function sendNextFrame() {
            if (!ws || ws.readyState !== WebSocket.OPEN || isProcessingFrame) return;

            if (video.videoWidth === 0 || video.videoHeight === 0) {
                requestAnimationFrame(sendNextFrame);
                return;
            }

            isProcessingFrame = true;
            lastPingTime = Date.now();

            hidCtx.drawImage(video, 0, 0, hiddenCanvas.width, hiddenCanvas.height);
            hiddenCanvas.toBlob((blob) => {
                if (blob && ws.readyState === WebSocket.OPEN) {
                    const meta = JSON.stringify({
                        detect: isDetectOn,
                        pose: isPoseOn
                    });
                    ws.send(meta);
                    ws.send(blob);
                } else {
                    isProcessingFrame = false;
                }
            }, 'image/jpeg', 0.60);
        }

        window.addEventListener('load', startCamera);
    </script>
</body>
</html>
"""


@app.get("/", response_class=HTMLResponse)
@app.get("/live", response_class=HTMLResponse)
async def get_live_page():
    """Serve mobile web camera app page."""
    return HTMLResponse(content=MOBILE_HTML_TEMPLATE)


@app.websocket("/ws/live")
async def websocket_live_endpoint(websocket: WebSocket):
    """WebSocket endpoint for receiving camera frames and sending processed AI results."""
    await websocket.accept()
    print(f"[WebSocket] 📱 Client connected: {websocket.client}")

    enable_detect = True
    enable_pose = True

    try:
        while True:
            data = await websocket.receive()

            if "text" in data:
                try:
                    meta = json.loads(data["text"])
                    enable_detect = meta.get("detect", True)
                    enable_pose = meta.get("pose", True)
                except Exception:
                    pass
                continue

            if "bytes" in data:
                img_bytes = data["bytes"]
                nparr = np.frombuffer(img_bytes, np.uint8)
                frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

                if frame is None:
                    continue

                processed_frame, stats = ai_engine.process_frame(
                    frame,
                    enable_detect=enable_detect,
                    enable_pose=enable_pose,
                )

                await websocket.send_text(json.dumps(stats))

                _, jpg_buffer = cv2.imencode(".jpg", processed_frame, [cv2.IMWRITE_JPEG_QUALITY, 70])
                await websocket.send_bytes(jpg_buffer.tobytes())

    except WebSocketDisconnect:
        print(f"[WebSocket] 📱 Client disconnected: {websocket.client}")
    except Exception as e:
        print(f"[WebSocket] Error: {e}")


def main():
    parser = argparse.ArgumentParser(description="Realtime Mobile Cow Monitoring Tool")
    parser.add_argument(
        "--detector",
        default="runs/detect/runs/detect/cow-detection-v6-yolo26n/weights/best.pt",
        help="YOLO Detector weights",
    )
    parser.add_argument(
        "--pose",
        default="runs/pose/train-stage3-v8.1-yolo26l-pose-rtx5060ti16gb-max/weights/best.pt",
        help="YOLO Pose model weights",
    )
    parser.add_argument("--mode", default="topdown", choices=["topdown", "direct_pose"], help="Pipeline mode")
    parser.add_argument("--host", default="0.0.0.0", help="Host IP to bind server")
    parser.add_argument("--port", type=int, default=8088, help="Server port")
    parser.add_argument("--device", default="cpu", help="Device 'cpu' or '0' for CUDA GPU")
    parser.add_argument("--tunnel", action="store_true", default=True, help="Auto start Cloudflare HTTPS tunnel")
    parser.add_argument("--no-tunnel", action="store_false", dest="tunnel", help="Disable Cloudflare HTTPS tunnel")
    args = parser.parse_args()

    local_ip = get_local_ip()
    server_url = f"http://{local_ip}:{args.port}"

    print("\n" + "🚀" * 30)
    print(f" 🐮 KÍCH HOẠT SERVER TOOL REALTIME MONITORING TRÊN DI ĐỘNG")
    print(f" 📍 LOCAL HOST: http://127.0.0.1:{args.port}")
    print(f" 📶 MOBILE LAN LINK: {server_url}")
    print("🚀" * 30 + "\n")

    print_ascii_qr(server_url)

    if args.tunnel:
        start_cloudflare_tunnel(args.port)

    ai_engine.load_models(
        detector_path=args.detector,
        pose_path=args.pose,
        device=args.device,
        mode=args.mode,
    )

    uvicorn.run(app, host=args.host, port=args.port, log_level="info")


if __name__ == "__main__":
    main()
