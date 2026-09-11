"""Build the Stage 4 Cow Behavior v1 Dataset from xgain_pasture_behaviour.

Classes:
  0: grazing (Bò cúi ăn cỏ / máng ăn)
  1: standing (Bò đang đứng)
  2: lying (Bò đang nằm nghỉ / nhai lại)
"""

from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import argparse
import hashlib
import json
import os
import shutil
from collections import Counter
from pathlib import Path
import yaml


CLASS_NAMES = {
    0: "grazing",
    1: "standing",
    2: "lying",
}

CLASS_VI_DESC = {
    0: "Ăn cỏ / Máng (Grazing)",
    1: "Đứng (Standing)",
    2: "Nằm (Lying)",
}

# 10 Camera Sessions cleanly split into Train, Val, Test
# 2351d4a0 is grouped with fb117020 in Train because they share source frames.
# Zero content hash overlap across Train, Val, and Test.
SPLIT_SESSIONS = {
    "train": [
        "47252320-743c-11ee-82cf-8984dd374f4a",  # 524 imgs (grazing + standing)
        "fb117020-53c9-11ee-ab81-6dbbe3791c0b",  # 345 imgs (grazing + standing)
        "e1d978d0-7275-11ee-b5a6-d3e47629944e",  # 210 imgs (grazing + standing + lying)
        "cc5473d0-53ca-11ee-b7d8-c52a03155fa6",  # 152 imgs (grazing + standing)
        "2351d4a0-4c89-11ee-8857-1583b5f727b2",  #  60 imgs (grazing + standing)
    ],
    "val": [
        "d492a7e0-6e89-11ee-b0e3-d74618e11eb9",  # 175 imgs (lying + standing)
        "35248710-7176-11ee-94b0-d5eb00945fca",  #  80 imgs (grazing + standing)
    ],
    "test": [
        "a2792500-6e88-11ee-b0e3-d74618e11eb9",  #  50 imgs (grazing + standing + lying)
        "d3415010-6e86-11ee-8447-6fefd69b8dcb",  #  48 imgs (grazing + standing)
        "0336cc60-6e86-11ee-adf1-1d25dc60b44f",  #  13 imgs (standing + lying)
    ],
}


def link_or_copy(src: Path, dst: Path) -> None:
    """Link file if possible, otherwise copy."""
    try:
        if dst.exists():
            dst.unlink()
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source",
        type=Path,
        default=Path("data/sources/xgain_pasture_behaviour/WP5_T5.7_Livestock images_and labels_EVILVO_dataset"),
        help="Source directory containing images/ and labels/.",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("data/active/stage4_behavior_v1"),
        help="Output active dataset directory.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    source_root = args.source.resolve()
    out_root = args.out.resolve()

    if not source_root.exists():
        raise FileNotFoundError(f"Source folder not found: {source_root}")

    print("=======================================================================")
    print(" 🐮 XÂY DỰNG BỘ DỮ LIỆU COW BEHAVIOR DETECTION v1 (STAGE 4)")
    print("=======================================================================")
    print(f"-> Thư mục nguồn: {source_root}")
    print(f"-> Thư mục đích : {out_root}")

    for split in ("train", "val", "test"):
        img_dir = out_root / "images" / split
        lbl_dir = out_root / "labels" / split
        if img_dir.exists():
            shutil.rmtree(img_dir)
        if lbl_dir.exists():
            shutil.rmtree(lbl_dir)
        img_dir.mkdir(parents=True, exist_ok=True)
        lbl_dir.mkdir(parents=True, exist_ok=True)

    img_source_dir = source_root / "images"
    lbl_source_dir = source_root / "labels"

    stats = {
        "images": Counter(),
        "boxes": Counter(),
        "classes": {split: Counter() for split in ("train", "val", "test")},
    }

    manifest = []
    seen_hashes = set()
    skipped_dupes = 0

    for split, session_ids in SPLIT_SESSIONS.items():
        print(f"\n📂 Đang xử lý phân tập '{split.upper()}' ({len(session_ids)} sessions)...")
        for sess_id in session_ids:
            sess_img_dir = img_source_dir / sess_id
            sess_lbl_dir = lbl_source_dir / sess_id

            if not sess_img_dir.exists() or not sess_lbl_dir.exists():
                print(f"⚠️ Cảnh báo: Thiếu session {sess_id}")
                continue

            img_files = sorted(sess_img_dir.glob("*.jpg"))
            for img_path in img_files:
                stem = img_path.stem
                lbl_path = sess_lbl_dir / f"{stem}.txt"

                if not lbl_path.exists():
                    continue

                # Deduplicate by image content hash (exact match)
                img_bytes = img_path.read_bytes()
                h = hashlib.sha256(img_bytes).hexdigest()
                if h in seen_hashes:
                    skipped_dupes += 1
                    continue
                seen_hashes.add(h)

                # Target paths
                out_img = out_root / "images" / split / f"{sess_id[:8]}_{img_path.name}"
                out_lbl = out_root / "labels" / split / f"{sess_id[:8]}_{stem}.txt"

                link_or_copy(img_path, out_img)
                link_or_copy(lbl_path, out_lbl)

                # Parse labels to compute stats
                lines = [l.strip() for l in lbl_path.read_text(encoding="utf-8").splitlines() if l.strip()]
                stats["images"][split] += 1
                stats["boxes"][split] += len(lines)

                for line in lines:
                    parts = line.split()
                    if parts:
                        cls_id = int(parts[0])
                        stats["classes"][split][cls_id] += 1

                manifest.append({
                    "split": split,
                    "session": sess_id,
                    "image": str(out_img.relative_to(out_root)),
                    "boxes": len(lines),
                })

    # Generate data.yaml
    data_yaml = {
        "path": out_root.as_posix(),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": CLASS_NAMES,
    }

    yaml_path = out_root / "data.yaml"
    with open(yaml_path, "w", encoding="utf-8") as f:
        yaml.safe_dump(data_yaml, f, sort_keys=False)

    print("\n" + "=" * 71)
    print(" 📊 THỐNG KÊ CHI TIẾT BỘ DỮ LIỆU BEHAVIOR V1")
    print("=" * 71)
    print(f"{'Split':<8} | {'Images':<8} | {'Total Boxes':<12} | {'0: Grazing':<12} | {'1: Standing':<12} | {'2: Lying':<10}")
    print("-" * 71)
    total_imgs = 0
    total_boxes = 0
    tot_cls = Counter()

    for s in ("train", "val", "test"):
        imgs = stats["images"][s]
        boxes = stats["boxes"][s]
        c0 = stats["classes"][s][0]
        c1 = stats["classes"][s][1]
        c2 = stats["classes"][s][2]
        total_imgs += imgs
        total_boxes += boxes
        tot_cls[0] += c0
        tot_cls[1] += c1
        tot_cls[2] += c2
        print(f"{s:<8} | {imgs:<8} | {boxes:<12} | {c0:<12} | {c1:<12} | {c2:<10}")

    print("-" * 71)
    print(f"{'TOTAL':<8} | {total_imgs:<8} | {total_boxes:<12} | {tot_cls[0]:<12} | {tot_cls[1]:<12} | {tot_cls[2]:<10}")
    print("=" * 71)
    print(f"\n✅ Đã tạo thành công file cấu hình: {yaml_path}")


if __name__ == "__main__":
    main()
