"""
Map and Extract External Cow Pose Datasets into Standardized 16-Keypoint YOLO Dataset.

Supports:
- APT-36K (17 kpts -> 16 kpts)
- MOUNT-Cattle (16 kpts -> 16 kpts)
- Any additional external raw dataset in scratch/new_cow16_sources or data/sources/stage3_pose_external

Features:
- Enforces strict SHA256 image content deduplication.
- Remaps external keypoints to exact 16-keypoint schema.
- Generates clean YOLO pose label text files (53 values per instance).
- Saves processed files to scratch/new_cow16_sources and merges into data/active/stage3_expanded.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import shutil
import sys
from collections import Counter, defaultdict
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import yaml
from PIL import Image

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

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

# Mapping matrix from APT-36K (17 kpts) to Target (16 kpts)
APT36K_TO_16_MAP = {
    0: -1,   # head_top -> unmapped
    1: 3,    # neck -> APT-36K 3 (neck)
    2: -1,   # spine -> unmapped
    3: 8,    # right_front_leg_root -> APT-36K 8 (right_shoulder)
    4: 9,    # right_front_knee -> APT-36K 9 (right_elbow)
    5: 10,   # right_front_hoof -> APT-36K 10 (right_front_paw)
    6: 5,    # left_front_leg_root -> APT-36K 5 (left_shoulder)
    7: 6,    # left_front_knee -> APT-36K 6 (left_elbow)
    8: 7,    # left_front_hoof -> APT-36K 7 (left_front_paw)
    9: 4,    # coccyx -> APT-36K 4 (root_of_tail)
    10: 14,  # right_hind_leg_root -> APT-36K 14 (right_hip)
    11: 15,  # right_hind_knee -> APT-36K 15 (right_knee)
    12: 16,  # right_hind_hoof -> APT-36K 16 (right_back_paw)
    13: 11,  # left_hind_leg_root -> APT-36K 11 (left_hip)
    14: 12,  # left_hind_knee -> APT-36K 12 (left_knee)
    15: 13,  # left_hind_hoof -> APT-36K 13 (left_back_paw)
}


def compute_sha256(file_path: Path) -> str:
    hasher = hashlib.sha256()
    with file_path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


def process_apt36k(
    raw_images_dir: Path,
    annotation_file: Path,
    output_temp_dir: Path,
    existing_hashes: set[str],
) -> list[dict]:
    if not raw_images_dir.exists() or not annotation_file.exists():
        print(f"APT-36K raw directory or annotation missing: {raw_images_dir}")
        return []

    print(f"\nProcessing APT-36K cow dataset from {annotation_file.name}...")
    coco = json.loads(annotation_file.read_text(encoding="utf-8"))

    cow_ids = {c["id"] for c in coco.get("categories", []) if c.get("name", "").lower() == "cow"}
    if not cow_ids:
        print("No cow category found in APT-36K annotation.")
        return []

    images_dict = {img["id"]: img for img in coco["images"]}
    grouped_annotations = defaultdict(list)
    for ann in coco["annotations"]:
        if ann.get("category_id") in cow_ids:
            grouped_annotations[ann["image_id"]].append(ann)

    extracted_samples = []
    skipped_duplicates = 0
    skipped_missing_image = 0

    temp_img_dir = output_temp_dir / "images"
    temp_lbl_dir = output_temp_dir / "labels"
    temp_img_dir.mkdir(parents=True, exist_ok=True)
    temp_lbl_dir.mkdir(parents=True, exist_ok=True)

    for img_id, anns in grouped_annotations.items():
        img_meta = images_dict[img_id]
        img_filename = Path(img_meta["file_name"]).name
        img_path = raw_images_dir / img_filename
        if not img_path.exists():
            img_path = raw_images_dir / img_meta["file_name"]
        if not img_path.exists():
            candidates = list(raw_images_dir.rglob(img_filename))
            if candidates:
                img_path = candidates[0]
            else:
                skipped_missing_image += 1
                continue

        try:
            img_hash = compute_sha256(img_path)
        except Exception:
            continue

        if img_hash in existing_hashes:
            skipped_duplicates += 1
            continue

        width = float(img_meta["width"])
        height = float(img_meta["height"])
        if width <= 0 or height <= 0:
            continue

        yolo_lines = []
        for ann in anns:
            bbox = ann.get("bbox", [])
            kpts = ann.get("keypoints", [])
            if len(bbox) != 4 or len(kpts) != 51:
                continue

            bx, by, bw, bh = bbox
            cx = max(0.0, min(1.0, (bx + bw / 2.0) / width))
            cy = max(0.0, min(1.0, (by + bh / 2.0) / height))
            nw = max(0.0, min(1.0, bw / width))
            nh = max(0.0, min(1.0, bh / height))

            if nw == 0 or nh == 0:
                continue

            mapped_kpts_str = []
            visible_count = 0

            for target_idx in range(16):
                source_idx = APT36K_TO_16_MAP[target_idx]
                if source_idx != -1 and source_idx < 17:
                    kx = kpts[source_idx * 3]
                    ky = kpts[source_idx * 3 + 1]
                    kv = kpts[source_idx * 3 + 2]
                    if kv > 0 and kx > 0 and ky > 0:
                        nkx = max(0.0, min(1.0, kx / width))
                        nky = max(0.0, min(1.0, ky / height))
                        nkv = 2 if kv > 1 else 1
                        visible_count += 1
                        mapped_kpts_str.extend([f"{nkx:.6f}", f"{nky:.6f}", str(nkv)])
                    else:
                        mapped_kpts_str.extend(["0.000000", "0.000000", "0"])
                else:
                    mapped_kpts_str.extend(["0.000000", "0.000000", "0"])

            if visible_count >= 3:
                line_str = f"0 {cx:.6f} {cy:.6f} {nw:.6f} {nh:.6f} " + " ".join(mapped_kpts_str)
                yolo_lines.append(line_str)

        if not yolo_lines:
            continue

        existing_hashes.add(img_hash)

        dest_img_name = f"apt36k_{img_hash[:16]}{img_path.suffix.lower()}"
        dest_lbl_name = f"apt36k_{img_hash[:16]}.txt"

        dest_img_path = temp_img_dir / dest_img_name
        dest_lbl_path = temp_lbl_dir / dest_lbl_name

        shutil.copy2(img_path, dest_img_path)
        dest_lbl_path.write_text("\n".join(yolo_lines) + "\n", encoding="utf-8")

        extracted_samples.append({
            "hash": img_hash,
            "img_path": dest_img_path,
            "lbl_path": dest_lbl_path,
            "source": "APT-36K",
            "lines": yolo_lines,
        })

    print(f"  - Extracted Mapped APT-36K Pose Samples: {len(extracted_samples)}")
    print(f"  - Skipped Duplicates:                   {skipped_duplicates}")
    print(f"  - Skipped Missing Images:               {skipped_missing_image}")

    return extracted_samples


def build_unified_stage3_dataset(
    output_dir: Path,
    extra_sources: list[dict],
    train_ratio: float = 0.75,
    val_ratio: float = 0.15,
    seed: int = 42,
):
    print("\n==================================================================")
    print(" REBUILDING UNIFIED STAGE 3 EXPANDED DATASET WITH MAPPED SOURCES")
    print("==================================================================")

    mount_dir = Path("data/sources/stage3_pose_external/MOUNT-Cattle-full")
    all_samples = []
    seen_hashes = set()

    if mount_dir.exists():
        image_paths = {path.name: path for path in (mount_dir / "images").glob("*.jpg")}
        records = {}
        for jsonl in ("train.jsonl", "validation.jsonl", "test.jsonl"):
            jsonl_path = mount_dir / jsonl
            if not jsonl_path.exists():
                jsonl_path = mount_dir / "annotations" / jsonl
            if jsonl_path.exists():
                with jsonl_path.open(encoding="utf-8") as handle:
                    for line in handle:
                        record = json.loads(line)
                        if record["file_name"] in image_paths:
                            records[record["file_name"]] = record

        for filename, record in sorted(records.items()):
            objects = record.get("objects", [])
            if not objects or any(len(obj.get("keypoints", [])) != 16 for obj in objects):
                continue

            source_image = image_paths[filename]
            try:
                img_hash = compute_sha256(source_image)
            except Exception:
                continue

            if img_hash in seen_hashes:
                continue
            seen_hashes.add(img_hash)

            width, height = record["width"], record["height"]
            pose_lines = []
            for obj in objects:
                x, y, box_width, box_height = (float(v) for v in obj["bbox"])
                x1 = max(0.0, min(x, width))
                y1 = max(0.0, min(y, height))
                x2 = max(0.0, min(x + box_width, width))
                y2 = max(0.0, min(y + box_height, height))
                if x2 <= x1 or y2 <= y1:
                    continue

                cx = (x1 + x2) / 2.0 / width
                cy = (y1 + y2) / 2.0 / height
                nw = (x2 - x1) / width
                nh = (y2 - y1) / height

                box_text = f"{cx:.6f} {cy:.6f} {nw:.6f} {nh:.6f}"

                keypoint_values = []
                for key_x, key_y, visibility in obj["keypoints"]:
                    vis = int(visibility)
                    if vis == 0:
                        keypoint_values.extend(["0.000000", "0.000000", "0"])
                    else:
                        nkx = max(0.0, min(float(key_x) / width, 1.0))
                        nky = max(0.0, min(float(key_y) / height, 1.0))
                        keypoint_values.extend([f"{nkx:.6f}", f"{nky:.6f}", str(vis)])

                pose_lines.append(f"0 {box_text} " + " ".join(keypoint_values))

            if pose_lines:
                all_samples.append({
                    "hash": img_hash,
                    "img_path": source_image,
                    "lbl_lines": pose_lines,
                    "ext": source_image.suffix.lower(),
                    "source": "MOUNT-Cattle",
                })

    print(f"Collected Base MOUNT-Cattle Unique Samples: {len(all_samples)}")

    added_extra = 0
    for sample in extra_sources:
        h = sample["hash"]
        if h not in seen_hashes:
            seen_hashes.add(h)
            all_samples.append({
                "hash": h,
                "img_path": sample["img_path"],
                "lbl_lines": sample["lines"],
                "ext": sample["img_path"].suffix.lower(),
                "source": sample["source"],
            })
            added_extra += 1

    print(f"Added Extra Mapped External Samples:       {added_extra}")
    print(f"Total Combined Unique Pose Samples:        {len(all_samples)}")

    random.Random(seed).shuffle(all_samples)
    total_n = len(all_samples)
    train_n = int(total_n * train_ratio)
    val_n = int(total_n * val_ratio)

    splits = {
        "train": all_samples[:train_n],
        "val": all_samples[train_n : train_n + val_n],
        "test": all_samples[train_n + val_n :],
    }

    if output_dir.exists():
        shutil.rmtree(output_dir)

    for split_name in ("train", "val", "test"):
        (output_dir / "images" / split_name).mkdir(parents=True, exist_ok=True)
        (output_dir / "labels" / split_name).mkdir(parents=True, exist_ok=True)

    split_counts = Counter()
    total_instances = 0

    for split_name, samples in splits.items():
        for item in samples:
            unique_name = f"cow_pose_16k_{item['hash'][:16]}"
            dest_img = output_dir / "images" / split_name / f"{unique_name}{item['ext']}"
            dest_lbl = output_dir / "labels" / split_name / f"{unique_name}.txt"

            shutil.copy2(item["img_path"], dest_img)
            dest_lbl.write_text("\n".join(item["lbl_lines"]) + "\n", encoding="utf-8")
            split_counts[split_name] += 1
            total_instances += len(item["lbl_lines"])

    data_yaml_content = {
        "path": output_dir.resolve().as_posix(),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
        "kpt_shape": [16, 3],
        "flip_idx": [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12],
    }

    yaml_file = output_dir / "data.yaml"
    yaml_file.write_text(yaml.safe_dump(data_yaml_content, sort_keys=False), encoding="utf-8")

    summary_data = {
        "dataset_name": "Stage 3 Expanded Cow Pose Dataset (16-Keypoints Mapped)",
        "total_unique_images": total_n,
        "total_instances": total_instances,
        "keypoint_schema": KEYPOINT_NAMES_16,
        "kpt_count": 16,
        "splits": {
            "train": split_counts["train"],
            "val": split_counts["val"],
            "test": split_counts["test"],
        },
        "data_yaml_path": yaml_file.resolve().as_posix(),
    }

    summary_file = output_dir / "summary.json"
    summary_file.write_text(json.dumps(summary_data, indent=2), encoding="utf-8")

    readme_file = output_dir / "README.md"
    readme_text = f"""# Stage 3 Mapped Cow Pose Dataset (16-Keypoints)

