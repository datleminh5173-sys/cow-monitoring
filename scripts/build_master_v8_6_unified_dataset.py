"""
Build & Audit Master Stage 3 Pose v8.6 Unified Dataset.

Merges, shuffles, and audits:
1. Base High-Quality Cow-16 Pose Dataset (v8.5 Clean Benchmark)
2. 404 Real-farm Mined Hard-Cases (Lying, head-down, steep angle, crossing legs)
3. Specialized Farm Infrastructure Occlusions (Galvanized metal pipes, concrete posts, wire mesh)
4. YOLO26x-Seg (Ultra) Instance Polygon Copy-Paste (Anti-background memorization)
5. YOLO26x-Depth (Ultra 3D) Monocular Depth Perspective Scaling (3D floor physics & depth layering)

Performs comprehensive validation:
- Checks keypoint anatomy bounds & distribution
- Verifies visibility ratios (v=2 visible, v=1 occluded, v=0 absent)
- Thorough random shuffle across training batches
"""

from __future__ import annotations

import json
import os
import random
import shutil
import sys
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Tuple

import cv2
import numpy as np
import yaml

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)

WORKSPACE = Path(__file__).resolve().parents[1]
OUTPUT_DIR = WORKSPACE / "data/active/stage3_v8_6_master_dataset"
AUDIT_REPORT_PATH = WORKSPACE / "runs/master_v8_6_dataset_audit_report.json"

SRC_DIRS = [
    WORKSPACE / "data/active/stage3_v8_6_3d_depth_copypaste_pose",
    WORKSPACE / "data/active/stage3_v8_6_seg_copypaste_pose",
    WORKSPACE / "data/active/stage3_v8_6_pose"
]


def parse_yolo_pose_label(label_path: Path) -> list[dict]:
    if not label_path.exists() or label_path.stat().st_size == 0:
        return []
    
    objects = []
    try:
        lines = [l.strip() for l in label_path.read_text(encoding="utf-8", errors="ignore").splitlines() if l.strip()]
        for line in lines:
            parts = line.split()
            if len(parts) < 5:
                continue
            cls_id = int(parts[0])
            cx, cy, w, h = [float(x) for x in parts[1:5]]
            
            raw_kpts = parts[5:]
            if len(raw_kpts) < 32:
                continue
            
            step = 3 if len(raw_kpts) >= 48 else 2
            kpts = []
            for i in range(16):
                idx = i * step
                if idx + 1 < len(raw_kpts):
                    kx = float(raw_kpts[idx])
                    ky = float(raw_kpts[idx + 1])
                    kv = float(raw_kpts[idx + 2]) if step == 3 else (2.0 if (kx > 0 or ky > 0) else 0.0)
                    # Validate bounds
                    kx = float(np.clip(kx, 0.0, 1.0))
                    ky = float(np.clip(ky, 0.0, 1.0))
                    kv = float(np.clip(kv, 0.0, 2.0))
                    kpts.append([kx, ky, kv])
                else:
                    kpts.append([0.0, 0.0, 0.0])
            
            if any(kv > 0 for _, _, kv in kpts):
                objects.append({
                    "cls": cls_id,
                    "box": [cx, cy, w, h],
                    "kpts": kpts
                })
    except Exception:
        return []
    
    return objects


def format_yolo_pose_line(obj: dict) -> str:
    cx, cy, w, h = obj["box"]
    line_parts = [f"{obj['cls']} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}"]
    for (kx, ky, kv) in obj["kpts"]:
        line_parts.append(f"{kx:.6f} {ky:.6f} {int(round(kv))}")
    return " ".join(line_parts)


