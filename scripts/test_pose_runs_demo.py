r"""Test script for running pose models in D:\cow-monitoring\runs\pose\runs\pose on a short video clip."""

from pathlib import Path
import time
import sys
import cv2
import numpy as np
from ultralytics import YOLO

# Keypoint skeleton connections for 16 keypoints
SKELETON_16 = [
    (0, 1), (1, 2), (2, 9),
    (1, 3), (3, 4), (4, 5),
    (1, 6), (6, 7), (7, 8),
    (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15)
]

def run_test_on_video(model_path: Path, video_path: Path, output_dir: Path, imgsz: int = 1024, conf_kpt: float = 0.35):
    print(f"\n=======================================================")
    print(f"🎬 Testing Model: {model_path.parent.parent.name}")
    print(f"📦 Model Weights: {model_path}")
    print(f"📹 Source Video:  {video_path}")
    print(f"=======================================================")

    if not model_path.exists():
        print(f"❌ Error: Model path does not exist: {model_path}")
        return

    if not video_path.exists():
        print(f"❌ Error: Video path does not exist: {video_path}")
        return

    output_dir.mkdir(parents=True, exist_ok=True)
    out_video_path = output_dir / f"{model_path.parent.parent.name}_{video_path.stem}.mp4"

    model = YOLO(str(model_path))
    cap = cv2.VideoCapture(str(video_path))
    
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(out_video_path), fourcc, fps, (width, height))

    frame_idx = 0
    kpt_confs_all = []
    t_start = time.time()

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        frame_idx += 1
        results = model.predict(frame, imgsz=imgsz, conf=conf_kpt, device=0, verbose=False)[0]
        
        annotated_frame = frame.copy()

        if results.boxes is not None and len(results.boxes) > 0:
            boxes = results.boxes.xyxy.cpu().numpy()
            box_confs = results.boxes.conf.cpu().numpy()

            for box, b_conf in zip(boxes, box_confs):
                bx1, by1, bx2, by2 = map(int, box)
                cv2.rectangle(annotated_frame, (bx1, by1), (bx2, by2), (0, 255, 0), 2)
                cv2.putText(annotated_frame, f"Cow {b_conf:.2f}", (bx1, max(15, by1 - 5)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)

        if results.keypoints is not None and len(results.keypoints) > 0:
            kpts_data = results.keypoints.data.cpu().numpy() # (N, 16, 3)

            for kpts in kpts_data:
                valid_confs = kpts[:, 2][kpts[:, 2] > 0.1]
                if len(valid_confs) > 0:
                    kpt_confs_all.append(np.mean(valid_confs))

                # Draw skeleton
                for p1, p2 in SKELETON_16:
                    if p1 < len(kpts) and p2 < len(kpts):
                        x1, y1, c1 = kpts[p1]
                        x2, y2, c2 = kpts[p2]
                        if c1 >= conf_kpt and c2 >= conf_kpt:
                            cv2.line(annotated_frame, (int(x1), int(y1)), (int(x2), int(y2)), (0, 255, 255), 2, cv2.LINE_AA)

                # Draw keypoints
                for kx, ky, kc in kpts:
                    if kc >= conf_kpt:
                        cv2.circle(annotated_frame, (int(kx), int(ky)), 4, (0, 0, 255), -1, cv2.LINE_AA)

        cv2.putText(annotated_frame, f"Model: {model_path.parent.parent.name} | Frame: {frame_idx}/{total_frames}",
                    (15, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 0), 2)

        writer.write(annotated_frame)

    cap.release()
    writer.release()
    t_end = time.time()
    elapsed = t_end - t_start
    avg_fps = frame_idx / elapsed if elapsed > 0 else 0
    avg_kpt_conf = np.mean(kpt_confs_all) if len(kpt_confs_all) > 0 else 0.0

    print(f"✅ Finished testing {model_path.parent.parent.name}")
    print(f"   - Total Frames: {frame_idx}")
    print(f"   - Elapsed Time: {elapsed:.2f} s")
    print(f"   - Average FPS:   {avg_fps:.1f} FPS")
    print(f"   - Avg Kpt Conf:  {avg_kpt_conf:.3f}")
    print(f"   - Saved video:   {out_video_path}")

if __name__ == "__main__":
    runs_dir = Path(r"D:\cow-monitoring\runs\pose\runs\pose")
    video_path = Path(r"D:\cow-monitoring\data\sources\videos\lameness_research\clips\external_normal_001.mp4")
    out_dir = Path(r"D:\cow-monitoring\runs\pose_test_outputs")

    models = sorted(list(runs_dir.glob("*/weights/best.pt")))
    print(f"Found {len(models)} pose models to test in {runs_dir}")
    
    for m in models:
        run_test_on_video(m, video_path, out_dir)

