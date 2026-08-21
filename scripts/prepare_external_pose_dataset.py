"""Convert COCO-style animal keypoint datasets to YOLO pose format."""

from __future__ import annotations

import argparse
import hashlib
import json
import random
import shutil
from collections import defaultdict
from pathlib import Path

from PIL import Image


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--images", required=True, type=Path, help="Root folder containing source images.")
    parser.add_argument("--annotations", required=True, type=Path, help="COCO annotation JSON.")
    parser.add_argument("--out", required=True, type=Path, help="Output YOLO pose dataset folder.")
    parser.add_argument("--prefix", default="", help="Stable prefix for output names when importing multiple sources.")
    parser.add_argument(
        "--category",
        action="append",
        default=[],
        help="Category name to keep. Can be repeated. Defaults to cow/cattle/bovine/buffalo/ox/bull.",
    )
    parser.add_argument("--val-ratio", type=float, default=0.15)
    parser.add_argument("--test-ratio", type=float, default=0.10)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument(
        "--allow-missing",
        action="store_true",
        help="Keep converting even if annotation images are missing. By default missing images fail the run.",
    )
    return parser.parse_args()


def find_image(root: Path, file_name: str) -> Path | None:
    direct = root / file_name
    if direct.exists():
        return direct

    matches = list(root.rglob(Path(file_name).name))
    if len(matches) == 1:
        return matches[0]
    return None


def yolo_box(bbox: list[float], width: float, height: float) -> list[float]:
    x, y, w, h = bbox
    return [
        (x + w / 2) / width,
        (y + h / 2) / height,
        w / width,
        h / height,
    ]


def yolo_keypoints(keypoints: list[float], width: float, height: float) -> list[float]:
    out: list[float] = []
    if keypoints and isinstance(keypoints[0], list):
        triples = keypoints
    else:
        triples = zip(keypoints[0::3], keypoints[1::3], keypoints[2::3])
    for x, y, visible in triples:
        if visible <= 0:
            out.extend([0.0, 0.0, 0.0])
        else:
            out.extend([x / width, y / height, min(float(visible), 2.0)])
    return out


def file_hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def split_images(image_ids: list[int], val_ratio: float, test_ratio: float, seed: int) -> dict[int, str]:
    ids = image_ids[:]
    random.Random(seed).shuffle(ids)

    test_count = int(len(ids) * test_ratio)
    val_count = int(len(ids) * val_ratio)
    test_ids = set(ids[:test_count])
    val_ids = set(ids[test_count : test_count + val_count])

    return {
        image_id: "test" if image_id in test_ids else "val" if image_id in val_ids else "train"
        for image_id in ids
    }


def main() -> None:
    args = parse_args()
    categories = {c.lower() for c in args.category} or {"cow", "cattle", "bovine", "buffalo", "ox", "bull"}

    with args.annotations.open("r", encoding="utf-8") as f:
        coco = json.load(f)

    category_by_id = {item["id"]: item.get("name", "").lower() for item in coco.get("categories", [])}
    keep_category_ids = {
        cat_id
        for cat_id, name in category_by_id.items()
        if any(token in name for token in categories)
    }
    if not keep_category_ids:
        names = ", ".join(sorted(set(category_by_id.values())))
        raise SystemExit(f"No matching categories found. Available categories: {names}")

    raw_images = coco.get("images", [])
    if isinstance(raw_images, dict):
        image_names = {int(image_id): name for image_id, name in raw_images.items()}
        images = {
            image_id: {"id": image_id, "file_name": name}
            for image_id, name in image_names.items()
        }
    else:
        images = {item["id"]: item for item in raw_images}
    anns_by_image: dict[int, list[dict]] = defaultdict(list)
    max_keypoints = 0

    for ann in coco.get("annotations", []):
        if ann.get("category_id") not in keep_category_ids or not ann.get("keypoints"):
            continue
        anns_by_image[ann["image_id"]].append(ann)
        keypoints = ann["keypoints"]
        count = len(keypoints) if keypoints and isinstance(keypoints[0], list) else len(keypoints) // 3
        max_keypoints = max(max_keypoints, count)

    # Keep one representative per image content so near-identical copies cannot
    # land in different splits.
    unique_images: dict[str, int] = {}
    unique_annotations: dict[int, list[dict]] = {}
    missing_before_split: list[str] = []
    for image_id, annotations in anns_by_image.items():
        image = images.get(image_id)
        src = find_image(args.images, image["file_name"]) if image else None
        if src is None:
            missing_before_split.append(image["file_name"] if image else str(image_id))
            continue
        digest = file_hash(src)
        if digest not in unique_images:
            unique_images[digest] = image_id
            unique_annotations[image_id] = annotations
    anns_by_image = unique_annotations

    split_by_image = split_images(list(anns_by_image), args.val_ratio, args.test_ratio, args.seed)
    for split in ("train", "val", "test"):
        (args.out / "images" / split).mkdir(parents=True, exist_ok=True)
        (args.out / "labels" / split).mkdir(parents=True, exist_ok=True)

    copied = 0
    missing = len(missing_before_split)
    missing_files: list[str] = missing_before_split[:]
    labels = 0

    for image_id, annotations in anns_by_image.items():
        image = images.get(image_id)
        if not image:
            continue

        src = find_image(args.images, image["file_name"])
        if src is None:
            missing += 1
            missing_files.append(image["file_name"])
            continue

        split = split_by_image[image_id]
        dst_name = f"{args.prefix}{image_id}_{src.name}"
        shutil.copy2(src, args.out / "images" / split / dst_name)
        copied += 1

        width = float(image.get("width", 0))
        height = float(image.get("height", 0))
        if not width or not height:
            with Image.open(src) as opened:
                width, height = map(float, opened.size)
        label_lines = []
        for ann in annotations:
            if "bbox" not in ann:
                continue
            values = [0.0] + yolo_box(ann["bbox"], width, height) + yolo_keypoints(ann["keypoints"], width, height)
            label_lines.append(" ".join(f"{value:.6f}" for value in values))

        label_path = args.out / "labels" / split / f"{Path(dst_name).stem}.txt"
        label_path.write_text("\n".join(label_lines) + ("\n" if label_lines else ""), encoding="utf-8")
        labels += 1

    yaml_text = (
        f"path: {args.out.as_posix()}\n"
        "train: images/train\n"
        "val: images/val\n"
        "test: images/test\n"
        "names:\n"
        "  0: cow\n"
        f"kpt_shape: [{max_keypoints}, 3]\n"
    )
    (args.out / "data.yaml").write_text(yaml_text, encoding="utf-8")

    print(f"Created {args.out}")
    print(f"Copied images: {copied}")
    print(f"Label files: {labels}")
    print(f"Missing images: {missing}")
    print(f"Keypoints per instance: {max_keypoints}")

    if missing and not args.allow_missing:
        report = args.out / "missing_images.txt"
        report.write_text("\n".join(missing_files) + "\n", encoding="utf-8")
        raise SystemExit(
            f"Missing {missing} images. See {report}. "
            "Re-run with --allow-missing only if you intentionally want to skip them."
        )


if __name__ == "__main__":
    main()

