"""Production Realtime Cow Monitoring Pipeline (Pure Top-Down Detection + OKS Anti-Jump Pose + One Euro Filter).

100% Non-Segmentation:
1. Pure Detection & BoT-SORT Tracking (yolo26s.pt) with EMA Box Smoothing.
2. High-Precision Crop Pose Inference (imgsz_crop=512) for 100% joint recovery.
3. Strict Spatial Boundary Constraint + OKS Temporal Matching: Prevents keypoints from jumping across adjacent cows.
4. Adaptive One Euro Filter: Provides silky smooth motion tracking per Track-ID without jitter.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import time
import cv2
import numpy as np
from ultralytics import YOLO


EXPECTED_KEYPOINTS = 16
SUPPORTED_VIDEO_SUFFIXES = {".mp4", ".avi", ".mkv", ".mov"}

# 16 Cow Keypoint Connections
SKELETON_16 = [
    # Trunk & Head
    (0, 1),   # head_top -> neck
    (1, 2),   # neck -> spine
    (2, 9),   # spine -> coccyx
    # Right Front Leg
    (1, 3),   # neck -> right_front_leg_root
    (3, 4),   # right_front_leg_root -> right_front_knee
    (4, 5),   # right_front_knee -> right_front_hoof
    # Left Front Leg
    (1, 6),   # neck -> left_front_leg_root
    (6, 7),   # left_front_leg_root -> left_front_knee
    (7, 8),   # left_front_knee -> left_front_hoof
    # Right Hind Leg
    (9, 10),  # coccyx -> right_hind_leg_root
    (10, 11), # right_hind_leg_root -> right_hind_knee
    (11, 12), # right_hind_knee -> right_hind_hoof
    # Left Hind Leg
    (9, 13),  # coccyx -> left_hind_leg_root
    (13, 14), # left_hind_root -> left_hind_knee
    (14, 15), # left_hind_knee -> left_hind_hoof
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
    0.05, 0.05, 0.06,  # head_top, neck, spine
    0.08, 0.08, 0.09,  # R front root, knee, hoof
    0.08, 0.08, 0.09,  # L front root, knee, hoof
    0.06,              # coccyx
    0.08, 0.08, 0.09,  # R hind root, knee, hoof
    0.08, 0.08, 0.09,  # L hind root, knee, hoof
], dtype=np.float32)


def compute_oks(kpts_a: np.ndarray, kpts_b: np.ndarray, box_area: float) -> float:
    """Compute Object Keypoint Similarity (OKS) between two sets of 16 keypoints."""
    if kpts_a.ndim != 2 or kpts_b.ndim != 2 or kpts_a.shape[1] < 3 or kpts_b.shape[1] < 3:
        return 0.0

    count = min(len(kpts_a), len(kpts_b), len(SIGMAS_16))
    if count == 0:
        return 0.0

    kpts_a = kpts_a[:count]
    kpts_b = kpts_b[:count]
    val_a = kpts_a[:, 2] >= 0.20
    val_b = kpts_b[:, 2] >= 0.20
    valid_mask = val_a & val_b

    if not np.any(valid_mask):
        return 0.0

    scale = np.sqrt(max(box_area, 100.0))
    dists_sq = (kpts_a[valid_mask, 0] - kpts_b[valid_mask, 0]) ** 2 + \
               (kpts_a[valid_mask, 1] - kpts_b[valid_mask, 1]) ** 2

    sigmas_v = SIGMAS_16[:count][valid_mask]
    oks_vals = np.exp(-dists_sq / (2 * (scale ** 2) * (sigmas_v ** 2) + 1e-6))
    return float(np.mean(oks_vals))


class BoxEMAFilter:
    """Per Track-ID Exponential Moving Average Box Smoother."""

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
            for curr, p in zip(box, prev, strict=True)
        ]
        self.history[track_id] = smoothed
        return smoothed


class OneEuroFilter1D:
    """Adaptive 1D One Euro Low-Pass Filter."""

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
    """OKS Anti-Jump Matching + One Euro Low-Pass Pose Smoother per Track-ID."""

    def __init__(self, num_keypoints: int = 16, freq: float = 25.0, mincutoff: float = 0.05, beta: float = 0.08, min_conf: float = 0.15):
        self.num_keypoints = num_keypoints
        self.freq = freq
        self.mincutoff = mincutoff
        self.beta = beta
        self.min_conf = min_conf
        self.track_prev_kpts: dict[int, np.ndarray] = {}
        self.filters: dict[int, list[tuple[OneEuroFilter1D, OneEuroFilter1D]]] = {}

    def _sanitize_keypoints(self, kpts: np.ndarray) -> np.ndarray:
        """Return a finite (num_keypoints, 3) float32 array."""
        result = np.zeros((self.num_keypoints, 3), dtype=np.float32)
        arr = np.asarray(kpts, dtype=np.float32)
        if arr.ndim != 2 or arr.shape[1] < 3:
            return result

        count = min(self.num_keypoints, len(arr))
        result[:count] = arr[:count, :3]
        result[~np.isfinite(result)] = 0.0
        return result

    def select_best_candidate(self, track_id: int, candidates: list[np.ndarray], target_box: list[float]) -> np.ndarray | None:
        """Select crop candidate that strictly belongs to target cow using spatial bounds & OKS."""
        if not candidates:
            return None

        x1, y1, x2, y2 = target_box
        box_w, box_h = max(1.0, x2 - x1), max(1.0, y2 - y1)
        box_area = box_w * box_h
        box_cx, box_cy = (x1 + x2) / 2.0, (y1 + y2) / 2.0

        prev_kpts = self.track_prev_kpts.get(track_id, None)

        best_cand = None
        best_score = -1e9
        for cand in candidates:
            cand = self._sanitize_keypoints(cand)

            valid_mask = cand[:, 2] >= self.min_conf
            if not np.any(valid_mask):
                continue  

            mean_conf = float(np.mean(cand[valid_mask, 2]))

            # Spatial Boundary Check: Centroid must be within box + 45% margin
            cand_cx = float(np.mean(cand[valid_mask, 0]))
            cand_cy = float(np.mean(cand[valid_mask, 1]))
            margin_x = box_w * 0.45
            margin_y = box_h * 0.45

            if not (x1 - margin_x <= cand_cx <= x2 + margin_x and y1 - margin_y <= cand_cy <= y2 + margin_y):
                continue  # Candidate belongs to neighboring cow

            dist_center = np.hypot(cand_cx - box_cx, cand_cy - box_cy)
            center_score = 1.0 - (dist_center / (np.hypot(box_w, box_h) + 1e-5))

            oks_score = 1.0
            if prev_kpts is not None:
                oks_score = compute_oks(cand, prev_kpts, box_area)
                if oks_score < 0.15:
                    continue  # Cross-cow keypoint jump detected!

            total_score = 0.5 * mean_conf + 0.3 * center_score + 0.2 * oks_score

            if total_score > best_score:
                best_score = total_score
                best_cand = cand

        # Do not use a confidence-only fallback here. If all candidates fail the
        # spatial/temporal checks, the caller should hold the previous pose.
        return best_cand


    def update(self, track_id: int, kpts: np.ndarray, box: list[float]) -> np.ndarray:
        """Clamp keypoints to box boundary and smooth using One Euro Filter."""
        x1, y1, x2, y2 = box
        box_w, box_h = max(1.0, x2 - x1), max(1.0, y2 - y1)
        margin = 25.0  # reasonable margin for hooves outside box

        clamped_kpts = self._sanitize_keypoints(kpts)
        margin_x = box_w * 0.35
        margin_y = box_h * 0.35

        for k in range(self.num_keypoints):
            kx, ky, kc = clamped_kpts[k]
            # Point-in-Box Check: Reject keypoints belonging to neighboring cows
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
                # Anti-jump check: reject sudden large jumps across cows
                box_dim = max(box_w, box_h)
                dist_prev = np.hypot(kx - pkx, ky - pky) if pkc >= self.min_conf else 0.0

                if pkc >= self.min_conf and dist_prev > box_dim * 0.25:
                    # Jump detected! Hold last good position smoothly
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

    # Skeleton Lines
    for idx, (p1_idx, p2_idx) in enumerate(SKELETON_16):
        if p1_idx < len(kpts) and p2_idx < len(kpts):
            x1_k, y1_k, c1 = kpts[p1_idx]
            x2_k, y2_k, c2 = kpts[p2_idx]
            if c1 >= min_vis_conf and c2 >= min_vis_conf:
                pt1 = (int(x1_k), int(y1_k))
                pt2 = (int(x2_k), int(y2_k))
                b_color = BONE_COLORS[idx] if idx < len(BONE_COLORS) else (0, 255, 255)
                cv2.line(img, pt1, pt2, b_color, 2, cv2.LINE_AA)

    # Keypoint Dots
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

    """Suppress duplicate overlapping bounding boxes for the exact same cow (1 cow = 1 box)."""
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


def run_realtime_pipeline(
    detector_path: str,
    pose_path: str,
    source_path: str,
    out_file_path: str,
    imgsz_det: int = 800,
    imgsz_crop: int = 384,
    conf_det: float = 0.25,
    conf_kpt: float = 0.15,
    max_frames: int = 0,
    show_window: bool = False,
    device: str | int = "0",
    tracker: str = "botsort.yaml",
) -> dict[str, object]:
    print("=======================================================================")
    print(" 🚀 REALTIME PIPELINE: NON-SEGMENTATION ANTI-JUMP POSE & TRACKING")
    print("=======================================================================")

    detector_file = Path(detector_path)
    pose_file = Path(pose_path)
    source_file = Path(source_path)
    if not detector_file.is_file():
        raise FileNotFoundError(f"Detector model not found: {detector_file}")
    if not pose_file.is_file():
        raise FileNotFoundError(f"Pose model not found: {pose_file}")
    if not source_file.is_file():
        raise FileNotFoundError(f"Video source not found: {source_file}")

    detector = YOLO(str(detector_file))
    pose_model = YOLO(str(pose_file))

    cap = cv2.VideoCapture(str(source_file))
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {source_file}")

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    if not np.isfinite(fps) or fps <= 0:
        fps = 25.0

    out_file = Path(out_file_path)
    if out_file.suffix.lower() not in SUPPORTED_VIDEO_SUFFIXES:
        out_file = out_file.with_suffix(".mp4")
    out_file.parent.mkdir(parents=True, exist_ok=True)

    codec = "XVID" if out_file.suffix.lower() == ".avi" else "mp4v"
    fourcc = cv2.VideoWriter_fourcc(*codec)
    writer = cv2.VideoWriter(str(out_file), fourcc, fps, (width, height))
    if not writer.isOpened():
        cap.release()
        raise RuntimeError(f"Cannot create output video: {out_file}")

    box_filter = BoxEMAFilter(alpha=0.40)
    pose_filter = CowOKSOneEuroPoseFilter(num_keypoints=16, freq=fps, mincutoff=0.3, beta=0.05, min_conf=conf_kpt)

    names = detector.names
    if isinstance(names, dict):
        cow_det_classes = [k for k, value in names.items() if str(value).lower() == "cow"]
    else:
        cow_det_classes = [k for k, value in enumerate(names) if str(value).lower() == "cow"]
    det_kwargs = {"persist": True, "tracker": tracker, "conf": conf_det, "iou": 0.45, "device": device, "verbose": False}
    if cow_det_classes:
        det_kwargs["classes"] = cow_det_classes

    frame_idx = 0
    detected_tracks = 0
    pose_updates = 0
    t_start = time.time()

    try:
        while cap.isOpened():
            if max_frames > 0 and frame_idx >= max_frames:
                break

            ret, frame = cap.read()
            if not ret:
                break

            frame_idx += 1

            # 1. Detector + Tracking on full image
            det_results = detector.track(frame, imgsz=imgsz_det, **det_kwargs)[0]

            if det_results.boxes is not None and len(det_results.boxes) > 0 and det_results.boxes.id is not None:
                raw_boxes = det_results.boxes.xyxy.cpu().numpy()
                raw_confs = det_results.boxes.conf.cpu().numpy()
                raw_track_ids = det_results.boxes.id.int().cpu().numpy()

                boxes, confs, track_ids = suppress_duplicate_boxes(
                    raw_boxes, raw_confs, raw_track_ids, iou_thresh=0.35
                )
                detected_tracks += len(track_ids)

                crop_batch = []
                crop_meta = []

                for box, t_id, c_conf in zip(boxes, track_ids, confs):
                    smoothed_box = box_filter.update(t_id, box)
                    # Crop from the same smoothed box used for pose matching/drawing.
                    rx1, ry1, rx2, ry2 = map(int, smoothed_box)
                    box_w = max(1, rx2 - rx1)
                    box_h = max(1, ry2 - ry1)
                    bcx, bcy = (rx1 + rx2) / 2.0, (ry1 + ry2) / 2.0

                    side = int(max(box_w, box_h) * 1.30)
                    cx1 = max(0, int(bcx - side / 2.0))
                    cy1 = max(0, int(bcy - side / 2.0))
                    cx2 = min(width, int(bcx + side / 2.0))
                    cy2 = min(height, int(bcy + side / 2.0))

                    sub_crop = frame[cy1:cy2, cx1:cx2]
                    sub_h, sub_w = sub_crop.shape[:2]
                    if sub_h == 0 or sub_w == 0:
                        continue

                    square_side = max(sub_h, sub_w)
                    square_crop = np.zeros((square_side, square_side, 3), dtype=np.uint8)
                    pad_x = (square_side - sub_w) // 2
                    pad_y = (square_side - sub_h) // 2
                    square_crop[pad_y:pad_y + sub_h, pad_x:pad_x + sub_w] = sub_crop

                    crop_batch.append(square_crop)
                    crop_meta.append((t_id, smoothed_box, c_conf, cx1, cy1, pad_x, pad_y))

                if crop_batch:
                    pose_results = pose_model.predict(
                        crop_batch, imgsz=imgsz_crop, conf=conf_kpt, device=device, verbose=False
                    )

                    for meta, p_res in zip(crop_meta, pose_results):
                        t_id, orig_box, c_conf, cx1, cy1, pad_x, pad_y = meta

                        best_kpts = None
                        if p_res.keypoints is not None and len(p_res.keypoints) > 0:
                            candidates_crop = p_res.keypoints.data.cpu().numpy()
                            candidates_global = []
                            for cand in candidates_crop:
                                cand_g = cand.copy()
                                # Convert from 1:1 square crop pixels to global image coordinates
                                cand_g[:, 0] = (cand[:, 0] - pad_x) + cx1
                                cand_g[:, 1] = (cand[:, 1] - pad_y) + cy1
                                candidates_global.append(cand_g)

                            best_kpts = pose_filter.select_best_candidate(t_id, candidates_global, orig_box)

                        if best_kpts is None:
                            best_kpts = np.zeros((EXPECTED_KEYPOINTS, 3), dtype=np.float32)

                        smoothed_kpts = pose_filter.update(t_id, best_kpts, orig_box)
                        pose_updates += 1
                        draw_cow_overlay(frame, t_id, orig_box, smoothed_kpts, c_conf, min_vis_conf=conf_kpt)

            fps_curr = frame_idx / (time.time() - t_start + 1e-6)
            cv2.putText(frame, f"Realtime FPS: {fps_curr:.1f} | Frame: {frame_idx} (Non-Seg Anti-Jump)", (20, 35),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2, cv2.LINE_AA)

            writer.write(frame)
            if show_window:
                cv2.imshow("Cow Monitoring Realtime", frame)
                if cv2.waitKey(1) & 0xFF == ord('q'):
                    break
    finally:
        cap.release()
        writer.release()
        if show_window:
            cv2.destroyAllWindows()

    t_total = time.time() - t_start
    print(f"✅ HOÀN TẤT PIPELINE REALTIME: {frame_idx} FRAMES!")
    print(f"⏱️ FPS Trung bình: {frame_idx / t_total:.1f} FPS")
    print(f"🎥 Video lưu tại: {out_file}")

    return {
        "source": str(source_file),
        "output": str(out_file),
        "frames": frame_idx,
        "fps": frame_idx / max(t_total, 1e-6),
        "detected_tracks": detected_tracks,
        "pose_updates": pose_updates,
    }


def main():
    parser = argparse.ArgumentParser(description="Realtime Cow Monitoring Pipeline (Non-Seg)")
    parser.add_argument("--detector", default="models/pretrained/yolo26s.pt")
    parser.add_argument("--pose", default="runs/pose/runs/pose/cow-pose-v8.0-yolo26m-max-acc/weights/best.pt")
    parser.add_argument("--source", default="data/sources/videos/all/cbvd5_add__711__841a520ea8e8.mp4")
    parser.add_argument("--out", default="runs/pipeline/realtime_anti_jump/smooth_pose.mp4")
    parser.add_argument("--imgsz-det", type=int, default=1024)
    parser.add_argument("--imgsz-crop", type=int, default=384)
    parser.add_argument("--conf-det", type=float, default=0.15)
    parser.add_argument("--conf-kpt", type=float, default=0.12)
    parser.add_argument("--max-frames", type=int, default=0)
    parser.add_argument("--device", default="0", help="Inference device, e.g. 0, 1, cpu")
    parser.add_argument("--tracker", default="botsort.yaml")
    parser.add_argument("--show", action="store_true")
    args = parser.parse_args()

    run_realtime_pipeline(
        detector_path=args.detector,
        pose_path=args.pose,
        source_path=args.source,
        out_file_path=args.out,
        imgsz_det=args.imgsz_det,
        imgsz_crop=args.imgsz_crop,
        conf_det=args.conf_det,
        conf_kpt=args.conf_kpt,
        max_frames=args.max_frames,
        show_window=args.show,
        device=args.device,
        tracker=args.tracker,
    )




if __name__ == "__main__":
    main()

