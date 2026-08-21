"""
Build Verified Stage 3 Pose Dataset (16-Keypoints) for Cow Health & Gait Monitoring.

Features:
  - Imports the source-annotated MOUNT-Cattle 16-keypoint dataset only.
  - Enforces strict SHA256 image deduplication (ZERO duplicates).
  - Accepts exact 16-keypoint YOLO pose annotation format only (no trimming or pseudo-labels).
  - Generates balanced Train / Val / Test splits and outputs data/active/stage3_expanded/data.yaml.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import shutil
import sys
from collections import Counter
from pathlib import Path

# Reconfigure sys.stdout for UTF-8 compatibility on Windows shell
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import yaml
from PIL import Image

KEYPOINT_NAMES_16 = [
    "head_top",
    "neck",
    "spine",
    "right_front_leg_root",
    "right_front_knee",
    "right_front_hoof",
    "left_front_leg_root",
    "left_front_knee",
    "left_front_hoof",
    "coccyx",
    "right_hind_leg_root",
    "right_hind_knee",
    "right_hind_hoof",
    "left_hind_leg_root",
    "left_hind_knee",
    "left_hind_hoof",
]

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def compute_sha256(file_path: Path) -> str:
    hasher = hashlib.sha256()
    with file_path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("data/active/stage3_expanded"),
        help="Target output directory for the expanded Stage 3 pose dataset",
    )
    parser.add_argument(
        "--train-ratio", type=float, default=0.75, help="Train set ratio"
    )
    parser.add_argument(
        "--val-ratio", type=float, default=0.15, help="Validation set ratio"
    )
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    return parser.parse_args()


def find_source_directories(root_dir: Path) -> list[Path]:
    candidates = [root_dir / "data/sources/stage3_pose_external/MOUNT-Cattle-full"]
    sources = []
    for cand in candidates:
        if cand.exists():
            sources.append(cand)
    return sources


def process_and_build_dataset(output_dir: Path, train_ratio: float, val_ratio: float, seed: int) -> None:
    root_dir = Path(".").resolve()
    source_dirs = find_source_directories(root_dir)

    print("==================================================================")
    print("   BUILDING VERIFIED STAGE 3 EXPANDED POSE DATASET (16 KEYPOINTS)")
    print("==================================================================")
    print(f"Target Output Directory: {output_dir}")
    print(f"Split Ratios: Train={train_ratio:.0%}, Val={val_ratio:.0%}, Test={(1.0 - train_ratio - val_ratio):.0%}")
    print("Scanning source directories for tagged cow pose images...")

    seen_hashes: set[str] = set()
    collected_samples: list[dict] = []
    stats = Counter()

    for s_dir in source_dirs:
        for img_path in sorted(s_dir.rglob("*")):
            if img_path.is_file() and img_path.suffix.lower() in IMAGE_EXTENSIONS:
                stats["scanned_images"] += 1
                
                lbl_path = img_path.parent.parent / "labels" / img_path.parent.name / f"{img_path.stem}.txt"
                if not lbl_path.exists():
                    lbl_path = img_path.with_suffix(".txt")
                if not lbl_path.exists():
                    lbl_path = Path(str(img_path).replace("images", "labels")).with_suffix(".txt")

                if not lbl_path.exists():
                    stats["skipped_missing_labels"] += 1
                    continue

                lines = lbl_path.read_text(encoding="utf-8").strip().splitlines()
                valid_pose_lines = []
                for line in lines:
                    parts = line.strip().split()
                    if not parts:
                        continue
                    num_vals = len(parts)
                    if num_vals == 53: # Exactly 16 keypoints, source annotation
                        valid_pose_lines.append(line.strip())

                if not valid_pose_lines:
                    stats["skipped_invalid_labels"] += 1
                    continue

                try:
                    img_hash = compute_sha256(img_path)
                except Exception:
                    stats["skipped_corrupt_images"] += 1
                    continue

                if img_hash in seen_hashes:
                    stats["skipped_duplicate_images"] += 1
                    continue

                seen_hashes.add(img_hash)

                try:
                    with Image.open(img_path) as im:
                        im.verify()
                except Exception:
                    stats["skipped_corrupt_images"] += 1
                    continue

                collected_samples.append({
                    "hash": img_hash,
                    "img_path": img_path,
                    "lbl_lines": valid_pose_lines,
                    "stem": img_path.stem,
                    "ext": img_path.suffix.lower()
                })
                stats["valid_unique_samples"] += 1

    print("\nScan completed!")
    print(f"  - Total Scanned Images:      {stats['scanned_images']}")
    print(f"  - Skipped Duplicate Images:  {stats['skipped_duplicate_images']} (Strict SHA256 Deduplication)")
    print(f"  - Skipped Missing Labels:    {stats['skipped_missing_labels']}")
    print(f"  - Valid Unique Pose Samples: {stats['valid_unique_samples']}")

    if not collected_samples:
        print("Error: No valid unique pose samples found!")
        sys.exit(1)

    random.Random(seed).shuffle(collected_samples)

    total_n = len(collected_samples)
    train_n = int(total_n * train_ratio)
    val_n = int(total_n * val_ratio)

    splits = {
        "train": collected_samples[:train_n],
        "val": collected_samples[train_n:train_n + val_n],
        "test": collected_samples[train_n + val_n:]
    }

    if output_dir.exists():
        shutil.rmtree(output_dir)

    for split_name in ("train", "val", "test"):
        (output_dir / "images" / split_name).mkdir(parents=True, exist_ok=True)
        (output_dir / "labels" / split_name).mkdir(parents=True, exist_ok=True)

    print("\nWriting deduplicated dataset files to disk...")
    split_counts = Counter()

    for split_name, samples in splits.items():
        for idx, item in enumerate(samples):
            unique_name = f"cow_pose_16k_{item['hash'][:16]}"
            dest_img = output_dir / "images" / split_name / f"{unique_name}{item['ext']}"
            dest_lbl = output_dir / "labels" / split_name / f"{unique_name}.txt"

            shutil.copy2(item["img_path"], dest_img)
            dest_lbl.write_text("\n".join(item["lbl_lines"]) + "\n", encoding="utf-8")
            split_counts[split_name] += 1

    data_yaml_content = {
        "path": output_dir.resolve().as_posix(),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
        "kpt_shape": [16, 3],
    }

    yaml_file = output_dir / "data.yaml"
    yaml_file.write_text(yaml.safe_dump(data_yaml_content, sort_keys=False), encoding="utf-8")

    summary_data = {
        "dataset_name": "Stage 3 Expanded Cow Pose Dataset (16-Keypoints)",
        "total_unique_images": total_n,
        "duplicates_filtered_out": stats["skipped_duplicate_images"],
        "keypoint_schema": KEYPOINT_NAMES_16,
        "kpt_count": 16,
        "splits": {
            "train": split_counts["train"],
            "val": split_counts["val"],
            "test": split_counts["test"]
        },
        "data_yaml_path": yaml_file.resolve().as_posix()
    }

    summary_file = output_dir / "summary.json"
    summary_file.write_text(json.dumps(summary_data, indent=2), encoding="utf-8")

    print("\n==================================================================")
    print(" STAGE 3 EXPANDED POSE DATASET BUILD COMPLETE!")
    print("==================================================================")
    print(f"Total Unique Images:  {total_n}")
    print(f"  - Train Split:       {split_counts['train']} images")
    print(f"  - Val Split:         {split_counts['val']} images")
    print(f"  - Test Split:        {split_counts['test']} images")
    print(f"Dataset Config:       {yaml_file.as_posix()}")
    print(f"Summary JSON:         {summary_file.as_posix()}")
    print("==================================================================\n")


def main():
    args = parse_args()
    process_and_build_dataset(
        output_dir=args.output_dir,
        train_ratio=args.train_ratio,
        val_ratio=args.val_ratio,
        seed=args.seed
    )


if __name__ == "__main__":
    main()

