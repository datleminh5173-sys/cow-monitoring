"""Validate YOLO detection/pose dataset image-label pairs before training."""

from __future__ import annotations

import argparse
import hashlib
import json
from collections import defaultdict
from pathlib import Path


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-root", required=True, type=Path, help="Dataset root, e.g. data/active/stage3/cow16_mount.")
    parser.add_argument("--pose-kpts", type=int, default=0, help="Expected keypoint count. Use 18 for current stage 3 data.")
    parser.add_argument("--splits", nargs="+", default=["train", "val", "test"])
    return parser.parse_args()


def split_dirs(root: Path, split: str) -> tuple[Path, Path]:
    yolo_layout = (root / "images" / split, root / "labels" / split)
    roboflow_layout = (root / split / "images", root / split / "labels")
    if yolo_layout[0].exists() or yolo_layout[1].exists():
        return yolo_layout
    return roboflow_layout


def file_hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> None:
    args = parse_args()
    expected_cols = 5 + args.pose_kpts * 3 if args.pose_kpts else None
    errors: list[str] = []

    total_images = 0
    total_labels = 0
    hashes: dict[str, list[tuple[str, Path]]] = defaultdict(list)

    for split in args.splits:
        image_dir, label_dir = split_dirs(args.data_root, split)
        if not image_dir.exists() and not label_dir.exists():
            continue
        if not image_dir.exists():
            errors.append(f"{split}: missing image dir {image_dir}")
            continue
        if not label_dir.exists():
            errors.append(f"{split}: missing label dir {label_dir}")
            continue

        images = {p.stem: p for p in image_dir.iterdir() if p.suffix.lower() in IMAGE_EXTS}
        labels = {p.stem: p for p in label_dir.glob("*.txt")}
        total_images += len(images)
        total_labels += len(labels)
        for image in images.values():
            hashes[file_hash(image)].append((split, image))

        for stem in sorted(set(images) - set(labels)):
            errors.append(f"{split}: image has no label: {images[stem].name}")
        for stem in sorted(set(labels) - set(images)):
            errors.append(f"{split}: label has no image: {labels[stem].name}")

        for label in labels.values():
            for line_no, line in enumerate(label.read_text(encoding="utf-8").splitlines(), start=1):
                parts = line.split()
                if not parts:
                    continue
                if expected_cols is not None and len(parts) != expected_cols:
                    errors.append(
                        f"{split}: {label.name}:{line_no} has {len(parts)} columns, expected {expected_cols}"
                    )
                try:
                    values = [float(part) for part in parts]
                except ValueError:
                    errors.append(f"{split}: {label.name}:{line_no} contains non-numeric values")
                    continue
                if any(value < 0 for value in values[1:]):
                    errors.append(f"{split}: {label.name}:{line_no} contains negative coordinates")
                    continue
                if len(values) < 5:
                    errors.append(f"{split}: {label.name}:{line_no} has no complete bounding box")
                    continue
                if values[0] < 0 or not values[0].is_integer():
                    errors.append(f"{split}: {label.name}:{line_no} has invalid class id {values[0]}")
                if any(value > 1 for value in values[1:5]) or values[3] == 0 or values[4] == 0:
                    errors.append(f"{split}: {label.name}:{line_no} has invalid normalized bounding box")
                if args.pose_kpts and len(values) == expected_cols:
                    visible_count = 0
                    for index in range(args.pose_kpts):
                        x, y, visibility = values[5 + index * 3 : 8 + index * 3]
                        if visibility not in {0, 1, 2}:
                            errors.append(
                                f"{split}: {label.name}:{line_no} keypoint {index} has invalid visibility {visibility}"
                            )
                        if visibility > 0 and (x > 1 or y > 1):
                            errors.append(
                                f"{split}: {label.name}:{line_no} keypoint {index} is outside normalized range"
                            )
                        if visibility > 0:
                            visible_count += 1
                    if visible_count == 0:
                        errors.append(f"{split}: {label.name}:{line_no} has no visible keypoints")

    for digest, matches in hashes.items():
        matched_splits = sorted({split for split, _ in matches})
        if len(matches) > 1:
            paths = ", ".join(str(path) for _, path in matches[:4])
            errors.append(
                f"duplicate image content ({digest[:12]}) in {','.join(matched_splits)}: {paths}"
            )

    manifest_path = args.data_root / "dedup_manifest.json"
    if manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        source_splits: dict[str, set[str]] = defaultdict(set)
        for item in manifest.get("items", []):
            source_splits[item.get("source_group", "")].add(item["split"])
        for group, matched_splits in source_splits.items():
            if group and len(matched_splits) > 1:
                errors.append(f"source group {group} crosses splits: {','.join(sorted(matched_splits))}")

    print(f"Images: {total_images}")
    print(f"Labels: {total_labels}")

    if errors:
        print(f"Errors: {len(errors)}")
        for error in errors[:50]:
            print(f"- {error}")
        if len(errors) > 50:
            print(f"... {len(errors) - 50} more")
        raise SystemExit(1)

    print("Dataset validation passed.")


if __name__ == "__main__":
    main()

