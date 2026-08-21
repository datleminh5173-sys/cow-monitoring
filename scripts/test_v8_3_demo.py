"""Render v8.3 pose estimation on multiple short test video clips with NMS Deduplication to fix double boxes."""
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

def compute_iou(box1: np.ndarray, box2: np.ndarray) -> float:
    x1 = max(box1[0], box2[0])
    y1 = max(box1[1], box2[1])
    x2 = min(box1[2], box2[2])
    y2 = min(box1[3], box2[3])

    inter = max(0, x2 - x1) * max(0, y2 - y1)
    area1 = max(0, box1[2] - box1[0]) * max(0, box1[3] - box1[1])
    area2 = max(0, box2[2] - box2[0]) * max(0, box2[3] - box2[1])

    union = area1 + area2 - inter
    return inter / union if union > 0 else 0.0

def suppress_duplicate_boxes(boxes: np.ndarray, confs: np.ndarray, kpts: np.ndarray = None, iou_thresh: float = 0.40):
    """Filter out duplicate overlapping bounding boxes for the same cow."""
    if len(boxes) == 0:
        return boxes, confs, kpts

    order = confs.argsort()[::-1]
    keep = []

    while order.size > 0:
        i = order[0]
        keep.append(i)

        if order.size == 1:
            break

        rest = order[1:]
        ious = np.array([compute_iou(boxes[i], boxes[j]) for j in rest])
        order = rest[ious <= iou_thresh]

    keep_idx = np.array(keep)
    filt_boxes = boxes[keep_idx]
    filt_confs = confs[keep_idx]
    filt_kpts = kpts[keep_idx] if kpts is not None else None
    return filt_boxes, filt_confs, filt_kpts

def process_video(model, video_path: Path, out_video_path: Path, out_img_path: Path, max_frames=120):
    print(f"\n=======================================================")
    print(f"🎬 PROCESSING VIDEO: {video_path.name}")
    print(f"📹 Source: {video_path}")
    print(f"🎯 Output: {out_video_path}")
    print(f"=======================================================")

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        print(f"❌ Failed to open video: {video_path}")
        return

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    num_frames = min(max_frames, total_frames) if total_frames > 0 else max_frames

    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(out_video_path), fourcc, fps, (width, height))

    frame_idx = 0
    t_start = time.time()
    conf_kpt = 0.30
    saved_sample_frame = None

    while cap.isOpened() and frame_idx < num_frames:
        ret, frame = cap.read()
        if not ret:
            break

        frame_idx += 1
        # Use conf=0.40 and iou=0.45 to prevent duplicate overlapping detection boxes
        results = model.predict(frame, imgsz=1024, conf=0.40, iou=0.45, device=0, verbose=False)[0]
        annotated = frame.copy()

        boxes = results.boxes.xyxy.cpu().numpy() if results.boxes is not None else np.array([])
        bconfs = results.boxes.conf.cpu().numpy() if results.boxes is not None else np.array([])
        kpts_data = results.keypoints.data.cpu().numpy() if (results.keypoints is not None and len(results.keypoints) > 0) else None

        # Apply strict IoU Non-Maximum Suppression to remove duplicate double boxes
        boxes, bconfs, kpts_data = suppress_duplicate_boxes(boxes, bconfs, kpts_data, iou_thresh=0.35)

        num_cows = len(boxes)

        # Draw clean bounding boxes
        for box, b_conf in zip(boxes, bconfs):
            x1, y1, x2, y2 = map(int, box)
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(annotated, f"Cow {b_conf:.2f}", (x1, max(25, y1 - 8)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

        # Draw Keypoints and Skeleton
        if kpts_data is not None and len(kpts_data) > 0:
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

        # Info overlay
        overlay_text = f"Model: v8.3 (1024px) | Video: {video_path.stem} | Frame: {frame_idx}/{num_frames} | Cows: {num_cows}"
        cv2.rectangle(annotated, (10, 10), (10 + len(overlay_text) * 11, 45), (0, 0, 0), -1)
        cv2.putText(annotated, overlay_text, (15, 33), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 255, 255), 2)

        writer.write(annotated)
        if frame_idx == min(50, num_frames // 2 + 1):
            saved_sample_frame = annotated.copy()

    cap.release()
    writer.release()
    elapsed = time.time() - t_start
    fps_proc = frame_idx / elapsed if elapsed > 0 else 0

    if saved_sample_frame is not None:
        cv2.imwrite(str(out_img_path), saved_sample_frame)

    print(f"✅ Finished {frame_idx} frames in {elapsed:.2f}s ({fps_proc:.1f} FPS)")
    print(f"📹 Output Video: {out_video_path}")
    print(f"🖼️ Sample Frame: {out_img_path}")


def main():
    model_path = Path("runs/pose/runs/pose/train-stage3-v8.3-yolo26l-pose-imgsz1024/weights/best.pt")
    if not model_path.exists():
        model_path = Path("runs/pose/runs/pose/train-stage3-v8.3-yolo26l-pose-imgsz1024/weights/last.pt")

    if not model_path.exists():
        print(f"❌ Model file not found: {model_path}")
        return

    test_videos = [
        Path("runs/detect_demo_test/demo_normal_cow_001.mp4"),
        Path("runs/detect_demo_test/demo_lame_cow_001.mp4"),
        Path("runs/detect_demo_test/v6_test_8_calves_300f.mp4"),
    ]

    out_dir = Path("runs/pose_test_outputs/v8_3_video_tests")
    out_dir.mkdir(parents=True, exist_ok=True)

    print(f"🚀 LOADING MODEL WITH STRICT NMS: {model_path}")
    model = YOLO(str(model_path))

    for idx, vpath in enumerate(test_videos, 1):
        if not vpath.exists():
            print(f"⚠️ Video not found: {vpath}, skipping.")
            continue
        out_vpath = out_dir / f"v8_3_test_{idx}_{vpath.stem}.mp4"
        out_ipath = out_dir / f"v8_3_test_{idx}_{vpath.stem}_frame.jpg"
        process_video(model, vpath, out_vpath, out_ipath, max_frames=120)

    print("\n🎉 ALL VIDEO TESTS COMPLETED WITH CLEAN SINGLE BOXES!")

if __name__ == "__main__":
    main()

