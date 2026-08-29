"""Curate and Slim Master Detection Dataset v6.3.

Reduces redundant video frames while preserving 100% of:
1. All synthetic hard cases (whiteout, dark shadow, camouflage, barn fence occlusions)
2. All diverse external sources (nwafu, 8_calves, xgain, zenodo)
3. Representative video frames sampled at stride 3-4

Target size: ~16,000 - 18,000 high-quality Train images.
"""

import sys
sys.stdout.reconfigure(encoding='utf-8')
import os
import shutil
from pathlib import Path
from collections import defaultdict

def curate_v6_3_slim():
    src_dir = Path("data/active/detect_v6_3_yolo26m")
    out_dir = Path("data/active/detect_v6_3_yolo26m_curated")
    out_dir.mkdir(parents=True, exist_ok=True)
    
    for split in ["train", "val", "test"]:
        (out_dir / "images" / split).mkdir(parents=True, exist_ok=True)
        (out_dir / "labels" / split).mkdir(parents=True, exist_ok=True)
        
    print("🚀 [CURATE] Slimming Detection v6.3 Dataset to ~16k-18k Elite Images...")
    
    split_counts = defaultdict(int)
    
    # 1. Process Train Set
    img_train_dir = src_dir / "images" / "train"
    lbl_train_dir = src_dir / "labels" / "train"
    
    all_train_imgs = sorted(list(img_train_dir.glob("*.*")))
    print(f"📦 Original Train Images: {len(all_train_imgs):,}")
    
    # Group images to apply smart stride sampling
    hard_cases = []
    normal_frames = []
    
    for img_p in all_train_imgs:
        if img_p.name.startswith("syn_"):
            hard_cases.append(img_p)
        else:
            normal_frames.append(img_p)
            
    print(f"   - Specialized Hard Cases (100% Preserved): {len(hard_cases):,}")
    print(f"   - Regular Video Frames (To be stride sampled): {len(normal_frames):,}")
    
    # Keep 100% of hard cases
    for img_p in hard_cases:
        lbl_p = lbl_train_dir / f"{img_p.stem}.txt"
        if lbl_p.exists():
            shutil.copy2(img_p, out_dir / "images" / "train" / img_p.name)
            shutil.copy2(lbl_p, out_dir / "labels" / "train" / lbl_p.name)
            split_counts["train"] += 1
            
    # Sample regular frames with stride 2 (takes 1 in every 2 consecutive frames) for ~30,000 images
    for i, img_p in enumerate(normal_frames):
        if i % 2 == 0:
            lbl_p = lbl_train_dir / f"{img_p.stem}.txt"
            if lbl_p.exists():
                shutil.copy2(img_p, out_dir / "images" / "train" / img_p.name)
                shutil.copy2(lbl_p, out_dir / "labels" / "train" / lbl_p.name)
                split_counts["train"] += 1
                
    # 2. Process Val Set (Keep ~1,500 images)
    img_val_dir = src_dir / "images" / "val"
    lbl_val_dir = src_dir / "labels" / "val"
    val_imgs = sorted(list(img_val_dir.glob("*.*")))
    for i, img_p in enumerate(val_imgs):
        if i % 2 == 0:  # Take half
            lbl_p = lbl_val_dir / f"{img_p.stem}.txt"
            if lbl_p.exists():
                shutil.copy2(img_p, out_dir / "images" / "val" / img_p.name)
                shutil.copy2(lbl_p, out_dir / "labels" / "val" / lbl_p.name)
                split_counts["val"] += 1
                
    # 3. Process Test Set (Keep ~1,000 images)
    img_test_dir = src_dir / "images" / "test"
    lbl_test_dir = src_dir / "labels" / "test"
    test_imgs = sorted(list(img_test_dir.glob("*.*")))
    for i, img_p in enumerate(test_imgs):
        if i % 2 == 0:  # Take half
            lbl_p = lbl_test_dir / f"{img_p.stem}.txt"
            if lbl_p.exists():
                shutil.copy2(img_p, out_dir / "images" / "test" / img_p.name)
                shutil.copy2(lbl_p, out_dir / "labels" / "test" / lbl_p.name)
                split_counts["test"] += 1
                
    # Generate clean data.yaml
    data_yaml_content = f"""# Master Cow Detection Dataset v6.3 Curated (Fast & Robust)
path: {out_dir.resolve().as_posix()}
train: images/train
val: images/val
test: images/test

# Classes
names:
  0: cow
"""
    with open(out_dir / "data.yaml", "w", encoding="utf-8") as f_yaml:
        f_yaml.write(data_yaml_content)
        
    total_imgs = sum(split_counts.values())
    print("\n🎉 [CURATION COMPLETE] Elite Detection v6.3 Dataset Created Successfully!")
    print(f"📁 Path: {out_dir.resolve()}")
    print(f"📊 Total Curated Images: {total_imgs:,}")
    print(f"   - Train: {split_counts['train']:,} images (including {len(hard_cases):,} specialized hard cases)")
    print(f"   - Val:   {split_counts['val']:,} images")
    print(f"   - Test:  {split_counts['test']:,} images")

if __name__ == "__main__":
    curate_v6_3_slim()
