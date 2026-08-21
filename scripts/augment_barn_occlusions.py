import sys
sys.stdout.reconfigure(encoding='utf-8')
import cv2
import numpy as np
import random
from pathlib import Path
import shutil

def draw_horizontal_rails(img: np.ndarray, num_rails: int = 3) -> np.ndarray:
    """Draws realistic galvanized metal pipe fence rails occluding legs/body."""
    h, w = img.shape[:2]
    out = img.copy()
    
    # Pick random height range (e.g. lower body or middle body)
    base_y = random.randint(int(h * 0.35), int(h * 0.70))
    rail_gap = random.randint(35, 75)
    rail_thickness = random.randint(12, 28)
    
    for i in range(num_rails):
        y = int(base_y + i * rail_gap)
        if y >= h - 10: break
        
        # Metal pipe gradient (highlights and shadows)
        color_base = random.randint(110, 160)
        pipe_color = (color_base, color_base + random.randint(-5, 5), color_base + random.randint(-5, 5))
        highlight_color = (min(255, color_base + 60), min(255, color_base + 60), min(255, color_base + 60))
        shadow_color = (max(0, color_base - 50), max(0, color_base - 50), max(0, color_base - 50))
        
        # Slight tilt angle
        tilt = random.randint(-15, 15)
        pt1 = (0, max(0, y - tilt))
        pt2 = (w, min(h, y + tilt))
        
        cv2.line(out, pt1, pt2, pipe_color, rail_thickness, cv2.LINE_AA)
        cv2.line(out, (pt1[0], pt1[1] - rail_thickness // 4), (pt2[0], pt2[1] - rail_thickness // 4), highlight_color, max(1, rail_thickness // 4), cv2.LINE_AA)
        cv2.line(out, (pt1[0], pt1[1] + rail_thickness // 4), (pt2[0], pt2[1] + rail_thickness // 4), shadow_color, max(1, rail_thickness // 4), cv2.LINE_AA)
        
    return out

def draw_vertical_posts(img: np.ndarray, num_posts: int = 2) -> np.ndarray:
    """Draws thick concrete/steel vertical posts cutting across cow limbs."""
    h, w = img.shape[:2]
    out = img.copy()
    
    for _ in range(num_posts):
        x = random.randint(int(w * 0.15), int(w * 0.85))
        post_w = random.randint(25, 70)
        color_base = random.randint(80, 150)
        post_color = (color_base, color_base + random.randint(-5, 5), color_base + random.randint(-5, 5))
        
        cv2.rectangle(out, (x, 0), (x + post_w, h), post_color, -1)
        # Add post highlight & shadow edges
        cv2.line(out, (x, 0), (x, h), (max(0, color_base - 40), max(0, color_base - 40), max(0, color_base - 40)), 3, cv2.LINE_AA)
        cv2.line(out, (x + post_w, 0), (x + post_w, h), (min(255, color_base + 40), min(255, color_base + 40), min(255, color_base + 40)), 3, cv2.LINE_AA)
        
    return out

def draw_wire_mesh_grid(img: np.ndarray) -> np.ndarray:
    """Draws wire mesh diamond/square fence grid overlay."""
    h, w = img.shape[:2]
    out = img.copy()
    overlay = img.copy()
    
    grid_size = random.randint(25, 45)
    wire_color = (random.randint(140, 180), random.randint(140, 180), random.randint(140, 180))
    wire_thick = random.randint(1, 2)
    
    # Grid area (bottom half or whole)
    y_start = random.choice([0, int(h * 0.35)])
    
    # Diagonal wire mesh
    for x in range(-h, w + h, grid_size):
        cv2.line(overlay, (x, y_start), (x + h, h), wire_color, wire_thick, cv2.LINE_AA)
        cv2.line(overlay, (x, h), (x + h, y_start), wire_color, wire_thick, cv2.LINE_AA)
        
    cv2.addWeighted(overlay, 0.75, out, 0.25, 0, out)
    return out

def draw_feed_trough_barrier(img: np.ndarray) -> np.ndarray:
    """Draws solid feeding trough barrier blocking bottom 20-35% of frame (che chân)."""
    h, w = img.shape[:2]
    out = img.copy()
    
    trough_h = random.randint(int(h * 0.70), int(h * 0.85))
    color_base = random.randint(60, 110)
    trough_color = (color_base, color_base + 5, color_base + 10)
    
    cv2.rectangle(out, (0, trough_h), (w, h), trough_color, -1)
    # Trough metallic lip border
    cv2.line(out, (0, trough_h), (w, trough_h), (min(255, color_base + 50), min(255, color_base + 50), min(255, color_base + 50)), 5, cv2.LINE_AA)
    
    return out

def generate_hard_occlusion_dataset(
    dataset_dir: str = "data/active/stage3_v8_5_pose",
    num_synthetic_samples: int = 1500
):
    """Generates synthetic hard occlusion images and adds them to dataset."""
    ds_path = Path(dataset_dir)
    train_img_dir = ds_path / "images" / "train"
    train_lbl_dir = ds_path / "labels" / "train"
    
    train_images = list(train_img_dir.glob("*.jpg")) + list(train_img_dir.glob("*.png"))
    if not train_images:
        print(f"❌ No training images found in {train_img_dir}")
        return
        
    print(f"🎬 Starting Realistic Barn Occlusion Generation on {len(train_images)} source images...")
    random.shuffle(train_images)
    
    generated_count = 0
    idx = 0
    while generated_count < num_synthetic_samples:
        src_img_path = train_images[idx % len(train_images)]
        idx += 1
        
        src_lbl_path = train_lbl_dir / f"{src_img_path.stem}.txt"
        if not src_lbl_path.exists():
            continue
            
        img = cv2.imread(str(src_img_path))
        if img is None:
            continue
            
        # Choose 1 or combine 2 obstacle types
        mode = random.choice([
            'rails', 'posts', 'mesh', 'trough', 'combo_rails_posts', 'combo_posts_trough'
        ])
        
        aug_img = img.copy()
        if mode == 'rails':
            aug_img = draw_horizontal_rails(aug_img, num_rails=random.randint(2, 4))
        elif mode == 'posts':
            aug_img = draw_vertical_posts(aug_img, num_posts=random.randint(1, 3))
        elif mode == 'mesh':
            aug_img = draw_wire_mesh_grid(aug_img)
        elif mode == 'trough':
            aug_img = draw_feed_trough_barrier(aug_img)
        elif mode == 'combo_rails_posts':
            aug_img = draw_horizontal_rails(aug_img, num_rails=random.randint(2, 3))
            aug_img = draw_vertical_posts(aug_img, num_posts=random.randint(1, 2))
        elif mode == 'combo_posts_trough':
            aug_img = draw_vertical_posts(aug_img, num_posts=random.randint(1, 2))
            aug_img = draw_feed_trough_barrier(aug_img)
            
        new_stem = f"aug_occ_{generated_count:05d}_{src_img_path.stem}"
        target_img_path = train_img_dir / f"{new_stem}.jpg"
        target_lbl_path = train_lbl_dir / f"{new_stem}.txt"
        
        # Save synthetic augmented image & identical keypoint labels
        cv2.imwrite(str(target_img_path), aug_img, [cv2.IMWRITE_JPEG_QUALITY, 92])
        shutil.copy(src_lbl_path, target_lbl_path)
        
        generated_count += 1
        if generated_count % 300 == 0:
            print(f" -> Generated {generated_count}/{num_synthetic_samples} hard occlusion samples...")
            
    print(f"🎉 HOÀN THÀNH: Đã tạo và bổ sung thành công {generated_count} ảnh rào cản/cột/lưới/máng ăn vào tập Train!")

if __name__ == "__main__":
    generate_hard_occlusion_dataset()

