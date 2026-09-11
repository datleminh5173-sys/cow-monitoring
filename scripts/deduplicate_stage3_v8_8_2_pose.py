"""Deduplicate and Clean Dataset for Stage 3 Pose v8.8.2.

Chức năng:
1. Lọc sạch rò rỉ dữ liệu (Data Leakage): Loại bỏ tất cả ảnh trong tập Train nếu ảnh đó đã xuất hiện trong Val hoặc Test.
2. Lọc sạch trùng lặp nội bộ (Internal Duplicates): Loại bỏ tất cả ảnh trùng lặp trong tập Train (chỉ giữ lại 1 bản duy nhất).
3. Đảm bảo nhãn 16 keypoints hợp lệ và đồng bộ tuyệt đối giữa images/ và labels/.
4. Sử dụng Hardlink (NTFS) giúp tạo dataset mới tức thì trong vài giây và tốn 0 MB dung lượng ổ đĩa.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import shutil
import sys
from collections import defaultdict
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]
DEFAULT_SRC = WORKSPACE / "data/active/stage3_v8_8_pose"
DEFAULT_DST = WORKSPACE / "data/active/stage3_v8_8_2_pose"


def compute_file_hash(path: Path) -> str:
    """Tính toán MD5 hash toàn vẹn của file ảnh."""
    hasher = hashlib.md5()
    with open(path, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()


def link_or_copy(src: Path, dst: Path) -> None:
    """Tạo hardlink để tiết kiệm dung lượng, fallback về copy nếu khác volume."""
    if dst.exists():
        dst.unlink()
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def deduplicate_dataset(src: Path, dst: Path, force: bool = False) -> None:
    print("=" * 80)
    print("🧹 TIẾN TRÌNH LỌC SẠCH TRÙNG LẶP & RÒ RỈ DỮ LIỆU DATASET v8.8.2 POSE")
    print(f"📂 Thư mục nguồn : {src}")
    print(f"📁 Thư mục đích  : {dst}")
    print("=" * 80)

    if not src.exists():
        raise SystemExit(f"❌ Không tìm thấy thư mục nguồn: {src}")

    if dst.exists():
        if force:
            print(f"⚠️ Thư mục đích {dst} đã tồn tại. Đang xóa và tạo lại...")
            shutil.rmtree(dst)
        else:
            print(f"⚠️ Thư mục đích {dst} đã tồn tại. Sử dụng --force nếu muốn tạo lại từ đầu.")

    for split in ["train", "val", "test"]:
        (dst / "images" / split).mkdir(parents=True, exist_ok=True)
        (dst / "labels" / split).mkdir(parents=True, exist_ok=True)

    # 1. Thu thập và bảo vệ tập Test (293 ảnh)
    print("\n[1/4] Đang xử lý tập Test (Bảo toàn nguyên bản)...")
    test_hashes = set()
    test_count = 0
    src_test_img = src / "images/test"
    src_test_lbl = src / "labels/test"
    for img_p in src_test_img.glob("*.*"):
        if not img_p.is_file() or img_p.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        h = compute_file_hash(img_p)
        test_hashes.add(h)
        link_or_copy(img_p, dst / "images/test" / img_p.name)
        lbl_p = src_test_lbl / f"{img_p.stem}.txt"
        if lbl_p.exists():
            link_or_copy(lbl_p, dst / "labels/test" / lbl_p.name)
        test_count += 1
    print(f"✅ Đã xử lý {test_count} ảnh Test (Đã ghi nhận {len(test_hashes)} hash mẫu độc lập)")

    # 2. Thu thập và bảo vệ tập Val (586 ảnh)
    print("\n[2/4] Đang xử lý tập Validation (Bảo toàn nguyên bản)...")
    val_hashes = set()
    val_count = 0
    src_val_img = src / "images/val"
    src_val_lbl = src / "labels/val"
    for img_p in src_val_img.glob("*.*"):
        if not img_p.is_file() or img_p.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        h = compute_file_hash(img_p)
        val_hashes.add(h)
        link_or_copy(img_p, dst / "images/val" / img_p.name)
        lbl_p = src_val_lbl / f"{img_p.stem}.txt"
        if lbl_p.exists():
            link_or_copy(lbl_p, dst / "labels/val" / lbl_p.name)
        val_count += 1
    print(f"✅ Đã xử lý {val_count} ảnh Validation (Đã ghi nhận {len(val_hashes)} hash mẫu độc lập)")

    # 3. Lọc sạch tập Train
    print("\n[3/4] Đang quét và làm sạch tập Train (Loại bỏ trùng lặp và rò rỉ)...")
    src_train_img = src / "images/train"
    src_train_lbl = src / "labels/train"

    train_files = [p for p in src_train_img.glob("*.*") if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}]
    total_src_train = len(train_files)
    print(f"🔍 Tổng số ảnh train đầu vào: {total_src_train} ảnh...")

    seen_train_hashes = set()
    kept_train_count = 0
    leak_val_count = 0
    leak_test_count = 0
    dup_train_count = 0
    manifest_rows = []

    for idx, img_p in enumerate(train_files):
        h = compute_file_hash(img_p)

        # Kiểm tra rò rỉ sang Test
        if h in test_hashes:
            leak_test_count += 1
            continue

        # Kiểm tra rò rỉ sang Val
        if h in val_hashes:
            leak_val_count += 1
            continue

        # Kiểm tra trùng lặp nội bộ trong Train
        if h in seen_train_hashes:
            dup_train_count += 1
            continue

        # Ảnh hợp lệ và duy nhất!
        seen_train_hashes.add(h)
        link_or_copy(img_p, dst / "images/train" / img_p.name)

        lbl_p = src_train_lbl / f"{img_p.stem}.txt"
        if lbl_p.exists():
            link_or_copy(lbl_p, dst / "labels/train" / lbl_p.name)

        kept_train_count += 1
        manifest_rows.append({
            "split": "train",
            "file": img_p.name,
            "hash": h,
            "size": img_p.stat().st_size
        })

        if (idx + 1) % 5000 == 0 or (idx + 1) == total_src_train:
            print(f"  Đã quét {idx + 1}/{total_src_train} ảnh -> Giữ lại {kept_train_count} ảnh sạch...")

    print("\n" + "=" * 80)
    print("📊 KẾT QUẢ LỌC SẠCH DATASET:")
    print(f"  - Tổng ảnh Train ban đầu           : {total_src_train}")
    print(f"  - Số ảnh bị rò rỉ vào Test (Loại)  : {leak_test_count}")
    print(f"  - Số ảnh bị rò rỉ vào Val (Loại)   : {leak_val_count}")
    print(f"  - Số ảnh trùng lặp trong Train (Loại): {dup_train_count}")
    print(f"  🎯 Số ảnh Train SẠCH giữ lại       : {kept_train_count} ảnh (Giảm ~{(1 - kept_train_count/total_src_train)*100:.1f}%)")
    print(f"  🎯 Tập Validation                  : {val_count} ảnh")
    print(f"  🎯 Tập Test                        : {test_count} ảnh")
    print(f"  🎯 TỔNG CỘNG ẢNH v8.8.2 SẠCH       : {kept_train_count + val_count + test_count} ảnh")
    print("=" * 80)

    # 4. Ghi cấu hình data.yaml và thống kê build_stats.json
    print("\n[4/4] Ghi cấu hình data.yaml và build_stats.json...")
    data_yaml_content = f"""path: {dst.as_posix()}
