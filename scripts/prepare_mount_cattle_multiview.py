"""Build Stage 1 detection and Stage 3 pose datasets from MOUNT-Cattle JSONL."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from collections import Counter
from pathlib import Path

from PIL import Image


KEYPOINT_NAMES = (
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
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--detect-out", type=Path)
    parser.add_argument("--pose-out", type=Path, required=True)
    return parser.parse_args()


def split_for(filename: str) -> str:
    # Nearby numeric IDs are usually adjacent frames. Keep groups of ten together.
    group = int(Path(filename).stem) // 10
    bucket = int(hashlib.sha1(str(group).encode()).hexdigest(), 16) % 10
    return "val" if bucket == 0 else "test" if bucket == 1 else "train"


def clip(value: float, low: float, high: float) -> float:
    return max(low, min(value, high))


def main() -> None:
    args = parse_args()
    image_paths = {path.name: path for path in (args.source / "images").glob("*.jpg")}
    records = {}
    for jsonl in ("train.jsonl", "validation.jsonl", "test.jsonl"):
        jsonl_path = args.source / jsonl
        if not jsonl_path.exists():
            jsonl_path = args.source / "annotations" / jsonl
        with jsonl_path.open(encoding="utf-8") as handle:
            for line in handle:
                record = json.loads(line)
                if record["file_name"] in image_paths:
                    records[record["file_name"]] = record

    missing = sorted(set(image_paths) - set(records))
    if missing:
        raise ValueError(f"Images missing annotations: {missing}")

    stats = Counter()
    seen_image_hashes: set[str] = set()
    for filename in sorted(records):
        record = records[filename]
        objects = record.get("objects", [])
        if not objects or any(len(obj.get("keypoints", [])) != 16 for obj in objects):
            raise ValueError(f"Incomplete 16-point annotation in {filename}")

        split = split_for(filename)
        source_image = image_paths[filename]
        image_hash = hashlib.sha256(source_image.read_bytes()).hexdigest()
        if image_hash in seen_image_hashes:
            stats["skipped_duplicate_images"] += 1
            continue
        seen_image_hashes.add(image_hash)
        with Image.open(source_image) as image:
            width, height = image.size
            image.verify()
        if (width, height) != (record["width"], record["height"]):
            raise ValueError(f"Image dimensions disagree with JSONL for {filename}")

        output_name = f"mount_cattle_{filename}"
        output_roots = [args.pose_out]
        if args.detect_out is not None:
            output_roots.append(args.detect_out)
        for root in output_roots:
            image_dir = root / "images" / split
            label_dir = root / "labels" / split
            image_dir.mkdir(parents=True, exist_ok=True)
            label_dir.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source_image, image_dir / output_name)

        detect_lines = []
        pose_lines = []
        for obj in objects:
            x, y, box_width, box_height = (float(v) for v in obj["bbox"])
            x1 = clip(x, 0, width)
            y1 = clip(y, 0, height)
            x2 = clip(x + box_width, 0, width)
            y2 = clip(y + box_height, 0, height)
            if x2 <= x1 or y2 <= y1:
                stats["skipped_invalid_objects"] += 1
                continue
            box = (
                (x1 + x2) / 2 / width,
                (y1 + y2) / 2 / height,
                (x2 - x1) / width,
                (y2 - y1) / height,
            )
            box_text = " ".join(f"{value:.6f}" for value in box)
            detect_lines.append(f"0 {box_text}")

            keypoint_values = []
            for key_x, key_y, visibility in obj["keypoints"]:
                visibility = int(visibility)
                if visibility == 0:
                    keypoint_values.extend((0.0, 0.0, 0))
                else:
                    keypoint_values.extend(
                        (clip(float(key_x), 0, width) / width, clip(float(key_y), 0, height) / height, visibility)
                    )
            keypoint_text = " ".join(
                str(value) if isinstance(value, int) else f"{value:.6f}" for value in keypoint_values
            )
            pose_lines.append(f"0 {box_text} {keypoint_text}")
            stats["instances"] += 1

        if not pose_lines:
            for root in output_roots:
                (root / "images" / split / output_name).unlink(missing_ok=True)
            stats["skipped_empty_images"] += 1
            continue

        stem = Path(output_name).stem
        if args.detect_out is not None:
            (args.detect_out / "labels" / split / f"{stem}.txt").write_text(
                "\n".join(detect_lines) + "\n", encoding="utf-8"
            )
        (args.pose_out / "labels" / split / f"{stem}.txt").write_text(
            "\n".join(pose_lines) + "\n", encoding="utf-8"
        )
        stats[f"images_{split}"] += 1

    summary = {
        "source_images": len(records),
        "instances": stats["instances"],
        "skipped_invalid_objects": stats["skipped_invalid_objects"],
        "skipped_empty_images": stats["skipped_empty_images"],
        "skipped_duplicate_images": stats["skipped_duplicate_images"],
        "splits": {split: stats[f"images_{split}"] for split in ("train", "val", "test")},
        "keypoints": list(KEYPOINT_NAMES),
        "split_policy": "numeric frame groups of ten hashed together to reduce adjacent-frame leakage",
    }
    output_roots = [args.pose_out]
    if args.detect_out is not None:
        output_roots.append(args.detect_out)
    for root in output_roots:
        (root / "summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

