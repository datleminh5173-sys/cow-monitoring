"""Deprecated unsafe merger retained only to explain historical provenance."""

raise SystemExit(
    "scripts/merge_datasets.py is disabled: it mixed detection labels into pose "
    "training by inventing zero-valued keypoints and imported quarantined V5 data. "
    "Use build_curated_detection_v2.py for Stage 1 and real keypoint datasets for Stage 3."
)

import os
import shutil
from pathlib import Path

def merge_dataset(src_dir, prefix):
    pose_dir = Path("data/source_pose")
    src_path = Path(src_dir)
    
    # Map 'valid' split to 'val'
    splits = {
        "train": "train",
        "valid": "val",
        "test": "test"
    }
    
    for src_split, dst_split in splits.items():
        src_img_dir = src_path / src_split / "images"
        src_lbl_dir = src_path / src_split / "labels"
        
        if not src_img_dir.exists() or not src_lbl_dir.exists():
            continue
            
        dst_img_dir = pose_dir / "images" / dst_split
        dst_lbl_dir = pose_dir / "labels" / dst_split
        
        dst_img_dir.mkdir(parents=True, exist_ok=True)
        dst_lbl_dir.mkdir(parents=True, exist_ok=True)
        
        print(f"Merging {src_dir} ({src_split}) -> data/source_pose ({dst_split})...")
        
        # Copy and prefix images
        img_count = 0
        for img_path in src_img_dir.iterdir():
            if img_path.suffix.lower() not in (".jpg", ".jpeg", ".png"):
                continue
            new_img_name = f"{prefix}_{img_path.name}"
            shutil.copy2(img_path, dst_img_dir / new_img_name)
            img_count += 1
            
        # Convert and prefix labels
        lbl_count = 0
        for lbl_path in src_lbl_dir.glob("*.txt"):
            new_lbl_name = f"{prefix}_{lbl_path.name}"
            
            lines_out = []
            with open(lbl_path, "r", encoding="utf-8") as f:
                for line in f:
                    parts = line.strip().split()
                    if not parts:
                        continue
                    
                    class_id = "0"
                    
                    if len(parts) == 5:
                        x_center, y_center, width, height = parts[1:5]
                    elif len(parts) > 5:
                        coords = [float(x) for x in parts[1:]]
                        x_coords = coords[0::2]
                        y_coords = coords[1::2]
                        
                        xmin, xmax = min(x_coords), max(x_coords)
                        ymin, ymax = min(y_coords), max(y_coords)
                        
                        x_center = (xmin + xmax) / 2
                        y_center = (ymin + ymax) / 2
                        width = xmax - xmin
                        height = ymax - ymin
                        
                        x_center = f"{x_center:.6f}"
                        y_center = f"{y_center:.6f}"
                        width = f"{width:.6f}"
                        height = f"{height:.6f}"
                    else:
                        print(f"Warning: Invalid label line in {lbl_path}: {line}")
                        continue
                    
                    # Append 54 zeros for the 18 keypoints (x, y, visibility)
                    dummy_kpts = ["0.000000"] * 54
                    new_line = " ".join([class_id, x_center, y_center, width, height] + dummy_kpts) + "\n"
                    lines_out.append(new_line)
                    
            with open(dst_lbl_dir / new_lbl_name, "w", encoding="utf-8") as f:
                f.writelines(lines_out)
            lbl_count += 1
            
        print(f"  Done: copied {img_count} images and converted {lbl_count} label files.")

if __name__ == "__main__":
    merge_dataset("data/archive_detection_cow_v1", "cow_v1")
    merge_dataset("data/archive_detection_cow_v5", "cow_det_v5")


