"""Extract only cow pose annotations from AP-10K split 1."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from collections import defaultdict
from pathlib import Path

import yaml


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--annotations", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    return parser.parse_args()


def digest(path: Path) -> str:
    value = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            value.update(chunk)
    return value.hexdigest()


def image_path(root: Path, file_name: str) -> Path:
    path = root / file_name
    if not path.exists():
        raise FileNotFoundError(path)
    return path


def main() -> None:
    args = parse_args()
    splits = {
        "train": args.annotations / "ap10k-train-split1.json",
        "val": args.annotations / "ap10k-val-split1.json",
        "test": args.annotations / "ap10k-test-split1.json",
    }
    if args.out.exists():
        raise SystemExit(f"Output already exists: {args.out}")

    seen_hashes: set[str] = set()
    counts = {split: 0 for split in splits}
    instances = 0
    skipped_duplicates = 0
    annotations_manifest = []

    for split, annotation_path in splits.items():
        coco = json.loads(annotation_path.read_text(encoding="utf-8"))
        categories = {item["id"]: item.get("name", "").lower() for item in coco["categories"]}
        cow_ids = {category_id for category_id, name in categories.items() if name == "cow"}
        if not cow_ids:
            raise SystemExit(f"No cow category in {annotation_path}")

        images = {item["id"]: item for item in coco["images"]}
        grouped: dict[int, list[dict]] = defaultdict(list)
        for annotation in coco["annotations"]:
            if annotation.get("category_id") in cow_ids:
                grouped[annotation["image_id"]].append(annotation)

        image_out = args.out / "images" / split
        label_out = args.out / "labels" / split
        image_out.mkdir(parents=True, exist_ok=True)
        label_out.mkdir(parents=True, exist_ok=True)

        for image_id, animal_annotations in grouped.items():
            metadata = images[image_id]
            source = image_path(args.source, metadata["file_name"])
            image_hash = digest(source)
            if image_hash in seen_hashes:
                skipped_duplicates += 1
                continue
            seen_hashes.add(image_hash)

            width = float(metadata["width"])
            height = float(metadata["height"])
            stem = f"ap10k_{image_id:06d}_{source.stem}"
            shutil.copy2(source, image_out / f"{stem}{source.suffix.lower()}")
            lines = []
            for annotation in animal_annotations:
                keypoints = annotation.get("keypoints", [])
                if len(keypoints) != 51:
                    continue
                values = [
                    0.0,
                    (annotation["bbox"][0] + annotation["bbox"][2] / 2) / width,
                    (annotation["bbox"][1] + annotation["bbox"][3] / 2) / height,
                    annotation["bbox"][2] / width,
                    annotation["bbox"][3] / height,
                ]
                for x, y, visibility in zip(keypoints[0::3], keypoints[1::3], keypoints[2::3]):
                    values.extend([x / width, y / height, min(float(visibility), 2.0)] if visibility > 0 else [0.0, 0.0, 0.0])
                lines.append(" ".join(f"{value:.6f}" for value in values))
            if not lines:
                (image_out / f"{stem}{source.suffix.lower()}").unlink()
                continue
            (label_out / f"{stem}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
            counts[split] += 1
            instances += len(lines)
            annotations_manifest.append({"split": split, "source": metadata["file_name"], "instances": len(lines)})

    config = {"path": args.out.as_posix(), "train": "images/train", "val": "images/val", "test": "images/test", "names": {0: "cow"}, "kpt_shape": [17, 3]}
    (args.out / "data.yaml").write_text(yaml.safe_dump(config, sort_keys=False), encoding="utf-8")
    (args.out / "source.json").write_text(json.dumps({"name": "AP-10K cow subset", "source": "https://github.com/AlexTheBad/AP-10K", "license": "MIT (as stated by AP-10K annotations)", "counts": counts, "instances": instances, "duplicate_images_removed": skipped_duplicates, "items": annotations_manifest}, indent=2), encoding="utf-8")
    print(f"Images: {counts}, instances: {instances}, duplicates removed: {skipped_duplicates}")


if __name__ == "__main__":
    main()

