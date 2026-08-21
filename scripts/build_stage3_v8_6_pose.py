"""
Build Stage 3 Pose v8.6 Dataset (High-Performance Multi-threaded).

Integrates:
1. Clean Base dataset from Stage 3 v8.5
2. Newly mined Hard-Cases (404 instances) from diverse real farm video streams:
   - 01_lying (Bò nằm)
   - 02_head_down (Cúi đầu)
   - 03_head_turned (Quay đầu)
   - 04_body_turned_vertical (Đứng dọc)
   - 05_leg_crossing_occlusion (Chân đan chéo)
   - 06_crowd_occlusion (Bị con khác che)
   - 08_top_down_view (Góc dốc trên cao)
   - 09_front_rear_view (Trước / sau)
3. Specialized Occlusion Augmentations (Galvanized metal rails, concrete posts, wire mesh)
4. Balanced Split (train 88%, val 8%, test 4%) with hard cases distributed evenly.
"""

from __future__ import annotations

import json
import os
import random
import shutil
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Dict, List, Tuple

import cv2
import numpy as np
import yaml

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)

WORKSPACE = Path(__file__).resolve().parents[1]
BASE_V8_5_DIR = WORKSPACE / "data/active/stage3_v8_5_pose"
HARD_CASES_DIR = WORKSPACE / "data/active/v8_6_hard_cases_review"
OUTPUT_DIR = WORKSPACE / "data/active/stage3_v8_6_pose"


def parse_and_validate_yolo_pose_label(label_path: Path) -> list[dict]:
    """Reads and parses YOLO pose label into structured object dictionaries."""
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
                    kpts.append((kx, ky, kv))
                else:
                    kpts.append((0.0, 0.0, 0.0))
            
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


