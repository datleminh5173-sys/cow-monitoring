"""Build a deduplicated cow detection dataset for YOLO26m.

The input roots are explicit on purpose: only existing YOLO image/label pairs
are included. Pose labels contribute their first four box coordinates; all
classes are normalized to the single detection class ``cow``.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import shutil
from collections import Counter
from pathlib import Path


IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
SPLITS = {"train", "val", "test"}

SOURCE_ROOTS = [
    ("stage1_v7", Path("data/active/stage1_v7")),
    ("stage3_v7_pose", Path("data/active/stage3_v7_pose")),
    ("stage3_expanded_pose", Path("data/active/stage3_expanded")),
    ("stage3_pose_variants", Path("data/active/stage3")),
    ("cvb11_behavior", Path("data/active/stage4/cvb11_actions")),
    (
        "zenodo_dairy_behavior",
        Path("data/sources/zenodo_dairy_behaviour/extracted/CowAnalysis_Dataset"),
    ),
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--out", type=Path, default=Path("data/active/detect_v6_1_yolo26m")
    )
    return parser.parse_args()


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(4 * 1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def link_or_copy(source: Path, destination: Path) -> str:
    try:
        os.link(source, destination)
        return "hardlink"
    except OSError:
        shutil.copy2(source, destination)
        return "copy"


def label_for(image: Path) -> Path | None:
    parts = list(image.parts)
    if "images" not in parts:
        return None
    index = len(parts) - 1 - parts[::-1].index("images")
    parts[index] = "labels"
    parts[-1] = f"{image.stem}.txt"
    label = Path(*parts)
    return label if label.exists() else None


def split_for(image: Path, root: Path, source: str) -> str:
    parts = {part.lower() for part in image.relative_to(root).parts}
    if "valid" in parts:
        return "val"
    for split in SPLITS:
        if split in parts:
            return split
    group = f"{source}:{image.relative_to(root).parent.as_posix()}"
    bucket = int(hashlib.sha256(group.encode("utf-8")).hexdigest()[:8], 16) % 100
    return "train" if bucket < 80 else "val" if bucket < 90 else "test"


def detection_lines(label: Path) -> tuple[list[str], int]:
    output: list[str] = []
    invalid = 0
    for raw in label.read_text(encoding="utf-8", errors="ignore").splitlines():
        values = raw.split()
        if not values or values[0].startswith("#"):
            continue
        if len(values) < 5:
            invalid += 1
            continue
        try:
            coordinates = [float(value) for value in values[1:5]]
        except ValueError:
            invalid += 1
            continue
        if not all(math.isfinite(value) and 0.0 <= value <= 1.0 for value in coordinates):
            invalid += 1
            continue
        if coordinates[2] <= 0.0 or coordinates[3] <= 0.0:
            invalid += 1
            continue
        output.append("0 " + " ".join(f"{value:.6f}" for value in coordinates))
    return output, invalid


def candidates():
    for source, root in SOURCE_ROOTS:
        if not root.exists():
            continue
        for image in sorted(root.rglob("*")):
            if not image.is_file() or image.suffix.lower() not in IMAGE_EXTS:
                continue
            label = label_for(image)
            if label is None:
                continue
            lines, invalid = detection_lines(label)
            if lines:
                yield source, root, image, label, lines, invalid


def main() -> None:
    args = parse_args()
    if args.out.exists() and any(args.out.iterdir()):
        raise SystemExit(f"Output must be new or empty: {args.out}")
    args.out.mkdir(parents=True, exist_ok=True)

    seen: set[str] = set()
    items: list[dict[str, object]] = []
    duplicates = 0
    invalid_lines = 0
    storage = Counter()
    for source, root, image, label, lines, invalid in candidates():
        invalid_lines += invalid
        digest = sha256(image)
        if digest in seen:
            duplicates += 1
            continue
        seen.add(digest)
        split = split_for(image, root, source)
        filename = f"cow_{digest[:24]}{image.suffix.lower()}"
        output_image = args.out / "images" / split / filename
        output_label = args.out / "labels" / split / f"{Path(filename).stem}.txt"
        output_image.parent.mkdir(parents=True, exist_ok=True)
        output_label.parent.mkdir(parents=True, exist_ok=True)
        storage[link_or_copy(image, output_image)] += 1
        output_label.write_text("\n".join(lines) + "\n", encoding="utf-8")
        items.append(
            {
                "source": source,
                "source_image": image.as_posix(),
                "source_label": label.as_posix(),
                "output_image": output_image.as_posix(),
                "sha256": digest,
                "split": split,
                "boxes": len(lines),
            }
        )

    summary = {
        "dataset": "cow_detection_v6_1_yolo26m",
        "images": len(items),
        "boxes": sum(int(item["boxes"]) for item in items),
        "exact_duplicates_removed": duplicates,
        "invalid_label_lines_skipped": invalid_lines,
        "by_source": dict(Counter(str(item["source"]) for item in items)),
        "by_split": dict(Counter(str(item["split"]) for item in items)),
        "boxes_by_split": {
            split: sum(int(item["boxes"]) for item in items if item["split"] == split)
            for split in ("train", "val", "test")
        },
        "storage": dict(storage),
        "class_names": ["cow"],
        "model_target": "YOLO26m / yolo26m.pt",
    }
    (args.out / "data.yaml").write_text(
        f"path: {args.out.resolve().as_posix()}\n"
        "train: images/train\nval: images/val\ntest: images/test\n"
        "names:\n  0: cow\n",
        encoding="utf-8",
    )
    (args.out / "manifest.json").write_text(
        json.dumps({"summary": summary, "items": items}, indent=2), encoding="utf-8"
    )
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

