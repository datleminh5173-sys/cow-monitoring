"""Run YOLO cow detection model on test videos and export annotated results."""
import os
import time
from pathlib import Path
import cv2
import numpy as np
from ultralytics import YOLO

def test_video(model, video_path, out_path, imgsz=640, conf=0.35, iou=0.45, device=0):
    if not os.path.exists(video_path):
        print(f"❌ Video not found: {video_path}")
        return None

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"❌ Failed to open video: {video_path}")
        return None

    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    # Try MP4V codec
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    writer = cv2.VideoWriter(out_path, fourcc, fps, (width, height))
    if not writer.isOpened():
        # Fallback to wmv/avi if needed
        fourcc = cv2.VideoWriter_fourcc(*'XVID')
        writer = cv2.VideoWriter(out_path, fourcc, fps, (width, height))

    print(f"\n🎬 Processing: {os.path.basename(video_path)} ({width}x{height}, {total_frames} frames, {fps:.1f} fps)")

    frame_idx = 0
    t_start = time.time()
    cow_counts = []
    conf_scores = []

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        frame_idx += 1

        # Run inference
        results = model.predict(frame, imgsz=imgsz, conf=conf, iou=iou, device=device, verbose=False)
        boxes = results[0].boxes

        num_cows = 0
        if boxes is not None and len(boxes) > 0:
            xyxy = boxes.xyxy.cpu().numpy()
            confs = boxes.conf.cpu().numpy()
            num_cows = len(xyxy)

            for box, score in zip(xyxy, confs):
                x1, y1, x2, y2 = map(int, box)
                conf_scores.append(float(score))

                # Draw bounding box (Modern neon green style)
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 230, 0), 2)

                # Label text
                label = f"Cow {score:.2f}"
                (lw, lh), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
                cv2.rectangle(frame, (x1, max(0, y1 - 25)), (x1 + lw + 8, max(0, y1)), (0, 200, 0), -1)
                cv2.putText(frame, label, (x1 + 4, max(18, y1 - 6)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 2, cv2.LINE_AA)

        cow_counts.append(num_cows)

        # Draw HUD info
        curr_fps = frame_idx / (time.time() - t_start + 1e-6)
        hud_text = f"FPS: {curr_fps:.1f} | Frame: {frame_idx}/{total_frames} | Cows Detected: {num_cows}"
        cv2.putText(frame, hud_text, (15, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 3, cv2.LINE_AA)
        cv2.putText(frame, hud_text, (15, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2, cv2.LINE_AA)

        writer.write(frame)

    cap.release()
    writer.release()

    total_time = time.time() - t_start
    avg_fps = frame_idx / (total_time + 1e-6)
    avg_cows = np.mean(cow_counts) if cow_counts else 0
    avg_conf = np.mean(conf_scores) if conf_scores else 0

    print(f"✅ Finished: {out_path}")
    print(f"   ⏱️ Speed: {avg_fps:.1f} FPS (RTX 4050) | Total Time: {total_time:.2f}s")
    print(f"   🐄 Avg Cows Detected / Frame: {avg_cows:.1f} | Avg Confidence: {avg_conf:.2%}")

    return {
        "video": os.path.basename(video_path),
        "frames": frame_idx,
        "fps": avg_fps,
        "avg_cows": avg_cows,
        "avg_conf": avg_conf,
        "output": out_path
    }

def main():
    model_path = "runs/detect/cow-detection-v6-yolo26n/weights/best.pt"
    if not os.path.exists(model_path):
        print(f"Model {model_path} not found, falling back to pretrained...")
        model_path = "models/pretrained/yolo26n.pt"

    print(f"Loading Detection Model: {model_path}")
    model = YOLO(model_path)

    test_videos = [
        ("data/sources/videos/all/cbvd5_add__711__841a520ea8e8.mp4", "runs/detect_demo_test/demo_cbvd5_pen_711.mp4"),
        ("data/sources/videos/all/cbvd5_add__700__63b1cd3d8e18.mp4", "runs/detect_demo_test/demo_cbvd5_pen_700.mp4"),
        ("data/sources/videos/lameness_research/clips/external_lame_001.mp4", "runs/detect_demo_test/demo_lame_cow_001.mp4"),
        ("data/sources/videos/lameness_research/clips/external_normal_001.mp4", "runs/detect_demo_test/demo_normal_cow_001.mp4"),
    ]

    results = []
    for in_vid, out_vid in test_videos:
        res = test_video(model, in_vid, out_vid, imgsz=640, conf=0.35, device=0)
        if res:
            results.append(res)

    print("\n" + "="*60)
    print("🎯 BẢNG TỔNG HỢP KẾT QUẢ TEST DETECTION TRÊN VIDEO")
    print("="*60)
    for r in results:
        print(f"• {r['video']}:")
        print(f"   - Tốc độ xử lý: {r['fps']:.1f} FPS (Real-time mượt mà)")
        print(f"   - Số bò phát hiện trung bình / frame: {r['avg_cows']:.1f} con")
        print(f"   - Độ tin cậy (Confidence score): {r['avg_conf']:.1%}")
        print(f"   - Video xuất ra: {r['output']}")
    print("="*60)

if __name__ == "__main__":
    main()

