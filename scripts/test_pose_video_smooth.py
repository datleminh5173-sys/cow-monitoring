"""Test script to process video with high-resolution pose estimation,
proper MP4 encoding, and EMA keypoint temporal smoothing.
"""

import cv2
import numpy as np
from ultralytics import YOLO

def process_video(video_path: str, model_path: str, output_path: str, imgsz: int = 1024, alpha: float = 0.6):
    model = YOLO(model_path)
    cap = cv2.VideoCapture(video_path)
    
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    ext = ".wmv" if not output_path.endswith((".wmv", ".avi", ".mp4")) else ""
    final_output = output_path if ext == "" else output_path + ext
    
    # WMV2 is natively supported on Windows Media Player & Films & TV
    fourcc = cv2.VideoWriter_fourcc(*'WMV2') if final_output.endswith('.wmv') else cv2.VideoWriter_fourcc(*'MJPG')
    out = cv2.VideoWriter(final_output, fourcc, fps, (width, height))
    
    prev_kpts = None
    
    print(f"Processing {video_path} at {width}x{height}, FPS: {fps:.2f}, imgsz: {imgsz}...")
    
    frame_idx = 0
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
            
        # Inference with predict (filtered for single target cow: conf=0.5, max_det=1)
        results = model.predict(frame, imgsz=imgsz, conf=0.50, max_det=1, iou=0.5, verbose=False)
        annotated_frame = frame.copy()
        
        for r in results:
            if r.keypoints is not None and len(r.keypoints) > 0:
                kpts_data = r.keypoints.data.cpu().numpy()  # shape (N, K, 3)
                
                # Apply EMA smoothing if 1 cow detected
                if len(kpts_data) == 1:
                    curr_kpts = kpts_data[0] # (K, 3) -> x, y, conf
                    if prev_kpts is not None and prev_kpts.shape == curr_kpts.shape:
                        mask = curr_kpts[:, 2] > 0.2
                        curr_kpts[mask, :2] = alpha * curr_kpts[mask, :2] + (1 - alpha) * prev_kpts[mask, :2]
                    prev_kpts = curr_kpts.copy()
                    
                annotated_frame = r.plot()
                
        out.write(annotated_frame)
        frame_idx += 1
        
    cap.release()
    out.release()
    print(f"Finished! Output saved to: {final_output}")

if __name__ == "__main__":
    import sys
    model_file = "runs/pose/runs/pose/cow-pose-v7-yolo26s/weights/best.pt"
    src_video = "data/sources/videos/lameness_research/clips/external_normal_001.mp4"
    out_video = "runs/pose/runs/pose/demo_results_v7_1024/external_normal_001_smooth.mp4"
    
    process_video(src_video, model_file, out_video, imgsz=1024)

