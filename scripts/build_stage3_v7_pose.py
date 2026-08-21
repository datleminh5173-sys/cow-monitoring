"""Build cleaned & unified Stage 3 Pose (16 keypoints) dataset from hard_poses_review and verified pose sources."""

from __future__ import annotations

import hashlib
import json
import os
import random
import shutil
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import yaml


WORKSPACE = Path(__file__).resolve().parents[1]
OUTPUT_DIR = WORKSPACE / "data/active/stage3_v7_pose"

HARD_POSES_DIR = WORKSPACE / "data/active/hard_poses_review"
STAGE3_EXPANDED_DIR = WORKSPACE / "data/active/stage3_expanded"

KEYPOINT_NAMES_16 = [
    "head_top", "neck", "spine",
    "right_front_leg_root", "right_front_knee", "right_front_hoof",
    "left_front_leg_root", "left_front_knee", "left_front_hoof",
    "coccyx",
    "right_hind_leg_root", "right_hind_knee", "right_hind_hoof",
    "left_hind_leg_root", "left_hind_knee", "left_hind_hoof",
]


def sha256_file(path: Path) -> str:
    hasher = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


def line_has_visible_kpts(parts: list[str]) -> bool:
    if len(parts) != 53:
        return False
    # Check visibility tokens (every 3rd token starting at index 7: 7, 10, 13...)
    visibilities = [float(parts[i]) for i in range(7, 53, 3)]
    return any(v > 0 for v in visibilities)


def validate_yolo_pose_label(label_path: Path) -> bool:
    if not label_path.exists() or label_path.stat().st_size == 0:
        return False
    try:
        lines = [l.strip() for l in label_path.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
        if not lines:
            return False
        valid_lines = 0
        for line in lines:
            parts = line.split()
            if line_has_visible_kpts(parts):
                valid_lines += 1
        return valid_lines > 0
    except Exception:
        return False


def collect_hard_poses() -> list[tuple[Path, Path, str]]:
    samples = []
    splits = ["bo_dung_doc", "bo_nam", "tu_the_phuc_tap_occluded"]
    for split in splits:
        img_dir = HARD_POSES_DIR / "images" / split
        lbl_dir = HARD_POSES_DIR / "labels" / split
        if not img_dir.exists() or not lbl_dir.exists():
            continue
        for img_path in img_dir.glob("*.*"):
            if img_path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".bmp", ".webp"}:
                continue
            lbl_path = lbl_dir / f"{img_path.stem}.txt"
            if validate_yolo_pose_label(lbl_path):
                samples.append((img_path, lbl_path, f"hard_poses_{split}"))
    return samples


def collect_stage3_expanded() -> list[tuple[Path, Path, str]]:
    samples = []
    for split in ["train", "val", "test"]:
        img_dir = STAGE3_EXPANDED_DIR / "images" / split
        lbl_dir = STAGE3_EXPANDED_DIR / "labels" / split
        if not img_dir.exists() or not lbl_dir.exists():
            continue
        for img_path in img_dir.glob("*.*"):
            if img_path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".bmp", ".webp"}:
                continue
            lbl_path = lbl_dir / f"{img_path.stem}.txt"
            if validate_yolo_pose_label(lbl_path):
                samples.append((img_path, lbl_path, "stage3_expanded"))
    return samples


STAGE1_V7_DIR = WORKSPACE / "data/active/stage1_v7"


def collect_stage1_v7_poses() -> list[tuple[Path, Path, str]]:
    samples = []
    for split in ["train", "val", "test"]:
        img_dir = STAGE1_V7_DIR / "images" / split
        lbl_dir = STAGE1_V7_DIR / "labels" / split
        if not img_dir.exists() or not lbl_dir.exists():
            continue
        for img_path in img_dir.glob("*.*"):
            if img_path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".bmp", ".webp"}:
                continue
            lbl_path = lbl_dir / f"{img_path.stem}.txt"
            if validate_yolo_pose_label(lbl_path):
                samples.append((img_path, lbl_path, f"stage1_v7_{split}"))
    return samples


