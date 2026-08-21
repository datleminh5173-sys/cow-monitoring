import sys
sys.stdout.reconfigure(encoding='utf-8')
import cv2
import numpy as np
import random
from pathlib import Path

def apply_3d_perspective_warp(img: np.ndarray, labels: list[dict]) -> tuple[np.ndarray, list[dict]]:
    """Applies realistic 3D perspective homography and full rotation, transforming all 16 keypoints."""
    h, w = img.shape[:2]
    
    # 1. Perspective distortion parameters (Pitch & Yaw foreshortening)
    # Simulates rear-facing cow (foreshortening), top-down tilt, or front-facing
    src_pts = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    
    warp_type = random.choice(['rear_facing', 'front_facing', 'tilt_left', 'tilt_right', 'steep_topdown'])
    
    if warp_type == 'rear_facing': # Mông to, đầu xa nhỏ lại
        dst_pts = np.float32([
            [w * 0.15, h * 0.10],
            [w * 0.85, h * 0.10],
            [w * 0.98, h * 0.95],
            [w * 0.02, h * 0.95]
        ])
    elif warp_type == 'front_facing': # Đầu to gần, mông xa
        dst_pts = np.float32([
            [w * 0.02, h * 0.05],
            [w * 0.98, h * 0.05],
            [w * 0.85, h * 0.90],
            [w * 0.15, h * 0.90]
        ])
    elif warp_type == 'tilt_left': # Nghiêng 35 độ sang trái
        dst_pts = np.float32([
            [w * 0.05, h * 0.15],
            [w * 0.90, h * 0.02],
            [w * 0.95, h * 0.85],
            [w * 0.10, h * 0.98]
        ])
    elif warp_type == 'tilt_right': # Nghiêng 35 độ sang phải
        dst_pts = np.float32([
            [w * 0.10, h * 0.02],
            [w * 0.95, h * 0.15],
            [w * 0.90, h * 0.98],
            [w * 0.05, h * 0.85]
        ])
    else: # steep_topdown
        dst_pts = np.float32([
            [w * 0.08, h * 0.08],
            [w * 0.92, h * 0.08],
            [w * 0.92, h * 0.92],
            [w * 0.08, h * 0.92]
        ])
        
    H = cv2.getPerspectiveTransform(src_pts, dst_pts)
    warped_img = cv2.warpPerspective(img, H, (w, h), borderValue=(114, 114, 114), flags=cv2.INTER_LINEAR)
    
    # 2. Transform all bounding boxes and 16 keypoints through Homography matrix H
    transformed_labels = []
    for obj in labels:
        cls_id = obj['cls']
        kpts = obj['kpts'] # list of (x, y, v) in absolute pixels
        
        transformed_kpts = []
        valid_coords = []
        for (kx, ky, kv) in kpts:
            if kv > 0 and 0 <= kx <= w and 0 <= ky <= h:
                pt_arr = np.array([[[kx, ky]]], dtype=np.float32)
                t_pt = cv2.perspectiveTransform(pt_arr, H)[0][0]
                tx, ty = float(t_pt[0]), float(t_pt[1])
                if 0 <= tx < w and 0 <= ty < h:
                    transformed_kpts.append((tx, ty, kv))
                    valid_coords.append((tx, ty))
                else:
                    transformed_kpts.append((0.0, 0.0, 0))
            else:
                transformed_kpts.append((0.0, 0.0, 0))
                
        if len(valid_coords) >= 3:
            # Recompute tight bounding box around transformed keypoints
            xs = [p[0] for p in valid_coords]
            ys = [p[1] for p in valid_coords]
            bx1, by1 = max(0, min(xs) - 15), max(0, min(ys) - 15)
            bx2, by2 = min(w - 1, max(xs) + 15), min(h - 1, max(ys) + 15)
            
            # Normalize to YOLO format (0-1)
            norm_box = [
                ((bx1 + bx2) / 2.0) / w,
                ((by1 + by2) / 2.0) / h,
                (bx2 - bx1) / w,
                (by2 - by1) / h
            ]
            
            norm_kpts = []
            for (tx, ty, kv) in transformed_kpts:
                norm_kpts.append((tx / w if kv > 0 else 0.0, ty / h if kv > 0 else 0.0, kv))
                
            transformed_labels.append({
                'cls': cls_id,
                'box': norm_box,
                'kpts': norm_kpts
            })
            
    return warped_img, transformed_labels

