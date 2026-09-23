"""Benchmark and Visual Side-by-Side Comparison: Pose v8.7.2 vs Pose v8.8 Master.

Renders side-by-side split screen video showing:
- Left: Model v8.7.2 Baseline
- Right: Model v8.8 Master (High-Res + Barn Occlusion + 3D Invariance)
"""

from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]

# 16-keypoint skeleton connectivity with distinct neon hues
SKELETON_EDGES = [
    (0, 1, (0, 240, 255)),    # Head to Neck (Cyan)
    (1, 2, (0, 255, 180)),    # Neck to Spine (Mint)
    (2, 9, (0, 255, 100)),    # Spine to Coccyx (Lime)
    # Right front leg (Withers/Spine -> Leg Root)
    (2, 3, (255, 120, 0)), (3, 4, (255, 170, 0)), (4, 5, (255, 230, 0)),
    # Left front leg (Withers/Spine -> Leg Root)
    (2, 6, (0, 160, 255)), (6, 7, (0, 200, 255)), (7, 8, (0, 240, 255)),
    # Right hind leg
    (9, 10, (230, 0, 255)), (10, 11, (255, 80, 255)), (11, 12, (255, 160, 255)),
    # Left hind leg
    (9, 13, (120, 0, 255)), (13, 14, (170, 50, 255)), (14, 15, (220, 100, 255)),
]


def draw_styled_skeleton(image: np.ndarray, keypoints_list: list[np.ndarray], title: str, fps: float, model_tag: str) -> np.ndarray:
    vis = image.copy()
    h, w = vis.shape[:2]

    # Semi-transparent top bar
    bar = vis[:50, :].copy()
    overlay = np.zeros_like(bar)
    cv2.rectangle(overlay, (0, 0), (w, 50), (20, 20, 20), -1)
    vis[:50, :] = cv2.addWeighted(bar, 0.25, overlay, 0.75, 0)

    # Title & FPS
    cv2.putText(vis, title, (15, 34), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (255, 255, 255), 2, cv2.LINE_AA)
    cv2.putText(vis, f"{fps:.1f} FPS", (w - 110, 34), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 200), 2, cv2.LINE_AA)

    # Tag badge
    cv2.putText(vis, model_tag, (15, h - 15), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 1, cv2.LINE_AA)

    for kpts in keypoints_list:
        # Draw limbs
        for (i1, i2, color) in SKELETON_EDGES:
            p1, p2 = kpts[i1], kpts[i2]
            if p1[2] > 0.25 and p2[2] > 0.25:
                cv2.line(vis, (int(p1[0]), int(p1[1])), (int(p2[0]), int(p2[1])), color, 3, cv2.LINE_AA)

        # Draw keypoint dots
        for idx, (kx, ky, conf) in enumerate(kpts):
            if conf > 0.25:
                # Highlight hooves (5, 8, 12, 15) in bright yellow-gold
                if idx in (5, 8, 12, 15):
                    dot_color = (0, 235, 255)
                    r = 6
                else:
                    dot_color = (0, 255, 0) if conf > 0.55 else (0, 165, 255)
                    r = 4
                cv2.circle(vis, (int(kx), int(ky)), r, dot_color, -1, cv2.LINE_AA)
                cv2.circle(vis, (int(kx), int(ky)), r + 1, (0, 0, 0), 1, cv2.LINE_AA)

    return vis


def run_benchmark(
    video_path: str,
    model_left_path: str,
    model_right_path: str,
    out_path: str = "runs/benchmark_v8_8_vs_v8_7.mp4",
    max_frames: int = 450,
) -> None:
    print(f"🎬 Loading Models:\n  Left:  {model_left_path}\n  Right: {model_right_path}")
    m_left = YOLO(model_left_path)
    m_right = YOLO(model_right_path)

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise SystemExit(f"Could not open video: {video_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    target_h = 720
    target_w = int(w * (target_h / h))
    combined_w = target_w * 2

    out_file = Path(out_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(out_file), fourcc, fps, (combined_w, target_h))

    frame_idx = 0
    t0 = time.perf_counter()

    print(f"🎥 Rendering comparative split-screen video to {out_file}...")
    while cap.isOpened() and frame_idx < max_frames:
        ret, frame = cap.read()
        if not ret:
            break

        frame_idx += 1
        frame_resized = cv2.resize(frame, (target_w, target_h))

        # Infer Left Model
        t_l0 = time.perf_counter()
        res_l = m_left.predict(frame_resized, conf=0.25, verbose=False)[0]
        fps_l = 1.0 / max(1e-5, time.perf_counter() - t_l0)

        # Infer Right Model
        t_r0 = time.perf_counter()
        res_r = m_right.predict(frame_resized, conf=0.25, verbose=False)[0]
        fps_r = 1.0 / max(1e-5, time.perf_counter() - t_r0)

        # Extract Left Keypoints
        kpts_l = []
        if res_l.keypoints is not None and res_l.keypoints.data is not None:
            for k in res_l.keypoints.data.cpu().numpy():
                kpts_l.append(k)

        # Extract Right Keypoints
        kpts_r = []
        if res_r.keypoints is not None and res_r.keypoints.data is not None:
            for k in res_r.keypoints.data.cpu().numpy():
                kpts_r.append(k)

        vis_l = draw_styled_skeleton(frame_resized, kpts_l, "v8.7.2 Baseline", fps_l, Path(model_left_path).name)
        vis_r = draw_styled_skeleton(frame_resized, kpts_r, "v8.8 Master (Ultra)", fps_r, Path(model_right_path).name)

        # Side by side canvas
        canvas = np.hstack([vis_l, vis_r])
        # Center dividing line
        cv2.line(canvas, (target_w, 0), (target_w, target_h), (0, 255, 255), 2, cv2.LINE_AA)

        writer.write(canvas)
        if frame_idx % 50 == 0:
            print(f"  Rendered {frame_idx}/{max_frames} frames ({frame_idx*100//max_frames}%)")

    cap.release()
    writer.release()
    total_time = time.perf_counter() - t0
    print(f"✅ Benchmark Video Complete ({frame_idx} frames in {total_time:.1f}s) -> {out_file}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Benchmark v8.8 Master vs v8.7.2 Baseline")
    parser.add_argument("--video", default="runs/detect_demo_test/cow_ai_all_in_one_overlay_1787287404.mp4")
    parser.add_argument("--left", default="runs/pose/train-stage3-v8.7-yolo26x-pose-master/weights/best.pt")
    parser.add_argument("--right", default="runs/pose/train-stage3-v8.8-yolo26x-pose-master-highres/weights/best.pt")
    parser.add_argument("--out", default="runs/benchmark_v8_8_vs_v8_7.mp4")
    parser.add_argument("--frames", type=int, default=300)
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    run_benchmark(args.video, args.left, args.right, args.out, args.frames)
