"""Build a leak-free YOLO detection dataset from the current detection data."""

from __future__ import annotations

import argparse
import hashlib
import json
import random
import re
import shutil
from collections import defaultdict
from pathlib import Path

import yaml


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path("data/source_detection"))
    parser.add_argument("--out", type=Path, default=Path("data/stage1_detection_clean"))
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--train-ratio", type=float, default=0.70)
    parser.add_argument("--val-ratio", type=float, default=0.15)
    return parser.parse_args()


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def collect(source: Path) -> dict[str, list[tuple[Path, Path, str]]]:
    groups: dict[str, list[tuple[Path, Path, str]]] = defaultdict(list)
    for split in ("train", "val", "test"):
        image_dir = source / "images" / split
        label_dir = source / "labels" / split
        for image in sorted(image_dir.iterdir()):
            if image.suffix.lower() not in IMAGE_EXTS:
                continue
            label = label_dir / f"{image.stem}.txt"
            if not label.exists():
                raise SystemExit(f"Missing label for {image}")
            groups[sha256(image)].append((image, label, split))
    return groups


def original_group(items: list[tuple[Path, Path, str]]) -> str:
    stem = sorted(items, key=lambda item: item[0].as_posix())[0][0].stem
    stem = re.sub(r"^[ABC]_", "", stem)
    return stem.split(".rf.", 1)[0]


def merged_labels(items: list[tuple[Path, Path, str]]) -> list[str]:
    lines = []
    seen = set()
    for _, label, _ in items:
        for line in label.read_text(encoding="utf-8").splitlines():
            normalized = " ".join(line.split())
            if not normalized or normalized in seen:
                continue
            parts = normalized.split()
            if len(parts) != 5:
                raise SystemExit(f"Invalid detection label in {label}: {normalized}")
            seen.add(normalized)
            lines.append(normalized)
    return lines


def split_names(count: int, train_ratio: float, val_ratio: float) -> list[str]:
    train_count = round(count * train_ratio)
    val_count = round(count * val_ratio)
    return ["train"] * train_count + ["val"] * val_count + ["test"] * (count - train_count - val_count)


def main() -> None:
    args = parse_args()
    if args.out.exists():
        raise SystemExit(f"Output already exists: {args.out}. Remove it explicitly before rebuilding.")
    if not 0 < args.train_ratio < 1 or not 0 < args.val_ratio < 1:
        raise SystemExit("Split ratios must be between 0 and 1.")
    if args.train_ratio + args.val_ratio >= 1:
        raise SystemExit("Train and validation ratios must leave room for test data.")

    content_groups = collect(args.source)
    source_groups = sorted({original_group(items) for items in content_groups.values()})
    random.Random(args.seed).shuffle(source_groups)
    assignments = dict(
        zip(source_groups, split_names(len(source_groups), args.train_ratio, args.val_ratio), strict=True)
    )
    manifest = {
        "source": args.source.as_posix(),
        "seed": args.seed,
        "source_images": sum(len(items) for items in content_groups.values()),
        "unique_images": len(content_groups),
        "source_groups": len(source_groups),
        "duplicates_removed": sum(len(items) - 1 for items in content_groups.values()),
        "splits": {"train": 0, "val": 0, "test": 0},
        "items": [],
    }

    for split in ("train", "val", "test"):
        (args.out / "images" / split).mkdir(parents=True)
        (args.out / "labels" / split).mkdir(parents=True)

    for digest, items in sorted(content_groups.items()):
        group = original_group(items)
        split = assignments[group]
        representative = sorted(items, key=lambda item: item[0].as_posix())[0][0]
        stem = f"detect_{digest[:20]}"
        output_image = args.out / "images" / split / f"{stem}{representative.suffix.lower()}"
        output_label = args.out / "labels" / split / f"{stem}.txt"
        labels = merged_labels(items)
        shutil.copy2(representative, output_image)
        output_label.write_text("\n".join(labels) + ("\n" if labels else ""), encoding="utf-8")
        manifest["splits"][split] += 1
        manifest["items"].append(
            {
                "hash": digest,
                "split": split,
                "source_group": group,
                "output": output_image.as_posix(),
                "sources": [image.as_posix() for image, _, _ in items],
                "label_count": len(labels),
            }
        )

    config = {
        "path": args.out.as_posix(),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
    }
    (args.out / "data.yaml").write_text(yaml.safe_dump(config, sort_keys=False), encoding="utf-8")
    (args.out / "dedup_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Source images: {manifest['source_images']}")
    print(f"Unique images: {manifest['unique_images']}")
    print(f"Source groups: {manifest['source_groups']}")
    print(f"Duplicates removed: {manifest['duplicates_removed']}")
    print(f"Splits: {manifest['splits']}")
    print(f"Saved clean dataset: {args.out}")


if __name__ == "__main__":
    main()