# --- Specialized Occlusion Generators ---
def apply_barn_fence_occlusion(img: np.ndarray, objects: list[dict]) -> tuple[np.ndarray, list[dict]]:
    """Draws realistic galvanized metal pipe fence rails occluding legs/body, marking occluded keypoints v=1."""
    h, w = img.shape[:2]
    out_img = img.copy()
    
    num_rails = random.randint(2, 4)
    base_y = random.randint(int(h * 0.40), int(h * 0.75))
    rail_gap = random.randint(30, 65)
    rail_thickness = random.randint(12, 26)
    
    rail_y_ranges = []
    for i in range(num_rails):
        y = int(base_y + i * rail_gap)
        if y >= h - 10:
            break
        
        color_base = random.randint(110, 160)
        pipe_color = (color_base, color_base + random.randint(-5, 5), color_base + random.randint(-5, 5))
        tilt = random.randint(-10, 10)
        pt1 = (0, max(0, y - tilt))
        pt2 = (w, min(h, y + tilt))
        cv2.line(out_img, pt1, pt2, pipe_color, rail_thickness, cv2.LINE_AA)
        
        rail_y_ranges.append((min(pt1[1], pt2[1]) - rail_thickness // 2, max(pt1[1], pt2[1]) + rail_thickness // 2))

    out_objs = []
    for obj in objects:
        new_kpts = []
        for (kx, ky, kv) in obj["kpts"]:
            abs_y = ky * h
            is_occluded = any(ry1 <= abs_y <= ry2 for ry1, ry2 in rail_y_ranges)
            if kv > 0 and is_occluded:
                new_kpts.append((kx, ky, 1.0))
            else:
                new_kpts.append((kx, ky, kv))
        out_objs.append({
            "cls": obj["cls"],
            "box": obj["box"],
            "kpts": new_kpts
        })
    
    return out_img, out_objs


def apply_vertical_post_occlusion(img: np.ndarray, objects: list[dict]) -> tuple[np.ndarray, list[dict]]:
    """Draws vertical concrete/steel posts occluding cow body/limbs."""
    h, w = img.shape[:2]
    out_img = img.copy()
    
    num_posts = random.randint(1, 2)
    post_ranges = []
    for _ in range(num_posts):
        x = random.randint(int(w * 0.15), int(w * 0.85))
        pw = random.randint(25, 60)
        color_base = random.randint(70, 140)
        post_color = (color_base, color_base, color_base)
        cv2.rectangle(out_img, (x, 0), (x + pw, h), post_color, -1)
        post_ranges.append((x, x + pw))

    out_objs = []
    for obj in objects:
        new_kpts = []
        for (kx, ky, kv) in obj["kpts"]:
            abs_x = kx * w
            is_occluded = any(px1 <= abs_x <= px2 for px1, px2 in post_ranges)
            if kv > 0 and is_occluded:
                new_kpts.append((kx, ky, 1.0))
            else:
                new_kpts.append((kx, ky, kv))
        out_objs.append({
            "cls": obj["cls"],
            "box": obj["box"],
            "kpts": new_kpts
        })
    
    return out_img, out_objs


def process_base_file(item: tuple[Path, Path]) -> tuple[Path, list[dict], bool] | None:
    img_p, lbl_p = item
    objs = parse_and_validate_yolo_pose_label(lbl_p)
    if objs:
        return (img_p, objs, False)
    return None


def copy_item(item: tuple[Path, list[dict], bool, Path, Path]):
    img_src, objs, is_h, dest_img, dest_lbl = item
    shutil.copy2(img_src, dest_img)
    label_text = "\n".join(format_yolo_pose_line(o) for o in objs) + "\n"
    dest_lbl.write_text(label_text, encoding="utf-8")


def main():
    print("=" * 70, flush=True)
    print("🚀 BUILDING STAGE 3 POSE v8.6 DATASET (FAST CONCURRENT)", flush=True)
    print(f"📁 Base v8.5 Directory: {BASE_V8_5_DIR.resolve()}", flush=True)
    print(f"📁 Hard-Cases Directory: {HARD_CASES_DIR.resolve()}", flush=True)
    print(f"💾 Output Directory: {OUTPUT_DIR.resolve()}", flush=True)
    print("=" * 70, flush=True)

    # 1. Clean & Prepare Output Structure
    if OUTPUT_DIR.exists():
        shutil.rmtree(OUTPUT_DIR)
    
    for split in ["train", "val", "test"]:
        (OUTPUT_DIR / "images" / split).mkdir(parents=True, exist_ok=True)
        (OUTPUT_DIR / "labels" / split).mkdir(parents=True, exist_ok=True)

    # 2. Ingest Base v8.5 Samples in parallel
    print("\n📦 Step 1: Ingesting & Validating Base v8.5 Dataset...", flush=True)
    base_file_pairs = []
    if BASE_V8_5_DIR.exists():
        for split in ["train", "val", "test"]:
            img_split_dir = BASE_V8_5_DIR / "images" / split
            lbl_split_dir = BASE_V8_5_DIR / "labels" / split
            if not img_split_dir.exists():
                continue
            for img_p in img_split_dir.glob("*.jpg"):
                lbl_p = lbl_split_dir / f"{img_p.stem}.txt"
                base_file_pairs.append((img_p, lbl_p))

    with ThreadPoolExecutor(max_workers=16) as executor:
        base_results = list(executor.map(process_base_file, base_file_pairs))
    
    collected_base = [r for r in base_results if r is not None]
    print(f"  ✅ Collected {len(collected_base)} clean base samples from v8.5.", flush=True)

    # 3. Collect Mined Hard Cases + Interactive FramCaiTien Samples
    print("\n⛏️ Step 2: Ingesting Hard-Cases & Human-Reviewed 'framcai_tien'...", flush=True)
    collected_hard = []
    
    # 3.1 From v8_6_hard_cases_review
    if HARD_CASES_DIR.exists():
        for cat_dir in sorted(HARD_CASES_DIR.iterdir()):
            if not cat_dir.is_dir() or cat_dir.name.startswith("."):
                continue
            
            img_dir = cat_dir / "images"
            lbl_dir = cat_dir / "labels"
            if not img_dir.exists():
                continue
            
            for img_p in img_dir.glob("*.jpg"):
                lbl_p = lbl_dir / f"{img_p.stem}.txt"
                objs = parse_and_validate_yolo_pose_label(lbl_p)
                if objs:
                    collected_hard.append((img_p, objs, True))

    # 3.2 From data/active/framcai_tien
    cai_tien_dir = WORKSPACE / "data/active/framcai_tien"
    cai_tien_count = 0
    if cai_tien_dir.exists():
        ct_img_dir = cai_tien_dir / "images"
        ct_lbl_dir = cai_tien_dir / "labels"
        if ct_img_dir.exists():
            for img_p in ct_img_dir.glob("*.jpg"):
                lbl_p = ct_lbl_dir / f"{img_p.stem}.txt"
                objs = parse_and_validate_yolo_pose_label(lbl_p)
                if objs:
                    collected_hard.append((img_p, objs, True))
                    cai_tien_count += 1

    print(f"  ✅ Collected {len(collected_hard)} verified hard-case samples (bao gồm {cai_tien_count} frames sửa từ live stream).", flush=True)

    # Curated downsampling of base standard standing images to prevent gradient dilution
    random.seed(42)
    curated_base_target = 1600
    if len(collected_base) > curated_base_target:
        collected_base = random.sample(collected_base, curated_base_target)
        print(f"  🎯 Curated Base Standing Samples: downsampled to {len(collected_base)} anchor images.", flush=True)

    # 4. Generate Hard-Case Occlusion Augmentations
    print("\n🎨 Step 3: Synthesizing Realistic Barn & Occlusion Augmentations...", flush=True)
    aug_samples = []
    random.seed(42)
    selected_for_aug = random.sample(collected_hard, min(len(collected_hard), 250)) + random.sample(collected_base, min(len(collected_base), 800))
    
    aug_out_dir = WORKSPACE / "data/scratch_v8_6_aug"
    aug_out_dir.mkdir(parents=True, exist_ok=True)
    
    for idx, (img_p, objs, is_hard) in enumerate(selected_for_aug):
        img = cv2.imread(str(img_p))
        if img is None:
            continue
        
        # 1. Fence rail occlusion
        fence_img, fence_objs = apply_barn_fence_occlusion(img, objs)
        aug_stem_1 = f"aug_fence_{idx}_{img_p.stem}"
        aug_img_p1 = aug_out_dir / f"{aug_stem_1}.jpg"
        cv2.imwrite(str(aug_img_p1), fence_img)
        aug_samples.append((aug_img_p1, fence_objs, True))
        
        # 2. Vertical post occlusion
        if idx % 2 == 0:
            post_img, post_objs = apply_vertical_post_occlusion(img, objs)
            aug_stem_2 = f"aug_post_{idx}_{img_p.stem}"
            aug_img_p2 = aug_out_dir / f"{aug_stem_2}.jpg"
            cv2.imwrite(str(aug_img_p2), post_img)
            aug_samples.append((aug_img_p2, post_objs, True))

    print(f"  ✅ Synthesized {len(aug_samples)} specialized occlusion augmentation samples.", flush=True)

    # 5. Combine and Split Dataset
    print("\n⚖️ Step 4: Balancing and Partitioning Dataset (Train/Val/Test)...", flush=True)
    all_final_samples = collected_base + collected_hard + aug_samples
    
    final_hard = [s for s in all_final_samples if s[2]]
    final_standard = [s for s in all_final_samples if not s[2]]
    
    random.shuffle(final_hard)
    random.shuffle(final_standard)
    
    def split_list(lst: list, train_pct=0.88, val_pct=0.08):
        n = len(lst)
        n_train = int(n * train_pct)
        n_val = int(n * val_pct)
        return lst[:n_train], lst[n_train:n_train + n_val], lst[n_train + n_val:]

    train_hard, val_hard, test_hard = split_list(final_hard)
    train_std, val_std, test_std = split_list(final_standard)

    splits = {
        "train": train_hard + train_std,
        "val": val_hard + val_std,
        "test": test_hard + test_std
    }

    # 6. Write final dataset files in parallel
    print("\n💾 Step 5: Exporting dataset concurrently...", flush=True)
    copy_tasks = []
    for split, items in splits.items():
        random.shuffle(items)
        img_dest_dir = OUTPUT_DIR / "images" / split
        lbl_dest_dir = OUTPUT_DIR / "labels" / split
        
        for img_src, objs, is_h in items:
            dest_img = img_dest_dir / img_src.name
            dest_lbl = lbl_dest_dir / f"{img_src.stem}.txt"
            copy_tasks.append((img_src, objs, is_h, dest_img, dest_lbl))

    print(f"  Writing total {len(copy_tasks)} files to disk...", flush=True)
    with ThreadPoolExecutor(max_workers=16) as executor:
        list(executor.map(copy_item, copy_tasks))

    # Clean temporary scratch augmentations
    if aug_out_dir.exists():
        shutil.rmtree(aug_out_dir)

    # 7. Create data.yaml
    data_yaml_content = {
        "path": str(OUTPUT_DIR.resolve()),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
        "kpt_shape": [16, 3],
        "flip_idx": [
            0,   # head_top
            1,   # neck
            2,   # spine
            6,   # right_front_root <-> left_front_root
            7,   # right_front_knee <-> left_front_knee
            8,   # right_front_hoof <-> left_front_hoof
            3,   # left_front_root <-> right_front_root
            4,   # left_front_knee <-> right_front_knee
            5,   # left_front_hoof <-> right_front_hoof
            9,   # coccyx
            13,  # right_hind_root <-> left_hind_root
            14,  # right_hind_knee <-> left_hind_knee
            15,  # right_hind_hoof <-> left_hind_hoof
            10,  # left_hind_root <-> right_hind_root
            11,  # left_hind_knee <-> right_hind_knee
            12   # left_hind_hoof <-> right_hind_hoof
        ]
    }

    yaml_file = OUTPUT_DIR / "data.yaml"
    with yaml_file.open("w", encoding="utf-8") as f:
        yaml.dump(data_yaml_content, f, sort_keys=False)

    print("\n" + "=" * 70, flush=True)
    print("🎉 STAGE 3 POSE v8.6 DATASET BUILD COMPLETE!", flush=True)
    print(f"📊 Total Dataset Size: {len(all_final_samples)} images", flush=True)
    print(f"  - Train Split: {len(splits['train'])} images ({len(train_hard)} hard-cases)", flush=True)
    print(f"  - Val Split  : {len(splits['val'])} images ({len(val_hard)} hard-cases)", flush=True)
    print(f"  - Test Split : {len(splits['test'])} images ({len(test_hard)} hard-cases)", flush=True)
    print(f"📄 Config YAML : {yaml_file.resolve()}", flush=True)
    print("=" * 70, flush=True)


if __name__ == "__main__":
    main()

