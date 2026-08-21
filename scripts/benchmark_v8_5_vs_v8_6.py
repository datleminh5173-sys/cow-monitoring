"""
Benchmark and Side-by-Side Comparison: Pose v8.5 vs Pose v8.6.

Renders side-by-side split screen video showing:
- Left: Model v8.5
- Right: Model v8.6 (Master Hard-Cases)
"""

import sys
from pathlib import Path
import time
import cv2
import numpy as np
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]
if str(WORKSPACE) not in sys.path:
    sys.path.insert(0, str(WORKSPACE))

from src.live_stream.visualizer import Visualizer

SKELETON_EDGES = [
    (0, 1, (255, 200, 0)),
    (1, 2, (0, 255, 255)),
    (2, 9, (0, 200, 255)),
    (1, 3, (255, 100, 0)), (3, 4, (255, 150, 0)), (4, 5, (255, 220, 0)),
    (1, 6, (0, 255, 100)), (6, 7, (0, 220, 150)), (7, 8, (0, 255, 220)),
    (9, 10, (200, 0, 255)), (10, 11, (220, 50, 255)), (11, 12, (255, 100, 255)),
    (9, 13, (0, 100, 255)), (13, 14, (0, 150, 255)), (14, 15, (50, 200, 255)),
]


def draw_pose(img: np.ndarray, kpts_list: list[np.ndarray], title: str) -> np.ndarray:
    vis = img.copy()
    h, w = vis.shape[:2]

    # Draw top banner
    cv2.rectangle(vis, (0, 0), (w, 40), (20, 20, 20), -1)
    cv2.putText(vis, title, (20, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 255), 2, cv2.LINE_AA)

    for kpts in kpts_list:
        for (idx1, idx2, color) in SKELETON_EDGES:
            p1, p2 = kpts[idx1], kpts[idx2]
            if p1[2] > 0.25 and p2[2] > 0.25:
                cv2.line(vis, (int(p1[0]), int(p1[1])), (int(p2[0]), int(p2[1])), color, 3, cv2.LINE_AA)

        for i, (kx, ky, conf) in enumerate(kpts):
            if conf > 0.25:
                dot_c = (0, 255, 0) if conf > 0.55 else (0, 165, 255)
                cv2.circle(vis, (int(kx), int(ky)), 5, dot_c, -1, cv2.LINE_AA)
                cv2.circle(vis, (int(kx), int(ky)), 6, (0, 0, 0), 1, cv2.LINE_AA)

    return vis


def run_comparison(
    video_path: str = "data/sources/videos/all/cbvd5_add__700__63b1cd3d8e18.mp4",
    output_path: str = "runs/detect_demo_test/comparison_v8_5_vs_v8_6.mp4",
    max_frames: int = 200
):
    print("=" * 70)
    print("🎬 BENCHMARK: Cow Pose v8.5 vs Pose v8.6 Side-by-Side")
    print("=" * 70)

    det_path = "runs/detect/runs/detect/detect-v6-1-yolo26m-max/weights/best.pt"
    v8_5_path = "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt"
    v8_6_path = "runs/pose/runs/pose/train-stage3-v8.6-yolo26l-pose-master/weights/best.pt"

    if not Path(v8_6_path).exists():
        print(f"⚠️ Model v8.6 not yet trained. Using v8.5 for right panel preview...")
        v8_6_path = v8_5_path

    det_model = YOLO(det_path)
    model_v8_5 = YOLO(v8_5_path)
    model_v8_6 = YOLO(v8_6_path)

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"❌ Cannot open video: {video_path}")
        return

    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(output_path, fourcc, fps, (w * 2, h))

    frame_idx = 0
    print(f"Processing {min(max_frames, total_frames)} frames...")

    while frame_idx < max_frames:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1

        # Detector
        det_res = det_model.predict(frame, conf=0.25, imgsz=640, classes=[0], verbose=False, device="0")[0]
        boxes = det_res.boxes.xyxy.cpu().numpy() if det_res.boxes is not None else []

        kpts_v8_5 = []
        kpts_v8_6 = []

        for box in boxes:
            x1, y1, x2, y2 = [int(v) for v in box]
            x1_c, y1_c = max(0, x1), max(0, y1)
            x2_c, y2_c = min(w, x2), min(h, y2)
            if x2_c <= x1_c or y2_c <= y1_c:
                continue

            crop = frame[y1_c:y2_c, x1_c:x2_c]
            if crop.size == 0:
                continue

            # Infer v8.5
            res5 = model_v8_5.predict(crop, conf=0.15, imgsz=640, verbose=False, device="0")[0]
            if res5.keypoints is not None and len(res5.keypoints) > 0:
                kp5 = res5.keypoints.data[0].cpu().numpy().copy()
                kp5[:, 0] += x1_c
                kp5[:, 1] += y1_c
                kpts_v8_5.append(kp5)

            # Infer v8.6
            res6 = model_v8_6.predict(crop, conf=0.15, imgsz=640, verbose=False, device="0")[0]
            if res6.keypoints is not None and len(res6.keypoints) > 0:
                kp6 = res6.keypoints.data[0].cpu().numpy().copy()
                kp6[:, 0] += x1_c
                kp6[:, 1] += y1_c
                kpts_v8_6.append(kp6)

        left_view = draw_pose(frame, kpts_v8_5, "COW POSE v8.5 (Baseline)")
        right_view = draw_pose(frame, kpts_v8_6, "COW POSE v8.6 (Hard-Cases Master)")

        combined = np.hstack([left_view, right_view])
        out.write(combined)

    cap.release()
    out.release()
    print(f"\n🎉 Comparison video exported to: {output_path}")


if __name__ == "__main__":
    run_comparison()