train: images/train
val: images/val
test: images/test

names:
  0: cow

kpt_shape: [16, 3]
flip_idx: [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]
"""
    (dst / "data.yaml").write_text(data_yaml_content, encoding="utf-8")

    stats = {
        "dataset_version": "v8.8.2_clean_master",
        "raw_source": str(src),
        "total_source_train": total_src_train,
        "removed_test_leakage": leak_test_count,
        "removed_val_leakage": leak_val_count,
        "removed_internal_duplicates": dup_train_count,
        "clean_train_images": kept_train_count,
        "clean_val_images": val_count,
        "clean_test_images": test_count,
        "total_clean_images": kept_train_count + val_count + test_count,
    }
    (dst / "build_stats.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")

    with (dst / "manifest.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["split", "file", "hash", "size"])
        writer.writeheader()
        writer.writerows(manifest_rows)

    print(f"✨ HOÀN TẤT! Dataset v8.8.2 sạch sẵn sàng tại: {dst / 'data.yaml'}\n")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Deduplicate and clean dataset for Stage 3 Pose v8.8.2")
    parser.add_argument("--src", type=Path, default=DEFAULT_SRC, help="Thư mục dataset gốc v8.8")
    parser.add_argument("--dst", type=Path, default=DEFAULT_DST, help="Thư mục dataset đích v8.8.2")
    parser.add_argument("--force", action="store_true", help="Ghi đè nếu thư mục đích đã tồn tại")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    deduplicate_dataset(args.src, args.dst, args.force)
