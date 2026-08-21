"""Build the train-ready detection dataset from clean and external sources."""

from __future__ import annotations

import argparse
import json
import os
import shutil
from pathlib import Path

import yaml


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="data/stage1_detection_clean", type=Path)
    parser.add_argument("--external", nargs="+", required=True, type=Path)
    parser.add_argument("--out", default="data/stage1_detection_merged", type=Path)
    return parser.parse_args()


def link_or_copy(source: Path, destination: Path) -> None:
    try:
        os.link(source, destination)
    except OSError:
        shutil.copy2(source, destination)


def add_split(source_root: Path, source_split: str, output_root: Path, output_split: str) -> int:
    image_dir = source_root / "images" / source_split
    label_dir = source_root / "labels" / source_split
    if not image_dir.exists():
        return 0
    destination_images = output_root / "images" / output_split
    destination_labels = output_root / "labels" / output_split
    destination_images.mkdir(parents=True, exist_ok=True)
    destination_labels.mkdir(parents=True, exist_ok=True)
    count = 0
    for image in sorted(image_dir.iterdir()):
        if image.suffix.lower() not in IMAGE_EXTS:
            continue
        label = label_dir / f"{image.stem}.txt"
        if not label.exists():
            raise SystemExit(f"Missing label for {image}")
        destination_image = destination_images / image.name
        destination_label = destination_labels / label.name
        if destination_image.exists() or destination_label.exists():
            raise SystemExit(f"Name collision while importing {image}")
        link_or_copy(image, destination_image)
        link_or_copy(label, destination_label)
        count += 1
    return count


def main() -> None:
    args = parse_args()
    if args.out.exists():
        raise SystemExit(f"Output already exists: {args.out}")
    counts = {"train": 0, "val": 0, "test": 0}
    for split in counts:
        counts[split] += add_split(args.base, split, args.out, split)
    external_counts = {}
    for source in args.external:
        imported = sum(add_split(source, split, args.out, "train") for split in ("train", "val", "test"))
        external_counts[source.as_posix()] = imported
        counts["train"] += imported

    config = {
        "path": args.out.as_posix(),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
    }
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "data.yaml").write_text(yaml.safe_dump(config, sort_keys=False), encoding="utf-8")
    (args.out / "sources.json").write_text(
        json.dumps({"base": args.base.as_posix(), "external_train_only": external_counts, "counts": counts}, indent=2),
        encoding="utf-8",
    )
    print(f"Built {args.out} with splits: {counts}")


if __name__ == "__main__":
    main()

