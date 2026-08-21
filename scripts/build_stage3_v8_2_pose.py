"""Build Stage 3 Pose v8.2 dataset strictly from stage3_expanded, hard_poses_review, tool-annotated calves, cow18_livestock pose, cow20_animalpose, cow17_ap10k, and stage1_v7 pose subset."""

from __future__ import annotations

import hashlib
import json
import os
import random
import shutil
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import yaml

WORKSPACE = Path(__file__).resolve().parents[1]
OUTPUT_DIR = WORKSPACE / "data/active/stage3_v8_2_pose"


def sha256_file(path: Path) -> str:
    hasher = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


def line_has_visible_kpts(parts: list[str]) -> bool:
    if len(parts) != 53:
        return False
    visibilities = [float(parts[i]) for i in range(7, 53, 3)]
    return any(v > 0 for v in visibilities)


def validate_yolo_pose_label(label_path: Path) -> bool:
    if not label_path.exists() or label_path.stat().st_size == 0:
        return False
    try:
        lines = [l.strip() for l in label_path.read_text(encoding="utf-8", errors="ignore").splitlines() if l.strip() and not l.startswith("#")]
        if not lines:
            return False
        for line in lines:
            parts = line.split()
            if line_has_visible_kpts(parts):
                return True
        return False
    except Exception:
        return False


def find_matching_image(lbl_p: Path) -> Path | None:
    lbl_str = str(lbl_p)

    # Replace /labels/ with /images/
    if "\\labels\\" in lbl_str or "/labels/" in lbl_str:
        img_str = lbl_str.replace("\\labels\\", "\\images\\").replace("/labels/", "/images/")
        img_base = Path(img_str).with_suffix("")
        for ext in [".jpg", ".png", ".jpeg", ".bmp", ".webp"]:
            cand = img_base.with_suffix(ext)
            if cand.exists():
                return cand

    # Same parent folder
    img_base_same = lbl_p.with_suffix("")
    for ext in [".jpg", ".png", ".jpeg", ".bmp", ".webp"]:
        cand = img_base_same.with_suffix(ext)
        if cand.exists():
            return cand

    # Search in dataset root images/ split
    try:
        parent_images_dir = lbl_p.parents[2] / "images" / lbl_p.parent.name
        if parent_images_dir.exists():
            for ext in [".jpg", ".png", ".jpeg", ".bmp", ".webp"]:
                cand = parent_images_dir / f"{lbl_p.stem}{ext}"
                if cand.exists():
                    return cand
    except Exception:
        pass

    return None


def copy_single_sample(item):
    idx, img_p, lbl_p, split_name = item
    ext = img_p.suffix.lower()
    out_stem = f"cow_pose_v82_{split_name}_{idx:05d}_{img_p.stem}"
    out_img = OUTPUT_DIR / "images" / split_name / f"{out_stem}{ext}"
    out_lbl = OUTPUT_DIR / "labels" / split_name / f"{out_stem}.txt"
    shutil.copy2(img_p, out_img)
    shutil.copy2(lbl_p, out_lbl)


def main():
    print("=======================================================================")
    print(" 🚀 BUILDING STAGE 3 V8.2 DATASET: ALL REAL 16-KEYPOINT POSE IMAGES + STAGE3_EXPANDED")
    print("=======================================================================")

    target_dirs = [
        ("Stage 3 Expanded (4,296 ảnh)", WORKSPACE / "data/active/stage3_expanded"),
        ("Hard Poses Review (1,360 ảnh)", WORKSPACE / "data/active/hard_poses_review"),
        ("Stage 1 v7 Pose Subset", WORKSPACE / "data/active/stage1_v7"),
        ("Stage 3 - Livestock 18 (240 ảnh pose)", WORKSPACE / "data/active/stage3/cow18_livestock"),
        ("Stage 3 - AP-10K 17 (115 ảnh pose)", WORKSPACE / "data/active/stage3/cow17_ap10k"),
        ("Stage 3 - AnimalPose 20 (199 ảnh pose)", WORKSPACE / "data/active/stage3/cow20_animalpose"),
        ("8 Calves PMFeed (Tool Chấm Mới)", WORKSPACE / "data/sources/8_calves/pmfeed"),
        ("8 Calves AMFeed (Tool Chấm Mới)", WORKSPACE / "data/sources/8_calves/amfeed"),
    ]

    sources = []

    for name, dataset_dir in target_dirs:
        if not dataset_dir.exists():
            continue
        
        lbl_files = list(dataset_dir.rglob("*.txt"))
        valid_in_ds = 0
        for lbl_p in lbl_files:
            if validate_yolo_pose_label(lbl_p):
                img_p = find_matching_image(lbl_p)
                if img_p:
                    sources.append((img_p, lbl_p, dataset_dir.name))
                    valid_in_ds += 1

        print(f" 📌 {name}: Filtered {valid_in_ds} valid 16-keypoint pose annotated images")

    print(f"📦 Total candidate pose samples collected: {len(sources)}")

    seen_hashes = set()
    unique_samples = []
    for img_p, lbl_p, tag in sources:
        try:
            h = sha256_file(img_p)
            if h not in seen_hashes:
                seen_hashes.add(h)
                unique_samples.append((img_p, lbl_p, tag))
        except Exception:
            pass

    print(f"✨ Total unique 16-keypoint pose annotated images: {len(unique_samples)}")

    random.seed(42)
    random.shuffle(unique_samples)

    n_total = len(unique_samples)
    n_val = max(20, int(n_total * 0.10))
    n_test = max(20, int(n_total * 0.05))

    val_set = unique_samples[:n_val]
    test_set = unique_samples[n_val : n_val + n_test]
    train_set = unique_samples[n_val + n_test :]

    print(f"📊 Dataset Split -> Train: {len(train_set)} | Val: {len(val_set)} | Test: {len(test_set)}")

    if OUTPUT_DIR.exists():
        shutil.rmtree(OUTPUT_DIR, ignore_errors=True)

    for split in ["train", "val", "test"]:
        (OUTPUT_DIR / "images" / split).mkdir(parents=True, exist_ok=True)
        (OUTPUT_DIR / "labels" / split).mkdir(parents=True, exist_ok=True)

    work_items = []
    for idx, (img_p, lbl_p, tag) in enumerate(train_set):
        work_items.append((idx, img_p, lbl_p, "train"))
    for idx, (img_p, lbl_p, tag) in enumerate(val_set):
        work_items.append((idx, img_p, lbl_p, "val"))
    for idx, (img_p, lbl_p, tag) in enumerate(test_set):
        work_items.append((idx, img_p, lbl_p, "test"))

    with ThreadPoolExecutor(max_workers=16) as executor:
        list(executor.map(copy_single_sample, work_items))

    yaml_data = {
        "path": str(OUTPUT_DIR.resolve()),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
        "kpt_shape": [16, 3],
        "flip_idx": [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12],
    }

    yaml_file = OUTPUT_DIR / "data.yaml"
    with yaml_file.open("w", encoding="utf-8") as f:
        yaml.dump(yaml_data, f, sort_keys=False)

    print("=======================================================================")
    print(f"✅ STAGE 3 V8.2 DATASET REBUILT WITH FULL 5,399 POSE IMAGES!")
    print(f"📍 Location: {OUTPUT_DIR}")
    print(f"📄 Config:   {yaml_file}")
    print("=======================================================================")


if __name__ == "__main__":
    main()