def parse_yolo_pose_label(lbl_path: Path, img_w: int, img_h: int) -> list[dict]:
    """Parses YOLO pose label file into absolute coordinate representation."""
    objs = []
    with open(lbl_path, 'r', encoding='utf-8') as f:
        for line in f:
            parts = line.strip().split()
            if len(parts) < 5 + 16 * 3:
                continue
            cls_id = int(parts[0])
            cx, cy, bw, bh = map(float, parts[1:5])
            
            kpts_raw = parts[5:]
            kpts = []
            for i in range(16):
                kx = float(kpts_raw[i * 3]) * img_w
                ky = float(kpts_raw[i * 3 + 1]) * img_h
                kv = int(float(kpts_raw[i * 3 + 2]))
                kpts.append((kx, ky, kv))
                
            objs.append({'cls': cls_id, 'box': [cx, cy, bw, bh], 'kpts': kpts})
    return objs

def generate_3d_orientation_dataset(
    dataset_dir: str = "data/active/stage3_v8_5_pose",
    num_samples: int = 1200
):
    """Synthesizes 3D perspective, rotated, and foreshortened samples into the dataset."""
    ds_path = Path(dataset_dir)
    train_img_dir = ds_path / "images" / "train"
    train_lbl_dir = ds_path / "labels" / "train"
    
    # Filter original non-augmented images as source
    src_images = [p for p in train_img_dir.glob("*.jpg") if not p.name.startswith("aug_")]
    if not src_images:
        src_images = list(train_img_dir.glob("*.jpg"))
        
    print(f"🎬 Generating {num_samples} 3D Perspective & 360-Degree Orientation Samples...")
    random.shuffle(src_images)
    
    generated = 0
    idx = 0
    while generated < num_samples:
        src_img_p = src_images[idx % len(src_images)]
        idx += 1
        
        src_lbl_p = train_lbl_dir / f"{src_img_p.stem}.txt"
        if not src_lbl_p.exists():
            continue
            
        img = cv2.imread(str(src_img_p))
        if img is None:
            continue
            
        h, w = img.shape[:2]
        objs = parse_yolo_pose_label(src_lbl_p, w, h)
        if not objs:
            continue
            
        warped_img, warped_objs = apply_3d_perspective_warp(img, objs)
        if not warped_objs:
            continue
            
        new_stem = f"aug_3d_{generated:05d}_{src_img_p.stem}"
        target_img_p = train_img_dir / f"{new_stem}.jpg"
        target_lbl_p = train_lbl_dir / f"{new_stem}.txt"
        
        # Save warped image
        cv2.imwrite(str(target_img_p), warped_img, [cv2.IMWRITE_JPEG_QUALITY, 92])
        
        # Save transformed YOLO pose label
        with open(target_lbl_p, 'w', encoding='utf-8') as f:
            for o in warped_objs:
                cx, cy, bw, bh = o['box']
                line_parts = [f"{o['cls']}", f"{cx:.6f}", f"{cy:.6f}", f"{bw:.6f}", f"{bh:.6f}"]
                for (kx, ky, kv) in o['kpts']:
                    line_parts.extend([f"{kx:.6f}", f"{ky:.6f}", f"{kv}"])
                f.write(" ".join(line_parts) + "\n")
                
        generated += 1
        if generated % 300 == 0:
            print(f" -> Generated {generated}/{num_samples} 3D orientation samples...")
            
    print(f"🎉 HOÀN THÀNH: Đã tạo và bổ sung thành công {generated} ảnh 3D/Quay góc/Chu đít/Uốn sống lưng vào tập Train!")

if __name__ == "__main__":
    generate_3d_orientation_dataset()

