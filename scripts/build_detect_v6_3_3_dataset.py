"""Build Master Detection Dataset v6.3.3.

Integrates v6.3.2 dataset (43,461 images) with newly added Cow-Zeroshot dataset (4,366 images).
- Deduplicates images across splits to prevent train-val data leakage.
- Prefixes `zeroshot_` to all incoming files to guarantee zero filename collisions.
- Preserves 100% single-class `0: cow` compatibility.
- Uses NTFS hardlinks on drive D: for 0 extra disk space on existing files.
"""

from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import hashlib
import os
import shutil
import time
from pathlib import Path
from collections import defaultdict


def link_or_copy(src: Path, dst: Path) -> None:
    if dst.exists():
        return
    try:
        os.link(src, dst)
    except Exception:
        shutil.copy2(src, dst)


def build_v6_3_3_dataset() -> None:
    root = Path(__file__).resolve().parent.parent
    v632_dir = root / "data" / "active" / "detect_v6_3_2_yolo26m"
    zeroshot_dir = Path(r"C:\Users\ADMIN\Downloads\cow-zeroshot.v3i.yolo26")
    backup_sources_dir = root / "data" / "sources" / "cow_zeroshot"
    out_dir = root / "data" / "active" / "detect_v6_3_3_yolo26m"

    out_dir.mkdir(parents=True, exist_ok=True)
    for split in ["train", "val", "test"]:
        (out_dir / "images" / split).mkdir(parents=True, exist_ok=True)
        (out_dir / "labels" / split).mkdir(parents=True, exist_ok=True)

    print("=" * 72)
    print(" 🐮 XÂY DỰNG TẬP DỮ LIỆU COW DETECTION v6.3.3 (v6.3.2 + COW-ZEROSHOT)")
    print("=" * 72)

    t0 = time.time()
    counts = {"train": 0, "val": 0, "test": 0}
    zs_counts = {"train": 0, "val": 0, "test": 0}
    seen_hashes = {}  # hash -> split

    # 1. Integrate v6.3.2 Base Dataset
    print("\n📦 [1/2] Đồng bộ tập dữ liệu nền tảng v6.3.2...")
    for split in ["train", "val", "test"]:
        src_img_dir = v632_dir / "images" / split
        src_lbl_dir = v632_dir / "labels" / split
        dst_img_dir = out_dir / "images" / split
        dst_lbl_dir = out_dir / "labels" / split

        if not src_img_dir.exists():
            continue

        imgs = list(src_img_dir.glob("*.*"))
        print(f"   -> Đang liên kết {split:5s}: {len(imgs):,} ảnh...")
        for img_p in imgs:
            lbl_p = src_lbl_dir / f"{img_p.stem}.txt"
            link_or_copy(img_p, dst_img_dir / img_p.name)
            if lbl_p.exists():
                link_or_copy(lbl_p, dst_lbl_dir / lbl_p.name)
            counts[split] += 1

            # Track hash
            sz = img_p.stat().st_size
            with open(img_p, "rb") as fp:
                h = hashlib.md5(f"{sz}".encode() + fp.read(8192)).hexdigest()
            seen_hashes[h] = split

    # 2. Integrate & Deduplicate Cow-Zeroshot Dataset
    print("\n📦 [2/2] Bổ sung dữ liệu Cow-Zeroshot mới (Kiểm tra chống trùng & rò rỉ)...")
    split_map = {
        "train": "train",
        "valid": "val",
        "test": "test",
    }

    skipped_dups = 0
    total_zs_boxes = 0

    for zs_split, target_split in split_map.items():
        z_img_dir = zeroshot_dir / zs_split / "images"
        z_lbl_dir = zeroshot_dir / zs_split / "labels"
        dst_img_dir = out_dir / "images" / target_split
        dst_lbl_dir = out_dir / "labels" / target_split

        if not z_img_dir.exists():
            continue

        z_imgs = list(z_img_dir.glob("*.*"))
        print(f"   -> Đang xử lý Zeroshot {zs_split} -> {target_split}: {len(z_imgs):,} ảnh...")

        for img_p in z_imgs:
            lbl_p = z_lbl_dir / f"{img_p.stem}.txt"
            
            # Check duplicate hash
            sz = img_p.stat().st_size
            with open(img_p, "rb") as fp:
                h = hashlib.md5(f"{sz}".encode() + fp.read(8192)).hexdigest()
            
            if h in seen_hashes:
                skipped_dups += 1
                continue
            seen_hashes[h] = target_split

            new_img_name = f"zeroshot_{img_p.name}"
            new_lbl_name = f"zeroshot_{img_p.stem}.txt"

            # Copy image from C: Downloads to D: dataset
            shutil.copy2(img_p, dst_img_dir / new_img_name)

            # Copy and verify label
            if lbl_p.exists():
                raw_text = lbl_p.read_text(encoding="utf-8").strip()
                valid_lines = []
                for line in raw_text.splitlines():
                    parts = line.strip().split()
                    if len(parts) >= 5:
                        valid_lines.append(f"0 {parts[1]} {parts[2]} {parts[3]} {parts[4]}")
                        total_zs_boxes += 1
                (dst_lbl_dir / new_lbl_name).write_text("\n".join(valid_lines) + ("\n" if valid_lines else ""), encoding="utf-8")
            else:
                (dst_lbl_dir / new_lbl_name).write_text("", encoding="utf-8")

            counts[target_split] += 1
            zs_counts[target_split] += 1

    # 3. Create data.yaml for v6.3.3
    yaml_content = f"""# Master Cow Detection Dataset v6.3.3 (v6.3.2 + Cow-Zeroshot)
path: {out_dir.as_posix()}
train: images/train
val: images/val
test: images/test

# Classes
names:
  0: cow
"""
    yaml_path = out_dir / "data.yaml"
    yaml_path.write_text(yaml_content, encoding="utf-8")

    elapsed = time.time() - t0
    print("\n" + "=" * 72)
    print(" 🎉 XÂY DỰNG TẬP DỮ LIỆU v6.3.3 HOÀN TẤT THÀNH CÔNG!")
    print("=" * 72)
    print(f"-> Thời gian thực hiện   : {elapsed:.2f} giây")
    print(f"-> Thư mục dataset       : {out_dir}")
    print(f"-> File cấu hình         : {yaml_path}")
    print(f"-> Ảnh nạp từ Zeroshot   : {sum(zs_counts.values()):,} ảnh (bỏ qua trùng: {skipped_dups})")
    print(f"-> Số box Zeroshot nạp   : {total_zs_boxes:,} boxes bò")
    print(f"-> Tổng ảnh Train v6.3.3 : {counts['train']:,}")
    print(f"-> Tổng ảnh Val v6.3.3   : {counts['val']:,}")
    print(f"-> Tổng ảnh Test v6.3.3  : {counts['test']:,}")
    print(f"-> Tổng toàn bộ ảnh      : {sum(counts.values()):,} ảnh")
    print("=" * 72)


if __name__ == "__main__":
    build_v6_3_3_dataset()
