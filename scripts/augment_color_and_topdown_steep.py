import sys
sys.stdout.reconfigure(encoding='utf-8')
import cv2
import numpy as np
import random
from pathlib import Path

def simulate_extreme_color_and_lighting(img: np.ndarray, mode: str) -> np.ndarray:
    """Simulates extreme black cow (in shadow), solid white cow (overexposed), or harsh lighting."""
    out = img.copy()
    hsv = cv2.cvtColor(out, cv2.COLOR_BGR2HSV).astype(np.float32)
    
    if mode == 'black_cow_shadow': # Bò đen kịt / Góc tối
        # Reduce brightness, boost contrast
        hsv[:, :, 2] = np.clip(hsv[:, :, 2] * random.uniform(0.40, 0.65), 0, 255)
        hsv[:, :, 1] = np.clip(hsv[:, :, 1] * random.uniform(0.60, 0.90), 0, 255)
        out = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
        # Add slight shadow noise
        noise = np.random.normal(0, 8, out.shape).astype(np.int16)
        out = np.clip(out.astype(np.int16) + noise, 0, 255).astype(np.uint8)
        
    elif mode == 'white_cow_glare': # Bò trắng tinh / Chói sáng mái tôn
        # Increase brightness, lower saturation
        hsv[:, :, 2] = np.clip(hsv[:, :, 2] * random.uniform(1.35, 1.70) + 20, 0, 255)
        hsv[:, :, 1] = np.clip(hsv[:, :, 1] * random.uniform(0.20, 0.50), 0, 255)
        out = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
        
    elif mode == 'clahe_contrast': # Tăng tương phản viền chi tiết da/lông
        lab = cv2.cvtColor(out, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=random.uniform(2.5, 4.5), tileGridSize=(8, 8))
        cl = clahe.apply(l)
        limg = cv2.merge((cl, a, b))
        out = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)
        
    return out

def simulate_steep_topdown_perspective(img: np.ndarray, labels: list[dict]) -> tuple[np.ndarray, list[dict]]:
    """Simulates high steep ceiling camera view where back/spine dominates and legs are foreshortened/tucked."""
    h, w = img.shape[:2]
    
    # Compress vertical axis by 25-40% to simulate steep top-down projection
    compress_ratio = random.uniform(0.65, 0.80)
    new_h = int(h * compress_ratio)
    
    resized = cv2.resize(img, (w, new_h), interpolation=cv2.INTER_LINEAR)
    canvas = np.full((h, w, 3), 114, dtype=np.uint8)
    
    # Place on canvas
    dy = (h - new_h) // 2
    canvas[dy:dy+new_h, 0:w] = resized
    
    transformed_labels = []
    for obj in labels:
        cls_id = obj['cls']
        cx, cy, bw, bh = obj['box']
        kpts = obj['kpts']
        
        # Transform box
        new_cy = (cy * new_h + dy) / h
        new_bh = bh * compress_ratio
        
        # Transform keypoints
        new_kpts = []
        for i, (kx, ky, kv) in enumerate(kpts):
            if kv > 0:
                t_ky = (ky * new_h + dy) / h
                # Hooves (5, 8, 12, 15) in steep view often get partially occluded by body
                if i in [5, 8, 12, 15] and random.random() < 0.35:
                    new_kpts.append((kx, t_ky, 1)) # Visible but occluded
                else:
                    new_kpts.append((kx, t_ky, kv))
            else:
                new_kpts.append((0.0, 0.0, 0))
                
        transformed_labels.append({
            'cls': cls_id,
            'box': [cx, new_cy, bw, new_bh],
            'kpts': new_kpts
        })
        
    return canvas, transformed_labels

def parse_yolo_pose_label_norm(lbl_path: Path) -> list[dict]:
    """Parses YOLO pose label file in normalized coordinates."""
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
                kx = float(kpts_raw[i * 3])
                ky = float(kpts_raw[i * 3 + 1])
                kv = int(float(kpts_raw[i * 3 + 2]))
                kpts.append((kx, ky, kv))
                
            objs.append({'cls': cls_id, 'box': [cx, cy, bw, bh], 'kpts': kpts})
    return objs

def generate_steep_and_color_dataset(
    dataset_dir: str = "data/active/stage3_v8_5_pose",
    num_samples: int = 1200
):
    """Generates synthetic steep top-down and extreme color samples."""
    ds_path = Path(dataset_dir)
    train_img_dir = ds_path / "images" / "train"
    train_lbl_dir = ds_path / "labels" / "train"
    
    src_images = [p for p in train_img_dir.glob("*.jpg") if not p.name.startswith("aug_")]
    if not src_images:
        src_images = list(train_img_dir.glob("*.jpg"))
        
    print(f"🎬 Generating {num_samples} Steep Top-Down View & Extreme Black/White Color Samples...")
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
            
        objs = parse_yolo_pose_label_norm(src_lbl_p)
        if not objs:
            continue
            
        # 1. Apply steep top-down compression (50% probability)
        is_steep = random.random() < 0.50
        if is_steep:
            out_img, out_objs = simulate_steep_topdown_perspective(img, objs)
        else:
            out_img, out_objs = img.copy(), objs
            
        # 2. Apply extreme black / white / high-contrast lighting
        color_mode = random.choice(['black_cow_shadow', 'white_cow_glare', 'clahe_contrast'])
        out_img = simulate_extreme_color_and_lighting(out_img, color_mode)
        
        new_stem = f"aug_color_top_{generated:05d}_{src_img_p.stem}"
        target_img_p = train_img_dir / f"{new_stem}.jpg"
        target_lbl_p = train_lbl_dir / f"{new_stem}.txt"
        
        # Save image
        cv2.imwrite(str(target_img_p), out_img, [cv2.IMWRITE_JPEG_QUALITY, 92])
        
        # Save label
        with open(target_lbl_p, 'w', encoding='utf-8') as f:
            for o in out_objs:
                cx, cy, bw, bh = o['box']
                line_parts = [f"{o['cls']}", f"{cx:.6f}", f"{cy:.6f}", f"{bw:.6f}", f"{bh:.6f}"]
                for (kx, ky, kv) in o['kpts']:
                    line_parts.extend([f"{kx:.6f}", f"{ky:.6f}", f"{kv}"])
                f.write(" ".join(line_parts) + "\n")
                
        generated += 1
        if generated % 300 == 0:
            print(f" -> Generated {generated}/{num_samples} steep & extreme color samples...")
            
    print(f"🎉 HOÀN THÀNH: Đã tạo và bổ sung thành công {generated} ảnh Bò Đen/Bò Trắng/Góc Trần Dốc vào tập Train!")

if __name__ == "__main__":
    generate_steep_and_color_dataset()

