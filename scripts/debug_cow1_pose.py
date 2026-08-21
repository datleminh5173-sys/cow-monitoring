"""Debug script to inspect keypoint detection on Cow #1 (white cow)."""
from pathlib import Path
import cv2
import numpy as np
from ultralytics import YOLO

def main():
    detector = YOLO("runs/detect/runs/detect/cow-detection-v6-yolo26n/weights/best.pt")
    pose_model = YOLO("runs/pose/runs/pose/train-stage3-v8.2-yolo26l-pose-rtx5060ti16gb-max/weights/best.pt")

    cap = cv2.VideoCapture(r"D:\cow-monitoring\data\sources\cbvd5_cow_behavior\extracted\videos_add\videos\700.mp4")
    cap.set(cv2.CAP_PROP_POS_FRAMES, 38)
    ret, frame = cap.read()
    cap.release()

    if not ret:
        print("Error reading frame")
        return

    # Direct pose prediction on full frame
    direct_res = pose_model.predict(frame, imgsz=800, conf=0.10, device=0, verbose=False)[0]
    print(f"Direct Pose on Full Frame: Found {len(direct_res.keypoints)} pose sets")
    if direct_res.keypoints is not None:
        for idx, kpt in enumerate(direct_res.keypoints.data.cpu().numpy()):
            confs = kpt[:, 2]
            print(f" Direct Pose #{idx}: mean conf = {np.mean(confs):.3f}, valid > 0.15 = {np.sum(confs > 0.15)}/16")

    # Crop pose prediction (Top-down)
    det_res = detector.predict(frame, imgsz=800, conf=0.20, device=0, verbose=False)[0]
    boxes = det_res.boxes.xyxy.cpu().numpy()
    confs = det_res.boxes.conf.cpu().numpy()

    print(f"\nDetector found {len(boxes)} cows:")
    for b_idx, (box, c_conf) in enumerate(zip(boxes, confs)):
        x1, y1, x2, y2 = map(int, box)
        box_w, box_h = x2 - x1, y2 - y1
        cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
        print(f" Box #{b_idx}: conf={c_conf:.2f}, bbox=[{x1},{y1},{x2},{y2}], w={box_w}, h={box_h}, center=({cx:.1f},{cy:.1f})")

        # Extract 1.3x square crop
        side = int(max(box_w, box_h) * 1.30)
        cx1 = max(0, int(cx - side / 2.0))
        cy1 = max(0, int(cy - side / 2.0))
        cx2 = min(frame.shape[1], int(cx + side / 2.0))
        cy2 = min(frame.shape[0], int(cy + side / 2.0))
        sub_crop = frame[cy1:cy2, cx1:cx2]

        if sub_crop.size > 0:
            p_res = pose_model.predict(sub_crop, imgsz=384, conf=0.10, device=0, verbose=False)[0]
            if p_res.keypoints is not None and len(p_res.keypoints) > 0:
                kpts = p_res.keypoints.data.cpu().numpy()[0]
                kconfs = kpts[:, 2]
                print(f"   -> Crop Pose confs: mean={np.mean(kconfs):.3f}, >0.15={np.sum(kconfs > 0.15)}/16, >0.10={np.sum(kconfs > 0.10)}/16")
                print(f"      Confs detail: {[round(float(c), 2) for c in kconfs]}")
            else:
                print("   -> Crop Pose: NO KEYPOINTS DETECTED (confs all < 0.10)")

if __name__ == "__main__":
    main()

