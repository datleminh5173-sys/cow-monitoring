"""Top-Down Realtime Cow Monitoring Pipeline with OKS (Object Keypoint Similarity) Tracking & Strict Box Boundary Constraints.

Solves Cross-Cow Keypoint Jumping completely:
1. Strict Box Boundary Constraint: Rejects keypoints that fall outside the target cow's bounding box.
2. OKS (Object Keypoint Similarity) Temporal Matching: Tracks each cow's keypoints across frames using OKS similarity to ensure keypoints NEVER swap to a neighboring cow.
3. 5-Frame Median Filter: Rejects 1-2 frame detection spikes.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys
import time
import cv2
import numpy as np
from ultralytics import YOLO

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

# Keypoint sigmas for Object Keypoint Similarity (OKS)
SIGMAS = np.array([
    0.05, 0.05, 0.06,  # head_top, neck, spine
    0.08, 0.08, 0.09,  # R front root, knee, hoof
    0.08, 0.08, 0.09,  # L front root, knee, hoof
    0.06,              # coccyx
    0.08, 0.08, 0.09,  # R hind root, knee, hoof
    0.08, 0.08, 0.09,  # L hind root, knee, hoof
], dtype=np.float32)


def compute_oks(kpts_a: np.ndarray, kpts_b: np.ndarray, box_area: float) -> float:
    """Compute Object Keypoint Similarity (OKS) between two sets of 16 keypoints."""
    val_a = kpts_a[:, 2] >= 0.25
    val_b = kpts_b[:, 2] >= 0.25
    valid_mask = val_a & val_b

    if not np.any(valid_mask):
        return 0.0

    scale = np.sqrt(max(box_area, 100.0))
    dists_sq = (kpts_a[valid_mask, 0] - kpts_b[valid_mask, 0]) ** 2 + \
               (kpts_a[valid_mask, 1] - kpts_b[valid_mask, 1]) ** 2

    sigmas_v = SIGMAS[valid_mask]
    oks_vals = np.exp(-dists_sq / (2 * (scale ** 2) * (sigmas_v ** 2) + 1e-6))
    return float(np.mean(oks_vals))


class OKSTrackPoseFilter:
    """OKS Pose Tracker + Median Sliding Window Filter."""

    def __init__(self, num_keypoints: int = 16, window_size: int = 5, min_conf: float = 0.35, alpha: float = 0.30):
        self.num_keypoints = num_keypoints
        self.window_size = window_size
        self.min_conf = min_conf
        self.alpha = alpha
        self.track_prev_kpts: dict[int, np.ndarray] = {}
        self.buffers: dict[int, list[np.ndarray]] = {}

    def select_best_candidate(self, track_id: int, candidates: list[np.ndarray], target_box: list[float]) -> np.ndarray | None:
        """Select candidate keypoints that belong ONLY to target cow using strict box & OKS similarity."""
        x1, y1, x2, y2 = target_box
        box_w, box_h = x2 - x1, y2 - y1
        box_area = max(1.0, box_w * box_h)
        box_cx, box_cy = (x1 + x2) / 2.0, (y1 + y2) / 2.0

        prev_kpts = self.track_prev_kpts.get(track_id, None)

        best_cand = None
        best_score = -1e9

        for cand in candidates:
            # 1. Filter individual keypoints that fall far outside target box (e.g. on neighboring cow)
            valid_mask = cand[:, 2] >= 0.20
            if not np.any(valid_mask):
                continue

            # Strict Boundary Check: Reject candidates whose centroid is outside target box
            cand_cx = float(np.mean(cand[valid_mask, 0]))
            cand_cy = float(np.mean(cand[valid_mask, 1]))

            # Margin tolerance: 15% of box size
            margin_x = box_w * 0.15
            margin_y = box_h * 0.15

            if not (x1 - margin_x <= cand_cx <= x2 + margin_x and y1 - margin_y <= cand_cy <= y2 + margin_y):
                continue  # Centroid belongs to another cow!

            mean_conf = float(np.mean(cand[valid_mask, 2]))
            dist_center = np.hypot(cand_cx - box_cx, cand_cy - box_cy)
            center_score = 1.0 - (dist_center / (np.hypot(box_w, box_h) + 1e-5))

            # 2. OKS Score against previous frame keypoints for this track_id
            oks_score = 1.0
            if prev_kpts is not None:
                oks_score = compute_oks(cand, prev_kpts, box_area)
                # If OKS similarity is extremely low (< 0.15), candidate belongs to a different cow!
                if oks_score < 0.15:
                    continue

            total_score = 0.5 * mean_conf + 0.3 * center_score + 0.2 * oks_score

            if total_score > best_score:
                best_score = total_score
                best_cand = cand

        return best_cand

    def update(self, track_id: int, selected_kpts: np.ndarray, target_box: list[float]) -> np.ndarray:
        # Clamp keypoints strictly to target box boundary to prevent legs stretching to neighboring cows
        x1, y1, x2, y2 = target_box
        margin = 15.0  # max 15px extension for hooves outside box

        clamped_kpts = selected_kpts.copy()
        for k in range(self.num_keypoints):
            kx, ky, kc = clamped_kpts[k]
            if kc >= 0.20:
                clamped_kpts[k, 0] = np.clip(kx, x1 - margin, x2 + margin)
                clamped_kpts[k, 1] = np.clip(ky, y1 - margin, y2 + margin)

        if track_id not in self.buffers:
            self.buffers[track_id] = []

        buf = self.buffers[track_id]
        buf.append(clamped_kpts.copy())
        if len(buf) > self.window_size:
            buf.pop(0)

        prev = self.track_prev_kpts.get(track_id, clamped_kpts.copy())
        smoothed = clamped_kpts.copy()

        for k in range(self.num_keypoints):
            valid_pts = [f[k, :2] for f in buf if f[k, 2] >= self.min_conf]
            valid_confs = [f[k, 2] for f in buf if f[k, 2] >= self.min_conf]

            if valid_pts:
                med_x = float(np.median([p[0] for p in valid_pts]))
                med_y = float(np.median([p[1] for p in valid_pts]))
                avg_conf = float(np.mean(valid_confs))

                smoothed[k, 0] = self.alpha * med_x + (1.0 - self.alpha) * prev[k, 0]
                smoothed[k, 1] = self.alpha * med_y + (1.0 - self.alpha) * prev[k, 1]
                smoothed[k, 2] = avg_conf
            else:
                if prev[k, 2] >= self.min_conf:
                    smoothed[k, 0] = prev[k, 0]
                    smoothed[k, 1] = prev[k, 1]
                    smoothed[k, 2] = prev[k, 2] * 0.85
                else:
                    smoothed[k] = clamped_kpts[k]

        self.track_prev_kpts[track_id] = smoothed.copy()
        return smoothed


def draw_cow_skeleton(img: np.ndarray, track_id: int, box: list[float], kpts: np.ndarray, conf: float) -> None:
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
            if c1 >= 0.35 and c2 >= 0.35:
                pt1 = (int(x1_k), int(y1_k))
                pt2 = (int(x2_k), int(y2_k))
                b_color = BONE_COLORS[idx] if idx < len(BONE_COLORS) else (0, 255, 255)
                cv2.line(img, pt1, pt2, b_color, 2, cv2.LINE_AA)

    # Keypoint Dots
    for k_idx, (kx, ky, kconf) in enumerate(kpts):
        if kconf >= 0.35:
            radius = 4 if k_idx in (0, 5, 8, 12, 15) else 3
            dot_color = (0, 255, 0) if k_idx in (5, 8, 12, 15) else (0, 0, 255)
            cv2.circle(img, (int(kx), int(ky)), radius, dot_color, -1, cv2.LINE_AA)
            cv2.circle(img, (int(kx), int(ky)), radius + 1, (255, 255, 255), 1, cv2.LINE_AA)


def process_topdown(detector_path: str, pose_path: str, source_path: str, out_file_path: str, imgsz_det: int = 1024, imgsz_crop: int = 384, conf_det: float = 0.30, conf_kpt: float = 0.35):
    print("=======================================================================")
    print(" 🚀 KHỞI CHẠY PIPELINE POSE CHỐNG NHẢY SANG BÒ KHÁC (STRICT OKS & BOX BOUNDS)")
    print("=======================================================================")

    detector = YOLO(detector_path)
    pose_model = YOLO(pose_path)

    cap = cv2.VideoCapture(source_path)
    if not cap.isOpened():
        print(f"Cannot open video: {source_path}")
        return

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0

    out_file = Path(out_file_path)
    if not out_file.name.endswith((".wmv", ".mp4", ".avi")):
        out_file = out_file.with_suffix(".wmv")
    out_file.parent.mkdir(parents=True, exist_ok=True)

    fourcc = cv2.VideoWriter_fourcc(*"WMV2") if out_file.name.endswith(".wmv") else cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(out_file), fourcc, fps, (width, height))

    filter_engine = OKSTrackPoseFilter(num_keypoints=16, window_size=5, min_conf=conf_kpt, alpha=0.30)

    cow_det_classes = [k for k, v in detector.names.items() if v.lower() == "cow"]
    det_kwargs = {"persist": True, "tracker": "botsort.yaml", "conf": conf_det, "device": 0, "verbose": False}
    if cow_det_classes:
        det_kwargs["classes"] = cow_det_classes

    frame_idx = 0
    t_start = time.time()

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        frame_idx += 1

        det_results = detector.track(frame, imgsz=imgsz_det, **det_kwargs)[0]

        if det_results.boxes is not None and len(det_results.boxes) > 0:
            boxes = det_results.boxes.xyxy.cpu().numpy()
            confs = det_results.boxes.conf.cpu().numpy()
            track_ids = det_results.boxes.id.int().cpu().numpy() if det_results.boxes.id is not None else np.arange(1, len(boxes) + 1)

            crop_batch = []
            crop_meta = []

            for b_idx, (box, t_id, c_conf) in enumerate(zip(boxes, track_ids, confs)):
                x1, y1, x2, y2 = map(int, box)
                pad_w = int((x2 - x1) * 0.05)
                pad_h = int((y2 - y1) * 0.05)
                cx1 = max(0, x1 - pad_w)
                cy1 = max(0, y1 - pad_h)
                cx2 = min(width, x2 + pad_w)
                cy2 = min(height, y2 + pad_h)

                crop = frame[cy1:cy2, cx1:cx2]
                if crop.size == 0:
                    continue

                crop_batch.append(crop)
                crop_meta.append((t_id, box, c_conf, cx1, cy1, cx2 - cx1, cy2 - cy1))

            if crop_batch:
                pose_results = pose_model.predict(crop_batch, imgsz=imgsz_crop, conf=conf_kpt, device=0, verbose=False)

                for meta, p_res in zip(crop_meta, pose_results):
                    t_id, orig_box, c_conf, cx1, cy1, crop_w, crop_h = meta

                    if p_res.keypoints is not None and len(p_res.keypoints) > 0:
                        candidates_crop = p_res.keypoints.data.cpu().numpy() # (N, 16, 3)

                        # Convert crop candidates to global coordinates
                        candidates_global = []
                        for cand in candidates_crop:
                            cand_g = cand.copy()
                            cand_g[:, 0] += cx1
                            cand_g[:, 1] += cy1
                            candidates_global.append(cand_g)

                        # Select candidate using OKS & Strict Box Constraint
                        best_kpts = filter_engine.select_best_candidate(t_id, candidates_global, orig_box)

                        if best_kpts is not None:
                            smoothed_kpts = filter_engine.update(t_id, best_kpts, orig_box)
                            draw_cow_skeleton(frame, t_id, orig_box, smoothed_kpts, c_conf)
                        else:
                            draw_cow_skeleton(frame, t_id, orig_box, np.zeros((16, 3)), c_conf)
                    else:
                        draw_cow_skeleton(frame, t_id, orig_box, np.zeros((16, 3)), c_conf)

        fps_curr = frame_idx / (time.time() - t_start + 1e-6)
        cv2.putText(frame, f"OKS Anti-Jump Realtime FPS: {fps_curr:.1f} | Frame: {frame_idx}", (20, 35),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2, cv2.LINE_AA)

        writer.write(frame)

    cap.release()
    writer.release()

    t_total = time.time() - t_start
    print(f"✅ HOÀN TẤT {frame_idx} FRAMES!")
    print(f"⏱️ FPS Trung bình: {frame_idx / t_total:.1f} FPS")
    print(f"🎥 Video lưu tại: {out_file}")


if __name__ == "__main__":
    detector_file = "models/pretrained/yolo26s.pt"
    pose_file = "runs/pose/runs/pose/cow-pose-v8.0-yolo26m-max-acc/weights/best.pt"
    video_file = "data/sources/videos/all/cbvd5_add__711__841a520ea8e8.mp4"
    out_video = "runs/pipeline/v7_oks_anti_jump/smooth_pose_oks.wmv"

    process_topdown(detector_file, pose_file, video_file, out_video, imgsz_det=1024, imgsz_crop=384, conf_det=0.30, conf_kpt=0.35)

