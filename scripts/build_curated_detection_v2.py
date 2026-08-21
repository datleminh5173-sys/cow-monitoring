"""Build a cow-only Stage 1 dataset from explicitly trusted sources.

All source class IDs are mapped to class 0 only after the source itself has been
approved as cow-only. Exact duplicate images are removed, related video/frame
groups stay in one split, and large frame groups are capped to reduce temporal
redundancy.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
from collections import Counter, defaultdict
from pathlib import Path

import yaml


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--sources", nargs="+", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--max-per-group", type=int, default=60)
    return parser.parse_args()


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def link_or_copy(source: Path, destination: Path) -> None:
    try:
        os.link(source, destination)
    except OSError:
        shutil.copy2(source, destination)


def find_pairs(root: Path):
    for image in sorted(root.rglob("*")):
        if not image.is_file() or image.suffix.lower() not in IMAGE_EXTS:
            continue
        if "images" not in image.parts:
            continue
        parts = list(image.parts)
        image_index = len(parts) - 1 - parts[::-1].index("images")
        label_parts = parts[:]
        label_parts[image_index] = "labels"
        label_parts[-1] = f"{image.stem}.txt"
        label = Path(*label_parts)
        if not label.exists():
            continue
        yield image, label


def source_group(source_name: str, stem: str) -> str:
    base = stem.split(".rf.", 1)[0]
    if source_name == "indoor_barn_zenodo":
        base = re.sub(r"_frame_\d+.*$", "", base)
    elif source_name == "occlusion_8calves_amfeed":
        base = "amfeed_camera_sequence"
    elif source_name == "stage1_mount_cattle_multiview":
        match = re.search(r"(\d+)$", base)
        base = f"frame_group_{int(match.group(1)) // 10}" if match else base
    elif source_name == "cbvd5_multi_cow_actions":
        match = re.match(r"cbvd5_(\d+)_", base)
        base = f"video_{match.group(1)}" if match else base
    return f"{source_name}:{base}"


def split_for(group: str) -> str:
    bucket = int(hashlib.sha1(group.encode()).hexdigest(), 16) % 100
    return "train" if bucket < 75 else "val" if bucket < 88 else "test"


def normalized_labels(label: Path) -> list[str]:
    output = []
    seen = set()
    for line_number, line in enumerate(label.read_text(encoding="utf-8").splitlines(), 1):
        parts = line.split()
        if not parts:
            continue
        if len(parts) != 5:
            raise ValueError(f"Non-detection label {label}:{line_number}")
        values = [float(value) for value in parts[1:]]
        if not all(0 < value <= 1 for value in values):
            raise ValueError(f"Out-of-range bbox {label}:{line_number}")
        normalized = "0 " + " ".join(f"{value:.6f}" for value in values)
        if normalized not in seen:
            output.append(normalized)
            seen.add(normalized)
    return output


def evenly_cap(items: list[dict], limit: int) -> list[dict]:
    if len(items) <= limit:
        return items
    indices = {round(i * (len(items) - 1) / (limit - 1)) for i in range(limit)}
    return [items[index] for index in sorted(indices)]


def main() -> None:
    args = parse_args()
    if args.out.exists():
        raise SystemExit(f"Output already exists: {args.out}")
    if args.max_per_group < 2:
        raise SystemExit("--max-per-group must be at least 2")

    by_hash = {}
    source_counts = Counter()
    for source in args.sources:
        if not source.exists():
            raise SystemExit(f"Missing trusted source: {source}")
        for image, label in find_pairs(source):
            digest = sha256(image)
            source_counts[f"{source.name}:input"] += 1
            candidate = {
                "source": source.name,
                "image": image,
                "label": label,
                "hash": digest,
                "group": source_group(source.name, image.stem),
            }
            by_hash.setdefault(digest, candidate)

    groups = defaultdict(list)
    for item in by_hash.values():
        groups[item["group"]].append(item)
    selected = []
    dropped_temporal = 0
    for group, items in sorted(groups.items()):
        ordered = sorted(items, key=lambda item: item["image"].name)
        kept = evenly_cap(ordered, args.max_per_group)
        selected.extend(kept)
        dropped_temporal += len(ordered) - len(kept)

    manifest = {
        "policy": "cow-only trusted sources; source classes remapped to cow; exact dedup; grouped split; temporal cap",
        "sources": [source.as_posix() for source in args.sources],
        "input_images": sum(source_counts.values()),
        "unique_images": len(by_hash),
        "exact_duplicates_removed": sum(source_counts.values()) - len(by_hash),
        "temporal_redundancy_removed": dropped_temporal,
        "max_per_group": args.max_per_group,
        "splits": Counter(),
        "source_output_counts": Counter(),
        "instances": 0,
        "items": [],
    }
    for split in ("train", "val", "test"):
        (args.out / "images" / split).mkdir(parents=True)
        (args.out / "labels" / split).mkdir(parents=True)

    for item in sorted(selected, key=lambda value: (value["group"], value["image"].name)):
        split = split_for(item["group"])
        labels = normalized_labels(item["label"])
        if not labels:
            continue
        stem = f"cow_{item['hash'][:20]}"
        destination_image = args.out / "images" / split / f"{stem}{item['image'].suffix.lower()}"
        destination_label = args.out / "labels" / split / f"{stem}.txt"
        link_or_copy(item["image"], destination_image)
        destination_label.write_text("\n".join(labels) + "\n", encoding="utf-8")
        manifest["splits"][split] += 1
        manifest["source_output_counts"][item["source"]] += 1
        manifest["instances"] += len(labels)
        manifest["items"].append(
            {
                "hash": item["hash"],
                "source": item["source"],
                "group": item["group"],
                "split": split,
                "source_image": item["image"].as_posix(),
                "output_image": destination_image.as_posix(),
                "instances": len(labels),
            }
        )

    manifest["splits"] = dict(manifest["splits"])
    manifest["source_output_counts"] = dict(manifest["source_output_counts"])
    config = {
        "path": args.out.as_posix(),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
    }
    (args.out / "data.yaml").write_text(yaml.safe_dump(config, sort_keys=False), encoding="utf-8")
    (args.out / "curation_manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({key: value for key, value in manifest.items() if key != "items"}, indent=2))


if __name__ == "__main__":
    main()

