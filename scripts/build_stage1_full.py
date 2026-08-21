"""Build the full cow-only Stage 1 dataset from approved components.

The builder normalizes every label to class 0 (cow), removes exact duplicate
images, and assigns splits by source group/video rather than by individual
frame. Pose sources contribute their documented bounding-box prefix only.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
from collections import Counter
from pathlib import Path


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("data/active/stage1_full"))
    parser.add_argument(
        "--video-source",
        type=Path,
        default=Path("data/sources/stage1_video_full_autolabel_v1"),
    )
    parser.add_argument(
        "--exclude-hashes",
        type=Path,
        default=Path("data/reports/stage1_full_excluded_hashes.json"),
    )
    return parser.parse_args()


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def split_for(group: str) -> str:
    bucket = int(hashlib.sha256(group.encode("utf-8")).hexdigest()[:8], 16) % 100
    return "train" if bucket < 80 else "val" if bucket < 90 else "test"


def link_or_copy(source: Path, destination: Path) -> None:
    try:
        os.link(source, destination)
    except OSError:
        shutil.copy2(source, destination)


def label_for(image: Path) -> Path:
    parts = list(image.parts)
    index = len(parts) - 1 - parts[::-1].index("images")
    parts[index] = "labels"
    parts[-1] = f"{image.stem}.txt"
    return Path(*parts)


def image_pairs(root: Path):
    for image in sorted(root.rglob("*")):
        if not image.is_file() or image.suffix.lower() not in IMAGE_EXTS or "images" not in image.parts:
            continue
        label = label_for(image)
        if label.exists():
            yield image, label


def detection_lines(label: Path) -> list[str]:
    lines = []
    for raw in label.read_text(encoding="utf-8").splitlines():
        values = raw.split()
        if not values:
            continue
        if len(values) != 5:
            raise ValueError(f"Expected detection label with 5 values: {label}")
        coordinates = [float(value) for value in values[1:5]]
        if not all(0.0 <= value <= 1.0 for value in coordinates):
            raise ValueError(f"Coordinate outside 0..1: {label}")
        lines.append("0 " + " ".join(f"{value:.6f}" for value in coordinates))
    return lines


def pose_bbox_lines(label: Path) -> list[str]:
    lines = []
    for raw in label.read_text(encoding="utf-8").splitlines():
        values = raw.split()
        if not values:
            continue
        if len(values) < 8:
            raise ValueError(f"Invalid pose label: {label}")
        coordinates = [float(value) for value in values[1:5]]
        if not all(0.0 <= value <= 1.0 for value in coordinates):
            raise ValueError(f"Coordinate outside 0..1: {label}")
        lines.append("0 " + " ".join(f"{value:.6f}" for value in coordinates))
    return lines


def active_group_map(root: Path) -> dict[str, str]:
    manifest = json.loads((root / "curation_manifest.json").read_text(encoding="utf-8"))
    return {Path(item["output_image"]).name: str(item["group"]) for item in manifest["items"]}


def candidates(video_source: Path):
    active = Path("data/sources/stage1_detection_curated_v2_seed")
    group_map = active_group_map(active)
    for image, label in image_pairs(active):
        yield "active_curated", group_map[image.name], image, detection_lines(label)

    jxcow = Path("data/sources/jxcow_benchmark_clean/stage1_detection")
    for image, label in image_pairs(jxcow):
        match = re.match(r"jxcow_(JX-\d+)_frame_", image.stem)
        group = f"jxcow:{match.group(1) if match else image.stem}"
        yield "jxcow", group, image, detection_lines(label)

    for dataset in ("animalpose_cow20", "ap10k_cow17"):
        root = Path("data/active/stage3") / {
            "animalpose_cow20": "cow20_animalpose",
            "ap10k_cow17": "cow17_ap10k",
        }[dataset]
        for image, label in image_pairs(root):
            yield f"pose_bbox:{dataset}", f"{dataset}:{image.stem}", image, pose_bbox_lines(label)

    cbvd_ava = Path("data/sources/cbvd5_ava_detection")
    for image, label in image_pairs(cbvd_ava):
        match = re.match(r"cbvd5_ava_(\d+)_", image.stem)
        group = f"cbvd5_ava:{match.group(1) if match else image.stem}"
        yield "cbvd5_ava_ground_truth", group, image, detection_lines(label)

    progress = video_source / "progress.jsonl"
    if not progress.exists():
        raise FileNotFoundError(f"Video source is incomplete: {progress}")
    for raw in progress.read_text(encoding="utf-8").splitlines():
        record = json.loads(raw)
        if record.get("status") != "kept":
            continue
        if record.get("flags"):
            # Conservative purity rule: even a likely false non-cow COCO
            # prediction excludes the whole frame from the ACTIVE build.
            continue
        image = Path(record["image"])
        label = Path(record["label"])
        yield (
            f'video:{record["category"]}',
            f'video:{record["video_sha256"]}',
            image,
            detection_lines(label),
        )


def main() -> None:
    args = parse_args()
    if args.out.exists() and any(args.out.rglob("*")):
        raise SystemExit(f"Output must be empty: {args.out}")
    args.out.mkdir(parents=True, exist_ok=True)

    excluded_hashes: set[str] = set()
    if args.exclude_hashes.exists():
        excluded_hashes = set(
            json.loads(args.exclude_hashes.read_text(encoding="utf-8")).get("sha256", [])
        )

    seen_hashes: set[str] = set()
    manifest: list[dict] = []
    duplicate_count = 0
    audit_excluded_count = 0
    for source, group, image, lines in candidates(args.video_source):
        if not lines:
            continue
        digest = sha256(image)
        if digest in excluded_hashes:
            audit_excluded_count += 1
            continue
        if digest in seen_hashes:
            duplicate_count += 1
            continue
        seen_hashes.add(digest)
        split = split_for(group)
        filename = f"cow_{digest[:20]}{image.suffix.lower()}"
        output_image = args.out / "images" / split / filename
        output_label = args.out / "labels" / split / f"{Path(filename).stem}.txt"
        output_image.parent.mkdir(parents=True, exist_ok=True)
        output_label.parent.mkdir(parents=True, exist_ok=True)
        link_or_copy(image, output_image)
        output_label.write_text("\n".join(lines) + "\n", encoding="utf-8")
        manifest.append(
            {
                "source": source,
                "group": group,
                "sha256": digest,
                "split": split,
                "boxes": len(lines),
                "source_image": image.as_posix(),
                "output_image": output_image.as_posix(),
            }
        )

    summary = {
        "images": len(manifest),
        "boxes": sum(item["boxes"] for item in manifest),
        "exact_duplicates_removed": duplicate_count,
        "second_audit_excluded": audit_excluded_count,
        "by_source": dict(Counter(item["source"] for item in manifest)),
        "by_split": dict(Counter(item["split"] for item in manifest)),
        "groups_by_split": {
            split: len({item["group"] for item in manifest if item["split"] == split})
            for split in ("train", "val", "test")
        },
    }
    (args.out / "data.yaml").write_text(
        f"path: {args.out.resolve().as_posix()}\ntrain: images/train\nval: images/val\n"
        "test: images/test\nnames:\n  0: cow\n",
        encoding="utf-8",
    )
    (args.out / "manifest.json").write_text(
        json.dumps({"summary": summary, "items": manifest}, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

