"""Build the expanded cow-only Stage 1 V7 dataset from all approved components.

Normalizes every label to class 0 (cow), removes exact duplicate images via sha256 hashing,
and assigns splits (train 80% / val 10% / test 10%) by source group/video to prevent leakage.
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
    parser.add_argument("--out", type=Path, default=Path("data/active/stage1_v7"))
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


def label_for(image: Path) -> Path | None:
    parts = list(image.parts)
    if "images" in parts:
        index = len(parts) - 1 - parts[::-1].index("images")
        parts[index] = "labels"
        parts[-1] = f"{image.stem}.txt"
        lbl = Path(*parts)
        if lbl.exists():
            return lbl

    # Fallback check same folder or adjacent labels folder
    adjacent_lbl = image.parent.parent / "labels" / f"{image.stem}.txt"
    if adjacent_lbl.exists():
        return adjacent_lbl

    same_folder_lbl = image.with_suffix(".txt")
    if same_folder_lbl.exists():
        return same_folder_lbl

    return None


def image_pairs(root: Path):
    if not root.exists():
        return
    for image in sorted(root.rglob("*")):
        if not image.is_file() or image.suffix.lower() not in IMAGE_EXTS:
            continue
        label = label_for(image)
        if label and label.exists():
            yield image, label


def detection_lines(label: Path) -> list[str]:
    lines = []
    for raw in label.read_text(encoding="utf-8").splitlines():
        values = raw.split()
        if not values:
            continue
        if len(values) != 5:
            continue
        try:
            coordinates = [float(value) for value in values[1:5]]
        except ValueError:
            continue

        # Clamp tiny precision errors
        coordinates = [max(0.0, min(1.0, v)) for v in coordinates]
        lines.append("0 " + " ".join(f"{value:.6f}" for value in coordinates))
    return lines


def pose_bbox_lines(label: Path) -> list[str]:
    lines = []
    for raw in label.read_text(encoding="utf-8").splitlines():
        values = raw.split()
        if not values or len(values) < 5:
            continue
        try:
            coordinates = [float(value) for value in values[1:5]]
        except ValueError:
            continue

        coordinates = [max(0.0, min(1.0, v)) for v in coordinates]
        lines.append("0 " + " ".join(f"{value:.6f}" for value in coordinates))
    return lines


def active_group_map(root: Path) -> dict[str, str]:
    manifest_file = root / "curation_manifest.json"
    if not manifest_file.exists():
        return {}
    manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    return {Path(item["output_image"]).name: str(item["group"]) for item in manifest.get("items", [])}


def candidates(video_source: Path):
    # 1. Curated Seed Dataset
    active = Path("data/sources/stage1_detection_curated_v2_seed")
    group_map = active_group_map(active)
    for image, label in image_pairs(active):
        group = group_map.get(image.name, f"seed:{image.stem}")
        yield "active_curated", group, image, detection_lines(label)

    # 2. JXCOW Benchmark Clean
    jxcow = Path("data/sources/jxcow_benchmark_clean")
    for image, label in image_pairs(jxcow):
        match = re.match(r"jxcow_(JX-\d+)_frame_", image.stem)
        group = f"jxcow:{match.group(1) if match else image.stem}"
        yield "jxcow", group, image, detection_lines(label)

    # 3. CBVD5 AVA Detection
    cbvd_ava = Path("data/sources/cbvd5_ava_detection")
    for image, label in image_pairs(cbvd_ava):
        match = re.match(r"cbvd5_ava_(\d+)_", image.stem)
        group = f"cbvd5_ava:{match.group(1) if match else image.stem}"
        yield "cbvd5_ava_gt", group, image, detection_lines(label)

    # 4. External Sources
    ext_src = Path("data/sources/external_sources")
    for image, label in image_pairs(ext_src):
        group = f"external:{image.parent.name}_{image.stem}"
        yield "external_sources", group, image, detection_lines(label)

    # 5. Clean YOLO Cow Dataset
    clean_yolo = Path("data/sources/cow_dataset_clean_yolo")
    for image, label in image_pairs(clean_yolo):
        group = f"clean_yolo:{image.stem}"
        yield "cow_dataset_clean_yolo", group, image, detection_lines(label)

    # 6. Archive Detection Cow v1
    archive_v1 = Path("data/sources/archive_detection_cow_v1")
    for image, label in image_pairs(archive_v1):
        group = f"archive_v1:{image.stem}"
        yield "archive_v1", group, image, detection_lines(label)

    # 7. Self-collected Cow Only
    self_collected = Path("data/sources/self_collected_cow_only")
    for image, label in image_pairs(self_collected):
        group = f"self_collected:{image.stem}"
        yield "self_collected", group, image, detection_lines(label)

    # 8. Stage 1 Mount Cattle Multiview
    multiview = Path("data/sources/stage1_mount_cattle_multiview")
    for image, label in image_pairs(multiview):
        group = f"multiview:{image.stem}"
        yield "stage1_multiview", group, image, detection_lines(label)

    # 9. Stage 4 Thermal Reference
    thermal = Path("data/sources/stage4_thermal_reference")
    for image, label in image_pairs(thermal):
        group = f"thermal:{image.stem}"
        yield "stage4_thermal", group, image, detection_lines(label)

    # 10. Pose datasets (BBoxes)
    for dataset in ("animalpose_cow20", "ap10k_cow17"):
        root = Path("data/active/stage3") / {
            "animalpose_cow20": "cow20_animalpose",
            "ap10k_cow17": "cow17_ap10k",
        }[dataset]
        for image, label in image_pairs(root):
            yield f"pose_bbox:{dataset}", f"{dataset}:{image.stem}", image, pose_bbox_lines(label)

    # 11. Video Autolabel Full v1
    progress = video_source / "progress.jsonl"
    if progress.exists():
        for raw in progress.read_text(encoding="utf-8").splitlines():
            try:
                record = json.loads(raw)
            except Exception:
                continue
            if record.get("status") != "kept":
                continue
            if record.get("flags"):
                continue
            image = Path(record["image"])
            label = Path(record["label"])
            if image.exists() and label.exists():
                yield (
                    f'video:{record.get("category", "gen")}',
                    f'video:{record.get("video_sha256", image.stem)}',
                    image,
                    detection_lines(label),
                )


def main() -> None:
    args = parse_args()
    if args.out.exists():
        print(f"Cleaning existing output directory: {args.out}")
        shutil.rmtree(args.out)
    args.out.mkdir(parents=True, exist_ok=True)

    excluded_hashes: set[str] = set()
    if args.exclude_hashes.exists():
        try:
            excluded_hashes = set(
                json.loads(args.exclude_hashes.read_text(encoding="utf-8")).get("sha256", [])
            )
        except Exception:
            pass

    seen_hashes: set[str] = set()
    manifest: list[dict] = []
    duplicate_count = 0
    audit_excluded_count = 0

    print("Building stage1_v7 dataset from all candidates...")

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
    print("\n================ STAGE1_V7 DATASET SUMMARY ================")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

