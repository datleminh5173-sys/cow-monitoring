"""Render v8.2 pose estimation on a short video clip."""
from pathlib import Path
import time
import cv2
import numpy as np
from ultralytics import YOLO

SKELETON_16 = [
    (0, 1), (1, 2), (2, 9),
    (1, 3), (3, 4), (4, 5),
    (1, 6), (6, 7), (7, 8),
    (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15)
]

def main():
    model_path = Path("runs/pose/runs/pose/train-stage3-v8.2-yolo26l-pose-rtx5060ti16gb-max/weights/best.pt")
    
    # Check candidate videos
    candidates = [
        Path("data/sources/8_calves/video/pmfeed_4_3_16.mp4"),
        Path("data/sources/cbvd5_cow_behavior/extracted/videos/videos/1.mp4"),
    ]
    
    video_path = None
    for c in candidates:
        if c.exists():
            video_path = c
            break
            
    if not video_path:
        print("❌ Error: No test video found.")
        return

    out_dir = Path("runs/pose_test_outputs")
    out_dir.mkdir(parents=True, exist_ok=True)
    out_video_path = out_dir / "v8_2_pose_demo.mp4"

    print(f"=======================================================")
    print(f"🎬 TESTING MODEL STAGE 3 V8.2 POSE")
    print(f"📦 Model: {model_path}")
    print(f"📹 Video: {video_path}")
    print(f"=======================================================")

    model = YOLO(str(model_path))
    cap = cv2.VideoCapture(str(video_path))
    
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    # Process max 200 frames for a quick demonstration
    max_frames = min(200, total_frames)

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(out_video_path), fourcc, fps, (width, height))

    frame_idx = 0
    t_start = time.time()
    conf_kpt = 0.35

    while cap.isOpened() and frame_idx < max_frames:
        ret, frame = cap.read()
        if not ret:
            break

        frame_idx += 1
        results = model.predict(frame, imgsz=640, conf=0.35, device=0, verbose=False)[0]
        annotated = frame.copy()

        # Bounding boxes
        if results.boxes is not None and len(results.boxes) > 0:
            boxes = results.boxes.xyxy.cpu().numpy()
            bconfs = results.boxes.conf.cpu().numpy()
            for box, b_conf in zip(boxes, bconfs):
                x1, y1, x2, y2 = map(int, box)
                cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
                cv2.putText(annotated, f"Cow {b_conf:.2f}", (x1, max(20, y1 - 8)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

        # Keypoints and Skeleton
        if results.keypoints is not None and len(results.keypoints) > 0:
            kpts_data = results.keypoints.data.cpu().numpy()
            for kpts in kpts_data:
                # Skeleton lines
                for p1, p2 in SKELETON_16:
                    if p1 < len(kpts) and p2 < len(kpts):
                        x1, y1, c1 = kpts[p1]
                        x2, y2, c2 = kpts[p2]
                        if c1 >= conf_kpt and c2 >= conf_kpt:
                            cv2.line(annotated, (int(x1), int(y1)), (int(x2), int(y2)), (0, 255, 255), 2, cv2.LINE_AA)
                # Keypoint dots
                for kx, ky, kc in kpts:
                    if kc >= conf_kpt:
                        cv2.circle(annotated, (int(kx), int(ky)), 5, (0, 0, 255), -1, cv2.LINE_AA)

        cv2.putText(annotated, f"Model: Stage3-v8.2-Pose | Frame: {frame_idx}/{max_frames}",
                    (15, 35), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 0), 2)

        writer.write(annotated)

    cap.release()
    writer.release()
    t_end = time.time()
    elapsed = t_end - t_start
    avg_fps = frame_idx / elapsed if elapsed > 0 else 0

    print("=======================================================")
    print(f"✅ FINISHED RENDERING DEMO VIDEO!")
    print(f"📊 Processed:  {frame_idx} frames")
    print(f"⏱️ Time taken:  {elapsed:.2f} s ({avg_fps:.1f} FPS)")
    print(f"🎥 Output file: {out_video_path.resolve()}")
    print("=======================================================")

if __name__ == "__main__":
    main()

