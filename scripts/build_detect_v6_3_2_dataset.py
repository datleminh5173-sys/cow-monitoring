"""Build Master Detection Dataset v6.3.2.

Integrates v6.3 Curated dataset (35,089 train images) with newly added Bovinos dataset (3,948 train images).
Standardizes all classes to single class `0: cow` (remapping classes 0 & 1 from Bovinos to 0, filtering noise class 2).
Uses fast NTFS hardlinks to consume 0 additional disk space for existing images.
"""

from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import os
import shutil
import time
from pathlib import Path


def link_or_copy(src: Path, dst: Path) -> None:
    """Link file if possible, otherwise copy."""
    if dst.exists():
        return
    try:
        os.link(src, dst)
    except Exception:
        shutil.copy2(src, dst)


def build_v6_3_2_dataset() -> None:
    root = Path(__file__).resolve().parent.parent
    v63_dir = root / "data" / "active" / "detect_v6_3_yolo26m_curated"
    bovinos_dir = root / "data" / "sources" / "bovinos"
    out_dir = root / "data" / "active" / "detect_v6_3_2_yolo26m"

    out_dir.mkdir(parents=True, exist_ok=True)
    for split in ["train", "val", "test"]:
        (out_dir / "images" / split).mkdir(parents=True, exist_ok=True)
        (out_dir / "labels" / split).mkdir(parents=True, exist_ok=True)

    print("=" * 70)
    print(" 🐮 XÂY DỰNG TẬP DỮ LIỆU COW DETECTION v6.3.2 (v6.3 + BOVINOS)")
    print("=" * 70)

    t0 = time.time()
    counts = {"train": 0, "val": 0, "test": 0}
    bovinos_counts = {"train": 0, "val": 0, "test": 0}
    bovinos_box_count = 0

    # 1. Integrate v6.3 Curated Base Dataset
    print("\n📦 [1/2] Đồng bộ tập dữ liệu gốc v6.3 Curated...")
    for split in ["train", "val", "test"]:
        src_img_dir = v63_dir / "images" / split
        src_lbl_dir = v63_dir / "labels" / split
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

    # 2. Integrate & Standardize Bovinos Dataset
    print("\n📦 [2/2] Bổ sung và chuẩn hóa dữ liệu Bovinos mới (Remap class -> 0: cow)...")
    split_map = {
        "train": "train",
        "valid": "val",
        "test": "test",
    }

    for b_split, target_split in split_map.items():
        b_img_dir = bovinos_dir / b_split / "images"
        b_lbl_dir = bovinos_dir / b_split / "labels"
        dst_img_dir = out_dir / "images" / target_split
        dst_lbl_dir = out_dir / "labels" / target_split

        if not b_img_dir.exists():
            continue

        b_imgs = list(b_img_dir.glob("*.*"))
        print(f"   -> Đang chuẩn hóa Bovinos {b_split} -> {target_split}: {len(b_imgs):,} ảnh...")

        for img_p in b_imgs:
            lbl_p = b_lbl_dir / f"{img_p.stem}.txt"
            new_img_name = f"bovinos_{img_p.name}"
            new_lbl_name = f"bovinos_{img_p.stem}.txt"

            link_or_copy(img_p, dst_img_dir / new_img_name)

            # Process label: remap class 0 and 1 -> 0 (cow), skip class 2 (objects)
            std_lines = []
            if lbl_p.exists():
                try:
                    raw_text = lbl_p.read_text(encoding="utf-8").strip()
                    for line in raw_text.splitlines():
                        parts = line.strip().split()
                        if len(parts) >= 5:
                            cls_id = int(parts[0])
                            # Class 0: cow, Class 1: cattle -> unify to 0
                            if cls_id in (0, 1):
                                xc = max(0.0, min(1.0, float(parts[1])))
                                yc = max(0.0, min(1.0, float(parts[2])))
                                w = max(0.0, min(1.0, float(parts[3])))
                                h = max(0.0, min(1.0, float(parts[4])))
                                if w > 0.005 and h > 0.005:
                                    std_lines.append(f"0 {xc:.6f} {yc:.6f} {w:.6f} {h:.6f}")
                                    bovinos_box_count += 1
                except Exception:
                    pass

            (dst_lbl_dir / new_lbl_name).write_text("\n".join(std_lines) + ("\n" if std_lines else ""), encoding="utf-8")
            counts[target_split] += 1
            bovinos_counts[target_split] += 1

    # 3. Create data.yaml
    yaml_content = f"""# Master Cow Detection Dataset v6.3.2 (v6.3 Curated + Bovinos)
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
    print("\n" + "=" * 70)
    print(" 🎉 XÂY DỰNG TẬP DỮ LIỆU v6.3.2 HOÀN TẤT THÀNH CÔNG!")
    print("=" * 70)
    print(f"-> Thời gian thực hiện: {elapsed:.2f} giây")
    print(f"-> Thư mục dataset    : {out_dir}")
    print(f"-> File cấu hình      : {yaml_path}")
    print(f"-> Tổng ảnh Train     : {counts['train']:,} (gốc: {counts['train'] - bovinos_counts['train']:,} + Bovinos: {bovinos_counts['train']:,})")
    print(f"-> Tổng ảnh Val       : {counts['val']:,} (gốc: {counts['val'] - bovinos_counts['val']:,} + Bovinos: {bovinos_counts['val']:,})")
    print(f"-> Tổng ảnh Test      : {counts['test']:,} (gốc: {counts['test'] - bovinos_counts['test']:,} + Bovinos: {bovinos_counts['test']:,})")
    print(f"-> Tổng toàn bộ ảnh   : {sum(counts.values()):,} ảnh")
    print(f"-> Số box Bovinos nạp : {bovinos_box_count:,} boxes chuẩn class 0")
    print("=" * 70)


if __name__ == "__main__":
    build_v6_3_2_dataset()