Unified 16-keypoint pose dataset combining MOUNT-Cattle with mapped external datasets (e.g. APT-36K).
Strict SHA-256 deduplication applied (ZERO duplicates).

Total Unique Images: {total_n}
Total Instances: {total_instances}

Keypoint Schema (16 points):
head_top, neck, spine, right_front_leg_root, right_front_knee, right_front_hoof,
left_front_leg_root, left_front_knee, left_front_hoof, coccyx,
right_hind_leg_root, right_hind_knee, right_hind_hoof, left_hind_leg_root, left_hind_knee, left_hind_hoof.
"""
    readme_file.write_text(readme_text, encoding="utf-8")

    print("\n==================================================================")
    print(" STAGE 3 EXPANDED DATASET REBUILD COMPLETE!")
    print("==================================================================")
    print(f"Total Unique Images:  {total_n}")
    print(f"Total Instances:      {total_instances}")
    print(f"  - Train Split:       {split_counts['train']} images")
    print(f"  - Val Split:         {split_counts['val']} images")
    print(f"  - Test Split:        {split_counts['test']} images")
    print("==================================================================\n")


def main():
    existing_hashes = set()
    mount_dir = Path("data/sources/stage3_pose_external/MOUNT-Cattle-full")
    if mount_dir.exists():
        for p in (mount_dir / "images").glob("*.jpg"):
            try:
                existing_hashes.add(compute_sha256(p))
            except Exception:
                pass

    print(f"Base MOUNT-Cattle Unique Image Hashes: {len(existing_hashes)}")

    scratch_temp_dir = Path("scratch/new_cow16_sources")
    scratch_temp_dir.mkdir(parents=True, exist_ok=True)

    apt36k_img_dir = Path("data/sources/stage3_pose_external/apt36k_cow_hybrid/raw_images")
    apt36k_json = Path("data/sources/stage3_pose_external/apt36k_cow_hybrid/apt36k_annotations.json")

    extra_mapped_samples = []

    if apt36k_img_dir.exists() and apt36k_json.exists():
        apt36k_samples = process_apt36k(
            raw_images_dir=apt36k_img_dir,
            annotation_file=apt36k_json,
            output_temp_dir=scratch_temp_dir / "apt36k_mapped_16k",
            existing_hashes=existing_hashes,
        )
        extra_mapped_samples.extend(apt36k_samples)

    build_unified_stage3_dataset(
        output_dir=Path("data/active/stage3_expanded"),
        extra_sources=extra_mapped_samples,
    )


if __name__ == "__main__":
    main()

