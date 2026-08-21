"""Import a labeled YOLO detection source without copying source archives or code."""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

import yaml


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
SPLIT_MAP = {"train": "train", "valid": "val", "val": "val", "test": "test"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--name", required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--license", required=True)
    parser.add_argument("--environment", required=True, choices=["indoor", "outdoor"])
    parser.add_argument(
        "--flat-split",
        choices=["train", "valid", "val", "test"],
        help="Import a flat directory of image/label pairs as one split.",
    )
    return parser.parse_args()


def normalized_labels(path: Path) -> str:
    lines = []
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        parts = line.split()
        if not parts:
            continue
        if len(parts) != 5:
            raise ValueError(f"{path}:{number} has {len(parts)} columns, expected 5")
        values = [float(part) for part in parts[1:]]
        if any(value < 0 or value > 1 for value in values):
            raise ValueError(f"{path}:{number} contains coordinates outside 0..1")
        lines.append(" ".join(["0", *parts[1:]]))
    return "\n".join(lines) + ("\n" if lines else "")


def main() -> None:
    args = parse_args()
    if args.out.exists():
        raise SystemExit(f"Output already exists: {args.out}")

    imported = {"train": 0, "val": 0, "test": 0}
    source_splits = (
        [(args.flat_split, SPLIT_MAP[args.flat_split], args.source, args.source)]
        if args.flat_split
        else [
            (source_split, destination_split, args.source / source_split / "images", args.source / source_split / "labels")
            for source_split, destination_split in SPLIT_MAP.items()
        ]
    )
    for source_split, destination_split, image_dir, label_dir in source_splits:
        if not image_dir.exists():
            continue
        destination_images = args.out / "images" / destination_split
        destination_labels = args.out / "labels" / destination_split
        destination_images.mkdir(parents=True, exist_ok=True)
        destination_labels.mkdir(parents=True, exist_ok=True)
        for image in sorted(image_dir.iterdir()):
            if image.suffix.lower() not in IMAGE_EXTS:
                continue
            label = label_dir / f"{image.stem}.txt"
            if not label.exists():
                raise SystemExit(f"Missing label for {image}")
            stem = f"{args.name}_{image.stem}"
            shutil.copy2(image, destination_images / f"{stem}{image.suffix.lower()}")
            (destination_labels / f"{stem}.txt").write_text(normalized_labels(label), encoding="utf-8")
            imported[destination_split] += 1

    config = {
        "path": args.out.as_posix(),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
    }
    metadata = {
        "name": args.name,
        "source_url": args.url,
        "license": args.license,
        "environment": args.environment,
        "class_mapping": "all source classes mapped to cow (class 0)",
        "images": imported,
    }
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "data.yaml").write_text(yaml.safe_dump(config, sort_keys=False), encoding="utf-8")
    (args.out / "source.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"Imported {sum(imported.values())} labeled images to {args.out}")
    print(f"Splits: {imported}")


if __name__ == "__main__":
    main()

