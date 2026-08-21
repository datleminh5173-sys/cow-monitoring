import sys
sys.stdout.reconfigure(encoding='utf-8')
import cv2
import numpy as np
import random
import shutil
from pathlib import Path

def apply_directional_motion_blur(img: np.ndarray, kernel_size: int = 25, angle: float = 45.0) -> np.ndarray:
    """Generates directional linear motion blur simulating fast kicking or walking legs."""
    # Create directional motion blur kernel
    kernel = np.zeros((kernel_size, kernel_size), dtype=np.float32)
    center = kernel_size // 2
    
    # Line angle
    rad = np.deg2rad(angle)
    dx = np.cos(rad) * center
    dy = np.sin(rad) * center
    
    pt1 = (int(center - dx), int(center - dy))
    pt2 = (int(center + dx), int(center + dy))
    cv2.line(kernel, pt1, pt2, 1.0, 1)
    
    kernel_sum = np.sum(kernel)
    if kernel_sum > 0:
        kernel /= kernel_sum
    else:
        kernel[center, center] = 1.0
        
    return cv2.filter2D(img, -1, kernel)

def apply_vibration_and_fast_shake(img: np.ndarray) -> np.ndarray:
    """Simulates camera vibration shake + subtle lens blur."""
    h, w = img.shape[:2]
    # Subtle displacement blur
    ksize = random.choice([11, 15, 21, 27])
    angle = random.uniform(0, 180)
    blurred = apply_directional_motion_blur(img, kernel_size=ksize, angle=angle)
    
    # Slight ghosting / double-exposure effect of fast movement
    dx = random.randint(-4, 4)
    dy = random.randint(-4, 4)
    M = np.float32([[1, 0, dx], [0, 1, dy]])
    shifted = cv2.warpAffine(img, M, (w, h), borderMode=cv2.BORDER_REFLECT)
    
    out = cv2.addWeighted(blurred, 0.70, shifted, 0.30, 0)
    return out

def generate_motion_blur_dataset(
    dataset_dir: str = "data/active/stage3_v8_5_pose",
    num_samples: int = 1000
):
    """Generates synthetic fast motion blur training samples and adds to train set."""
    ds_path = Path(dataset_dir)
    train_img_dir = ds_path / "images" / "train"
    train_lbl_dir = ds_path / "labels" / "train"
    
    src_images = [p for p in train_img_dir.glob("*.jpg") if not p.name.startswith("aug_")]
    if not src_images:
        src_images = list(train_img_dir.glob("*.jpg"))
        
    print(f"🎬 Generating {num_samples} Directional Motion Blur & Fast Movement Samples...")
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
            
        # Apply directional motion blur or fast vibration shake
        if random.random() < 0.65:
            ksize = random.choice([15, 21, 29, 35])
            angle = random.uniform(0, 180)
            aug_img = apply_directional_motion_blur(img, kernel_size=ksize, angle=angle)
        else:
            aug_img = apply_vibration_and_fast_shake(img)
            
        new_stem = f"aug_motion_{generated:05d}_{src_img_p.stem}"
        target_img_p = train_img_dir / f"{new_stem}.jpg"
        target_lbl_p = train_lbl_dir / f"{new_stem}.txt"
        
        # Save blurred image & identical keypoint labels
        cv2.imwrite(str(target_img_p), aug_img, [cv2.IMWRITE_JPEG_QUALITY, 92])
        shutil.copy(src_lbl_p, target_lbl_p)
        
        generated += 1
        if generated % 250 == 0:
            print(f" -> Generated {generated}/{num_samples} motion blur samples...")
            
    print(f"🎉 HOÀN THÀNH: Đã tạo và bổ sung thành công {generated} ảnh Chuyển Động Nhanh / Vệt Mờ vào tập Train!")

if __name__ == "__main__":
    generate_motion_blur_dataset()