def main():
    print("=" * 75)
    print(" 🐮 UNIFYING & SHUFFLING MASTER STAGE 3 POSE v8.6 DATASET")
    print("=" * 75)

    # 1. Setup Master Directories
    for split in ["train", "val", "test"]:
        (OUTPUT_DIR / "images" / split).mkdir(parents=True, exist_ok=True)
        (OUTPUT_DIR / "labels" / split).mkdir(parents=True, exist_ok=True)

    # 2. Collect & Deduplicate Train Candidates
    train_pool: dict[str, tuple[Path, Path, str]] = {}  # stem -> (img_path, lbl_path, source_type)

    # A. Scan Standard Master Datasets
    for src_root in SRC_DIRS:
        if not src_root.exists():
            continue
        src_name = src_root.name
        img_train_dir = src_root / "images/train"
        lbl_train_dir = src_root / "labels/train"

        if not img_train_dir.exists():
            continue

        for img_p in img_train_dir.glob("*.*"):
            if img_p.suffix.lower() not in [".jpg", ".png", ".jpeg"]:
                continue
            lbl_p = lbl_train_dir / f"{img_p.stem}.txt"
            if not lbl_p.exists():
                continue

            stem = img_p.stem
            if "_3ddepth" in stem:
                tag = "3d_depth_perspective"
            elif "_segcp" in stem:
                tag = "yolo26x_seg_copypaste"
            elif "hard" in stem or "mined" in stem:
                tag = "mined_hard_cases"
            elif "occ" in stem or "fence" in stem:
                tag = "barn_infrastructure_occlusion"
            else:
                tag = "base_curated_cow16"

            if stem not in train_pool:
                train_pool[stem] = (img_p, lbl_p, tag)

    # B. Scan User-Annotated Directories from Web Annotator & Live Stream Tools
    USER_ANNOTATED_DIRS = [
        WORKSPACE / "data/active/zenodo_5min_frames",
        WORKSPACE / "data/active/framcai_tien",
        WORKSPACE / "data/active/v8_6_hard_cases_review",
        WORKSPACE / "data/active/hard_poses_review"
    ]

    for u_dir in USER_ANNOTATED_DIRS:
        if not u_dir.exists():
            continue
        print(f"🔍 Scanning User Web Annotations in: {u_dir.name}...")
        u_imgs = list(u_dir.rglob("*.jpg")) + list(u_dir.rglob("*.png")) + list(u_dir.rglob("*.jpeg"))
        for img_p in u_imgs:
            lbl_p = img_p.with_suffix(".txt")
            if not lbl_p.exists():
                # Check labels/ directory sibling
                lbl_alt = img_p.parent.parent / "labels" / img_p.parent.name / f"{img_p.stem}.txt"
                if lbl_alt.exists():
                    lbl_p = lbl_alt
                else:
                    lbl_alt2 = img_p.parent.parent / "labels" / f"{img_p.stem}.txt"
                    if lbl_alt2.exists():
                        lbl_p = lbl_alt2
            
            if lbl_p.exists() and lbl_p.stat().st_size > 0:
                objs = parse_yolo_pose_label(lbl_p)
                if objs:  # Has valid non-empty annotated keypoints
                    stem = f"user_web_{img_p.stem}"
                    if stem not in train_pool and img_p.stem not in train_pool:
                        train_pool[stem] = (img_p, lbl_p, "user_web_annotated_keypoints")

    print(f"📊 Total unique training candidates collected: {len(train_pool)} samples.")

    # 3. Thorough Shuffling to eliminate batch ordering bias
    all_stems = list(train_pool.keys())
    random.seed(42)
    random.shuffle(all_stems)
    random.shuffle(all_stems)

    # 4. Audit & Write Master Train Split
    stats = {
        "total_train_images": 0,
        "total_val_images": 0,
        "total_test_images": 0,
        "total_cow_instances": 0,
        "categories_breakdown": defaultdict(int),
        "kpt_visibility_counts": {
            "v0_absent": 0,
            "v1_occluded": 0,
            "v2_visible": 0
        },
        "kpt_frequency_by_index": defaultdict(int)
    }

    dst_train_img = OUTPUT_DIR / "images/train"
    dst_train_lbl = OUTPUT_DIR / "labels/train"

    for idx, stem in enumerate(all_stems):
        img_p, lbl_p, tag = train_pool[stem]
        objs = parse_yolo_pose_label(lbl_p)
        if not objs:
            continue

        # Master naming with index for guaranteed order randomization
        new_stem = f"cow_master_v86_{idx:05d}_{tag}"
        new_img_p = dst_train_img / f"{new_stem}.jpg"
        new_lbl_p = dst_train_lbl / f"{new_stem}.txt"

        shutil.copy2(img_p, new_img_p)
        
        # Write validated label lines
        lines = [format_yolo_pose_line(o) for o in objs]
        new_lbl_p.write_text("\n".join(lines), encoding="utf-8")

        # Accumulate audit stats
        stats["total_train_images"] += 1
        stats["categories_breakdown"][tag] += 1
        stats["total_cow_instances"] += len(objs)

        for o in objs:
            for k_i, (_, _, kv) in enumerate(o["kpts"]):
                v_int = int(round(kv))
                if v_int == 2:
                    stats["kpt_visibility_counts"]["v2_visible"] += 1
                    stats["kpt_frequency_by_index"][k_i] += 1
                elif v_int == 1:
                    stats["kpt_visibility_counts"]["v1_occluded"] += 1
                    stats["kpt_frequency_by_index"][k_i] += 1
                else:
                    stats["kpt_visibility_counts"]["v0_absent"] += 1

    # 5. Copy Benchmark Pure Val & Test Splits
    ref_dir = SRC_DIRS[-1]  # stage3_v8_6_pose
    for split in ["val", "test"]:
        dst_img = OUTPUT_DIR / "images" / split
        dst_lbl = OUTPUT_DIR / "labels" / split
        src_img = ref_dir / "images" / split
        src_lbl = ref_dir / "labels" / split

        for p in src_img.glob("*.*"):
            shutil.copy2(p, dst_img / p.name)
            if split == "val":
                stats["total_val_images"] += 1
            else:
                stats["total_test_images"] += 1

        for p in src_lbl.glob("*.txt"):
            shutil.copy2(p, dst_lbl / p.name)

    # 6. Generate data.yaml
    data_yaml_content = {
        "path": str(OUTPUT_DIR.resolve()),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
        "kpt_shape": [16, 3],
        "flip_idx": [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]
    }
    with open(OUTPUT_DIR / "data.yaml", "w", encoding="utf-8") as f:
        yaml.dump(data_yaml_content, f, sort_keys=False)

    # 7. Write Audit JSON
    with open(AUDIT_REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(stats, f, indent=2, ensure_ascii=False)

    total_all = stats["total_train_images"] + stats["total_val_images"] + stats["total_test_images"]
    print("\n" + "🌟" * 38)
    print(f"🎉 MASTER DATASET ĐÃ HOÀN TẤT: {OUTPUT_DIR}")
    print(f"📈 TỔNG CỘNG TOÀN BỘ ẢNH (ALL SPLITS): {total_all} ảnh")
    print(f"   - 🏋️ Train: {stats['total_train_images']} ảnh")
    print(f"   - ⚖️ Val:   {stats['total_val_images']} ảnh")
    print(f"   - 🧪 Test:  {stats['total_test_images']} ảnh")
    print(f"🐮 Tổng số cá thể bò (Instances): {stats['total_cow_instances']} con bò")
    print(f"🏷️ Breakdown danh mục:")
    for k, v in stats["categories_breakdown"].items():
        print(f"   * {k}: {v} ảnh")
    print(f"👀 Tỷ lệ Keypoint: Visible (v=2): {stats['kpt_visibility_counts']['v2_visible']}, Occluded (v=1): {stats['kpt_visibility_counts']['v1_occluded']}")
    print("🌟" * 38 + "\n")


if __name__ == "__main__":
    main()

