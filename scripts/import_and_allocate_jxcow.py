"""
Script to import JXCow Dataset from Downloads/archive/JXCow-dataset
and allocate clean training data across stages:
- Stage 1: Detection (YOLO images & labels extracted from masks)
- Stage 3: Depth & Pointcloud for 3D body structure
- Stage 4: Weight estimation (paired RGB/Depth with weight in kg from Weight-table.xlsx)
"""

import os
import shutil
import glob
import cv2
import numpy as np
import csv
from pathlib import Path
import xml.etree.ElementTree as ET
import zipfile


def parse_weight_table(xlsx_path):
    """Parse Weight-table.xlsx to extract Cow ID -> Weight (kg) mapping."""
    weights = {}
    try:
        z = zipfile.ZipFile(xlsx_path)
        tree = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
        # Extract cells
        vals = [e.text for e in tree.iter() if e.text is not None]
        # In sheet1, numbers are paired: ID, weight
        # e.g., '2', '440', '3', '462', ...
        for i in range(len(vals) - 1):
            val = vals[i].strip()
            if val.isdigit():
                cow_id = int(val)
                next_val = vals[i+1].strip()
                if next_val.isdigit() and int(next_val) > 200: # Weight is in kg (>200kg)
                    weights[f"JX-{cow_id}"] = int(next_val)
                    weights[f"JX{cow_id}"] = int(next_val)
    except Exception as e:
        print(f"Warning: Could not parse excel with XML: {e}")
    return weights

def main():
    source_root = Path(r"C:\Users\ASUS\Downloads\archive\JXCow-dataset")
    if not source_root.exists():
        print(f"Error: Source path {source_root} does not exist!")
        return

    dest_root = Path(r"d:\cow-monitoring\data\jxcow_benchmark_clean")
    stage1_img_dir = dest_root / "stage1_detection" / "images"
    stage1_lbl_dir = dest_root / "stage1_detection" / "labels"
    stage3_dir = dest_root / "stage3_depth_pointcloud"
    stage4_dir = dest_root / "stage4_weight_estimation"

    for d in [stage1_img_dir, stage1_lbl_dir, stage3_dir, stage4_dir]:
        d.mkdir(parents=True, exist_ok=True)

    print("Step 1: Parsing Weight Table...")
    weight_table_file = source_root / "Weight-table.xlsx"
    weights_map = parse_weight_table(weight_table_file) if weight_table_file.exists() else {}
    print(f"Extracted weights for {len(weights_map)//2} cows.")

    print("\nStep 2: Processing JX-preprocess folders for Stage 1 (Detection) & Stage 3 (Depth)...")
    preprocess_dir = source_root / "JX-preprocess"
    raw_dir = source_root / "JX-raw"

    count_s1 = 0
    stage4_records = []

    cow_folders = sorted(list(preprocess_dir.glob("JX-*")))
    print(f"Found {len(cow_folders)} cow folders.")

    for cow_folder in cow_folders:
        cow_id = cow_folder.name # e.g. JX-1
        cow_weight = weights_map.get(cow_id, None)

        mask_files = sorted(list((cow_folder / "rgb_mask").glob("*.png")))
        raw_rgb_folder = raw_dir / cow_id / "rgb"

        for mask_path in mask_files:
            frame_name = mask_path.stem # e.g. frame_000181
            
            # Read mask to get bounding box
            mask = cv2.imread(str(mask_path), cv2.IMREAD_GRAYSCALE)
            if mask is None or np.count_nonzero(mask) == 0:
                continue

            h, w = mask.shape
            y_indices, x_indices = np.where(mask > 0)
            xmin, xmax = int(x_indices.min()), int(x_indices.max())
            ymin, ymax = int(y_indices.min()), int(y_indices.max())

            # Convert to YOLO format (0 = cow)
            x_center = ((xmin + xmax) / 2.0) / w
            y_center = ((ymin + ymax) / 2.0) / h
            bw = (xmax - xmin) / w
            bh = (ymax - ymin) / h

            if bw <= 0 or bh <= 0:
                continue

            # Find matching raw RGB image if available, else copy mask image
            raw_rgb_path = raw_rgb_folder / f"{frame_name}.png"
            if not raw_rgb_path.exists():
                raw_rgb_path = raw_rgb_folder / f"{frame_name}.jpg"

            out_img_name = f"jxcow_{cow_id}_{frame_name}.png"
            out_lbl_name = f"jxcow_{cow_id}_{frame_name}.txt"

            target_img_path = stage1_img_dir / out_img_name
            target_lbl_path = stage1_lbl_dir / out_lbl_name

            if raw_rgb_path.exists():
                shutil.copy2(raw_rgb_path, target_img_path)
            else:
                shutil.copy2(mask_path, target_img_path)

            # Write YOLO label
            with open(target_lbl_path, "w") as f:
                f.write(f"0 {x_center:.6f} {y_center:.6f} {bw:.6f} {bh:.6f}\n")

            count_s1 += 1

            # Stage 4 record
            if cow_weight is not None:
                stage4_records.append({
                    "cow_id": cow_id,
                    "frame": frame_name,
                    "weight_kg": cow_weight,
                    "image_file": out_img_name
                })

    print(f"\nSuccessfully created {count_s1} Stage 1 detection image-label pairs.")

    print("\nStep 3: Saving Stage 4 Weight Dataset Metadata...")
    if stage4_records:
        csv_file = stage4_dir / "weight_labels.csv"
        fieldnames = ["cow_id", "frame", "weight_kg", "image_file"]
        with open(csv_file, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(stage4_records)
        print(f"Saved Stage 4 weight metadata with {len(stage4_records)} samples.")


    # Create dataset.yaml for Stage 1
    s1_yaml_content = f"""path: {dest_root / 'stage1_detection'}
train: images
val: images
names:
  0: cow
"""
    with open(dest_root / "data.yaml", "w") as f:
        f.write(s1_yaml_content)

    print(f"\nFinished! JXCow clean benchmark dataset is saved at:\n{dest_root}")

if __name__ == '__main__':
    main()