def main():
    print("=======================================================================")
    print("      GOM VÀ CHUẨN HÓA BỘ DỮ LIỆU HUẤN LUYỆN POSE STAGE 3 V7 (16 KPTS)")
    print("=======================================================================")

    hard_samples = collect_hard_poses()
    v7_samples = collect_stage1_v7_poses()
    expanded_samples = collect_stage3_expanded()

    print(f"-> Thu thập từ hard_poses_review (bạn đã chấm): {len(hard_samples)} mẫu ảnh hợp lệ.")
    print(f"-> Thu thập từ stage1_v7 (bạn đã chấm): {len(v7_samples)} mẫu ảnh hợp lệ.")
    print(f"-> Thu thập từ stage3_expanded: {len(expanded_samples)} mẫu ảnh hợp lệ.")

    all_raw = hard_samples + v7_samples + expanded_samples
    if not all_raw:
        print("❌ Lỗi: Không tìm thấy mẫu pose 16 keypoints hợp lệ nào!")
        sys.exit(1)

    # Deduplicate by SHA256 hash of image
    hashes = set()
    unique_samples = []
    for img_path, lbl_path, source_tag in all_raw:
        h = sha256_file(img_path)
        if h not in hashes:
            hashes.add(h)
            unique_samples.append((img_path, lbl_path, source_tag, h))

    print(f"-> Tổng số mẫu không trùng lặp (SHA256): {len(unique_samples)} mẫu.")

    # Shuffle with fixed seed for reproducibility
    random.seed(42)
    random.shuffle(unique_samples)

    # Split: 80% train, 20% val
    val_count = int(len(unique_samples) * 0.20)
    val_samples = unique_samples[:val_count]
    train_samples = unique_samples[val_count:]

    # Prepare output directories
    if OUTPUT_DIR.exists():
        shutil.rmtree(OUTPUT_DIR, ignore_errors=True)

    (OUTPUT_DIR / "images/train").mkdir(parents=True, exist_ok=True)
    (OUTPUT_DIR / "images/val").mkdir(parents=True, exist_ok=True)
    (OUTPUT_DIR / "labels/train").mkdir(parents=True, exist_ok=True)
    (OUTPUT_DIR / "labels/val").mkdir(parents=True, exist_ok=True)

    manifest = {"train": [], "val": []}

    def copy_set(sample_list, split_name):
        for idx, (img_path, lbl_path, source_tag, h) in enumerate(sample_list):
            new_name = f"cow16_{split_name}_{idx:05d}_{h[:8]}"
            ext = img_path.suffix.lower()
            dst_img = OUTPUT_DIR / f"images/{split_name}" / f"{new_name}{ext}"
            dst_lbl = OUTPUT_DIR / f"labels/{split_name}" / f"{new_name}.txt"

            shutil.copy2(img_path, dst_img)
            # Filter out comment lines and lines without visible keypoints
            clean_lines = [
                line.strip()
                for line in lbl_path.read_text(encoding="utf-8").splitlines()
                if line.strip() and not line.strip().startswith("#") and line_has_visible_kpts(line.strip().split())
            ]
            dst_lbl.write_text("\n".join(clean_lines) + "\n", encoding="utf-8")

            manifest[split_name].append({
                "original_img": img_path.as_posix(),
                "new_img": dst_img.as_posix(),
                "source": source_tag,
                "sha256": h
            })

    copy_set(train_samples, "train")
    copy_set(val_samples, "val")

    # Generate data.yaml
    data_yaml_content = {
        "path": OUTPUT_DIR.as_posix(),
        "train": "images/train",
        "val": "images/val",
        "names": {0: "cow"},
        "kpt_shape": [16, 3]
    }

    yaml_path = OUTPUT_DIR / "data.yaml"
    with yaml_path.open("w", encoding="utf-8") as f:
        yaml.dump(data_yaml_content, f, sort_keys=False)

    manifest_path = OUTPUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps({
        "total_unique": len(unique_samples),
        "train_count": len(train_samples),
        "val_count": len(val_samples),
        "hard_poses_count": len(hard_samples),
        "stage1_v7_poses_count": len(v7_samples),
        "expanded_count": len(expanded_samples),
        "kpt_names": KEYPOINT_NAMES_16,
        "manifest": manifest
    }, indent=2), encoding="utf-8")

    print("\n=======================================================================")
    print(f"✅ ĐÃ TẠO THÀNH CÔNG BỘ DỮ LIỆU CHUẨN STAGE 3 POSE V7!")
    print(f"📍 Thư mục bộ dữ liệu: {OUTPUT_DIR}")
    print(f"📄 Tệp cấu hình: {yaml_path}")
    print(f"📊 Phân chia: Train = {len(train_samples)} ảnh | Val = {len(val_samples)} ảnh")
    print("=======================================================================\n")


if __name__ == "__main__":
    main()

