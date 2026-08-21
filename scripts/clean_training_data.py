"""Remove exact duplicate image/label pairs and scope generic filenames.

The operation is limited to train-ready YOLO datasets. Source archives and
training outputs are intentionally outside the default roots.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
DEFAULT_ROOTS = (
    Path("data/stage1_detection_ready"),
    Path("data/stage3_pose_ready"),
    Path("data/stage3_pose_external/ap10k_cow17"),
    Path("data/stage3_pose_external/animalpose_cow20"),
)


def digest(path: Path) -> str:
    hasher = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(block)
    return hasher.hexdigest()


def clean_root(root: Path, apply: bool) -> dict:
    report = {"root": str(root), "duplicates_removed": 0, "renamed": 0, "missing_labels": 0}
    if not root.exists():
        report["missing"] = True
        return report

    prefix = {
        "detection_expanded_v2": "detect",
        "pose_clean": "pose",
        "ap10k_cow17": "ap10k",
        "animalpose_cow20": "animalpose",
    }.get(root.name, root.name)

    seen: dict[str, Path] = {}
    for split_dir in sorted((root / "images").glob("*")):
        if not split_dir.is_dir():
            continue
        label_dir = root / "labels" / split_dir.name
        for image in sorted(split_dir.iterdir()):
            if image.suffix.lower() not in IMAGE_EXTS:
                continue
            key = digest(image)
            if key in seen:
                label = label_dir / f"{image.stem}.txt"
                if apply:
                    image.unlink()
                    if label.exists():
                        label.unlink()
                report["duplicates_removed"] += 1
                continue
            seen[key] = image

            if image.stem.startswith(("detect_", "pose_", "ap10k_", "animalpose_")):
                continue
            label = label_dir / f"{image.stem}.txt"
            new_stem = f"{prefix}_{image.stem}"
            new_image = image.with_name(new_stem + image.suffix.lower())
            new_label = label.with_name(new_stem + ".txt")
            if not label.exists():
                report["missing_labels"] += 1
                continue
            if apply:
                image.rename(new_image)
                label.rename(new_label)
            report["renamed"] += 1

    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="perform deletions and renames")
    parser.add_argument("--root", action="append", type=Path, dest="roots")
    args = parser.parse_args()
    roots = args.roots or list(DEFAULT_ROOTS)
    reports = [clean_root(root, args.apply) for root in roots]
    output = Path("runs/pipeline/data_cleanup.json")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({"applied": args.apply, "datasets": reports}, indent=2), encoding="utf-8")
    print(json.dumps({"applied": args.apply, "datasets": reports}, indent=2))


if __name__ == "__main__":
    main()

