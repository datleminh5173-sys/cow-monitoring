"""
Dataset Organizer & Preparation Script for Cow Health & Ear Tag Training
"""
import os
import shutil
import random
from pathlib import Path

def prepare_mastitis_dataset(base_dir="d:/cow-monitoring/data/mastitis_dataset", train_ratio=0.8):
    output_dir = os.path.join(base_dir, "dataset_split")
    train_dir = os.path.join(output_dir, "train")
    val_dir = os.path.join(output_dir, "val")
    
    classes = {
        "mastitis_positive": os.path.join(base_dir, "mastitis_positive"),
        "udder_healthy": os.path.join(base_dir, "udder_healthy")
    }
    
    for split_dir in [train_dir, val_dir]:
        for cls in classes:
            os.makedirs(os.path.join(split_dir, cls), exist_ok=True)
            
    stats = {"train": {c: 0 for c in classes}, "val": {c: 0 for c in classes}}
    
    for cls_name, cls_path in classes.items():
        if not os.path.exists(cls_path):
            continue
        all_imgs = []
        for root, _, files in os.walk(cls_path):
            for f in files:
                if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp', '.bmp')):
                    all_imgs.append(os.path.join(root, f))
        
        random.seed(42)
        random.shuffle(all_imgs)
        
        split_idx = int(len(all_imgs) * train_ratio)
        train_files = all_imgs[:split_idx]
        val_files = all_imgs[split_idx:]
        
        for f in train_files:
            dst = os.path.join(train_dir, cls_name, os.path.basename(f))
            shutil.copy2(f, dst)
            stats["train"][cls_name] += 1
            
        for f in val_files:
            dst = os.path.join(val_dir, cls_name, os.path.basename(f))
            shutil.copy2(f, dst)
            stats["val"][cls_name] += 1
            
    print("=== Mastitis Dataset Split Summary ===")
    print(f"Train: {stats['train']}")
    print(f"Val:   {stats['val']}")
    print(f"Saved to: {output_dir}")

if __name__ == "__main__":
    prepare_mastitis_dataset()
