"""Build and prepare the Ear Tag Detection v1 dataset for YOLO training.

Splits the CEID-D dataset into train/val/test splits, cleans bounding boxes,
creates negative sample files for background images, and generates data.yaml.
"""

from __future__ import annotations

import argparse
import os
import random
import shutil
from pathlib import Path


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build Ear Tag Detection Dataset v1")
    parser.add_argument(
        "--source",
        type=Path,
        default=Path("data/sources/ear_tag/detection_dataset/Cow eartag detection dataset"),
        help="Path to source dataset directory containing Images/ and Labels/",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path("data/active/ear_tag_v1"),
        help="Target active dataset directory",
    )
    parser.add_argument("--train-ratio", type=float, default=0.80, help="Train split ratio")
    parser.add_argument("--val-ratio", type=float, default=0.12, help="Validation split ratio")
    parser.add_argument("--test-ratio", type=float, default=0.08, help="Test split ratio")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for reproducibility")
    return parser.parse_args()


def clean_and_read_label(label_path: Path) -> list[str]:
    """Read YOLO label file and return valid bounding box lines."""
    valid_lines = []
    if not label_path.exists():
        return valid_lines

    with open(label_path, "r", encoding="utf-8", errors="ignore") as f:
        for line in f:
            parts = line.strip().split()
            if len(parts) < 5:
                continue
            try:
                cls_id = int(parts[0])
                xc = float(parts[1])
                yc = float(parts[2])
                w = float(parts[3])
                h = float(parts[4])
            except ValueError:
                continue

            # Validate coordinates and dimensions
            if w <= 0.0 or h <= 0.0:
                continue
            if not (0.0 <= xc <= 1.0 and 0.0 <= yc <= 1.0):
                continue

            # Clamp width and height so box stays within [0, 1]
            w = min(w, 1.0)
            h = min(h, 1.0)
            valid_lines.append(f"{cls_id} {xc:.6f} {yc:.6f} {w:.6f} {h:.6f}")

    return valid_lines


def link_or_copy(src: Path, dst: Path) -> None:
    """Create hard link if possible, otherwise copy file."""
    if dst.exists():
        dst.unlink()
    try:
        os.link(src, dst)
    except (OSError, NotImplementedError):
        shutil.copy2(src, dst)


def main() -> None:
    args = parse_args()
    source_img_dir = args.source / "Images"
    source_lbl_dir = args.source / "Labels"

    if not source_img_dir.exists():
        raise SystemExit(f"Source images directory not found: {source_img_dir}")

    # Gather all image files
    img_extensions = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
    image_files = sorted([f for f in source_img_dir.iterdir() if f.suffix.lower() in img_extensions])
    total_images = len(image_files)

    if total_images == 0:
        raise SystemExit(f"No image files found in {source_img_dir}")

    print(f"Found {total_images:,} images in {source_img_dir}")

    # Shuffle with fixed seed
    random.seed(args.seed)
    indices = list(range(total_images))
    random.shuffle(indices)

    n_train = int(total_images * args.train_ratio)
    n_val = int(total_images * args.val_ratio)
    n_test = total_images - n_train - n_val

    train_indices = set(indices[:n_train])
    val_indices = set(indices[n_train:n_train + n_val])
    test_indices = set(indices[n_train + n_val:])

    splits = {
        "train": train_indices,
        "val": val_indices,
        "test": test_indices,
    }

    # Setup directories
    for split_name in splits:
        (args.out / "images" / split_name).mkdir(parents=True, exist_ok=True)
        (args.out / "labels" / split_name).mkdir(parents=True, exist_ok=True)

    stats = {
        split_name: {"images": 0, "labeled": 0, "background": 0, "boxes": 0}
        for split_name in splits
    }

    print("Populating splits and processing labels...")
    for idx, img_path in enumerate(image_files):
        split_name = "train" if idx in train_indices else ("val" if idx in val_indices else "test")
        base_stem = img_path.stem

        # Destination paths
        dst_img = args.out / "images" / split_name / img_path.name
        dst_lbl = args.out / "labels" / split_name / f"{base_stem}.txt"

        # Link image
        link_or_copy(img_path, dst_img)

        # Process label
        src_lbl = source_lbl_dir / f"{base_stem}.txt"
        valid_boxes = clean_and_read_label(src_lbl)

        # Write label file (empty file for background)
        with open(dst_lbl, "w", encoding="utf-8") as f:
            if valid_boxes:
                f.write("\n".join(valid_boxes) + "\n")

        # Update stats
        stats[split_name]["images"] += 1
        if valid_boxes:
            stats[split_name]["labeled"] += 1
            stats[split_name]["boxes"] += len(valid_boxes)
        else:
            stats[split_name]["background"] += 1

    # Write data.yaml
    yaml_content = f"""# Cow Ear Tag Detection Dataset v1
path: {args.out.resolve().as_posix()}
train: images/train
val: images/val
test: images/test

# Classes
names:
  0: ear_tag
"""
    yaml_path = args.out / "data.yaml"
    with open(yaml_path, "w", encoding="utf-8") as f:
        f.write(yaml_content)

    print(f"\nWrote dataset config to: {yaml_path}")
    print("\n" + "=" * 65)
    print(f"{'Split':<10} | {'Images':<8} | {'With Tags':<10} | {'Background':<11} | {'Total Boxes':<12}")
    print("-" * 65)
    total_imgs = 0
    total_boxes = 0
    for split_name, s in stats.items():
        total_imgs += s["images"]
        total_boxes += s["boxes"]
        print(f"{split_name:<10} | {s['images']:<8} | {s['labeled']:<10} | {s['background']:<11} | {s['boxes']:<12}")
    print("-" * 65)
    print(f"{'TOTAL':<10} | {total_imgs:<8} | {'-':<10} | {'-':<11} | {total_boxes:<12}")
    print("=" * 65)
    print(f"\nDataset build completed successfully at: {args.out.resolve()}")


if __name__ == "__main__":
    main()
