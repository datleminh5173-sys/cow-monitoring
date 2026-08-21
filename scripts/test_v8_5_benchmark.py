import sys
from pathlib import Path
ws_root = Path(__file__).resolve().parents[1]
if str(ws_root) not in sys.path:
    sys.path.insert(0, str(ws_root))
sys.stdout.reconfigure(encoding='utf-8')
import time
import cv2
import numpy as np
from ultralytics import YOLO

from src.live_stream.tracker import (
    filter_duplicate_detections,
    letterbox_crop,
    unproject_keypoints,
    KeypointSmoother
)
from src.live_stream.visualizer import Visualizer
from src.live_stream.config import LiveConfig

def run_v8_5_test(
    video_path: str = "data/sources/videos/all/cbvd5_add__700__63b1cd3d8e18.mp4",
    output_path: str = "runs/detect_demo_test/output_test_v8_5_smooth_pose.mp4",
    max_frames: int = 150
):
    print("🚀 [Benchmark] Initializing Clean v8.5 Pose Pipeline...")
    
    cfg = LiveConfig(
        mode="pose",
        layer_mask=False,
        layer_skeleton=True,
        layer_box=False,          # Turn off bounding boxes for 100% crystal clean skeleton view
        layer_id=True,            # Subtle ID tag
        conf_kpt=0.35,            # Strict confidence filter: only draw real anatomical joints
        enable_anti_duplicate=True
    )
    
    # 1. Load Models
    det_model_path = "runs/detect/runs/detect/detect-v6-1-yolo26m-max/weights/best.pt"
    if not Path(det_model_path).exists():
        det_model_path = "runs/detect/runs/detect/cow-detection-v6-yolo26n/weights/best.pt"
        
    pose_model_path = "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt"
    if not Path(pose_model_path).exists():
        pose_model_path = "runs/pose/runs/pose/train-stage3-v8.3.2-yolo26l-pose-imgsz1024/weights/best.pt"
        
    print(f"🎯 Detection Model: {det_model_path}")
    print(f"🦴 Pose Model v8.5: {pose_model_path}")
    
    det_model = YOLO(det_model_path)
    pose_model = YOLO(pose_model_path)
    
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"❌ Cannot open video: {video_path}")
        return
        
    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
    
    visualizer = Visualizer()
    smoother = KeypointSmoother(alpha=0.55)
    
    frame_idx = 0
    t0 = time.time()
    cow_counts = []
    
    print(f"🎬 Processing {min(max_frames, total_frames)} frames from {video_path}...")
    
    while frame_idx < max_frames:
        ret, frame = cap.read()
        if not ret:
            break
            
        frame_idx += 1
        t_start = time.time()
        
        # Step 1: Detect & Track Cow Bounding Boxes with ByteTrack Persistence
        track_res = det_model.track(
            frame,
            persist=True,
            conf=0.25,
            iou=0.45,
            imgsz=640,
            classes=[0],
            verbose=False,
            device='0'
        )[0]
        
        raw_boxes = []
        raw_confs = []
        raw_tids = []
        
        if track_res.boxes is not None and len(track_res.boxes) > 0:
            boxes_data = track_res.boxes.xyxy.cpu().numpy()
            confs_data = track_res.boxes.conf.cpu().numpy()
            ids_data = track_res.boxes.id.int().cpu().numpy() if track_res.boxes.id is not None else np.arange(1, len(boxes_data) + 1)
            
            for b, c, tid in zip(boxes_data, confs_data, ids_data):
                raw_boxes.append(b)
                raw_confs.append(float(c))
                raw_tids.append(int(tid))
                
        # Step 2: Anti-Duplicate Suppression with Persistent Track IDs
        if len(raw_boxes) > 0:
            boxes_np = np.array(raw_boxes)
            confs_np = np.array(raw_confs)
            tids_np = np.array(raw_tids)
            c_boxes, c_confs, _, _, c_tids, _ = filter_duplicate_detections(
                boxes_np, confs_np, track_ids=tids_np, iou_thresh=0.45, ios_thresh=0.60
            )
            clean_boxes = [
                {'box': c_boxes[i].tolist(), 'conf': float(c_confs[i]), 'id': int(c_tids[i])}
                for i in range(len(c_boxes))
            ]
        else:
            clean_boxes = []
            
        cow_counts.append(len(clean_boxes))
        
        # Step 3: Top-Down Batch Crop & Pose Inference
        crops = []
        crop_meta = []
        for cow in clean_boxes:
            crop_img, meta = letterbox_crop(frame, cow['box'], target_size=512)
            crops.append(crop_img)
            crop_meta.append((cow['box'], meta, cow['id']))
            
        final_detections = []
        if len(crops) > 0:
            pose_res = pose_model.predict(
                crops,
                conf=0.20,
                imgsz=512,
                verbose=False,
                device='0'
            )
            
            for i, pres in enumerate(pose_res):
                box_xyxy, meta, track_id = crop_meta[i]
                if pres.keypoints is not None and len(pres.keypoints) > 0:
                    kpts_crop = pres.keypoints.data[0].cpu().numpy() # [16, 3]
                    full_kpts = unproject_keypoints(kpts_crop, meta)
                    smooth_kpts = smoother.update(track_id, full_kpts)
                    
                    final_detections.append({
                        'id': track_id,
                        'box': box_xyxy,
                        'conf': clean_boxes[i]['conf'],
                        'class_id': 0,
                        'keypoints': smooth_kpts.tolist()
                    })
                else:
                    final_detections.append({
                        'id': track_id,
                        'box': box_xyxy,
                        'conf': clean_boxes[i]['conf'],
                        'class_id': 0,
                        'keypoints': np.zeros((16, 3)).tolist()
                    })
                    
        # Step 4: Render Multi-Layer HUD
        latency_ms = (time.time() - t_start) * 1000.0
        current_fps = 1000.0 / max(1.0, latency_ms)
        cfg.fps = current_fps
        cfg.model_name = "🦴 YOLO26 Pose v8.5 Master"
        
        if len(clean_boxes) > 0 and len(final_detections) > 0:
            r_boxes = np.array([d['box'] for d in final_detections], dtype=np.float32)
            r_confs = np.array([d['conf'] for d in final_detections], dtype=np.float32)
            r_clses = np.zeros(len(final_detections), dtype=np.int32)
            r_tids = np.array([d['id'] for d in final_detections], dtype=np.int32)
            r_kpts = np.array([d['keypoints'] for d in final_detections], dtype=np.float32)
        else:
            r_boxes = np.zeros((0, 4), dtype=np.float32)
            r_confs = np.zeros(0, dtype=np.float32)
            r_clses = np.zeros(0, dtype=np.int32)
            r_tids = np.zeros(0, dtype=np.int32)
            r_kpts = np.zeros((0, 16, 3), dtype=np.float32)
            
        annotated = visualizer.render(
            frame=frame,
            config=cfg,
            boxes=r_boxes,
            confs=r_confs,
            clses=r_clses,
            track_ids=r_tids,
            kpts=r_kpts,
            masks=None
        )
        
        out.write(annotated)
        if frame_idx % 30 == 0:
            print(f" -> Frame {frame_idx}/{max_frames} | Cows: {len(final_detections)} | FPS: {current_fps:.1f}")
            
    cap.release()
    out.release()
    total_time = time.time() - t0
    
    print("\n🎉 [TEST COMPLETE]")
    print(f"📁 Output Video Saved: {output_path} ({Path(output_path).stat().st_size / 1024**2:.1f} MB)")
    print(f"⏱️ Total Time: {total_time:.2f}s | Average Speed: {frame_idx / total_time:.1f} FPS")
    print(f"🐮 Average Cows Detected per Frame: {np.mean(cow_counts):.1f} (Max: {max(cow_counts)})")

if __name__ == "__main__":
    run_v8_5_test()

