"""Convert selected CBVD-5 label frames into a compact YOLO action dataset."""

from __future__ import annotations

import argparse
import csv
import json
import random
import shutil
from collections import Counter
from pathlib import Path

from PIL import Image


FIELDS = (
    "metadata_id",
    "file_list",
    "flags",
    "temporal_coordinates",
    "spatial_coordinates",
    "metadata",
)

COMBINATION_TO_CLASS = {
    ("0",): 0,       # standing
    ("0", "2"): 1,  # standing + foraging
    ("1", "4"): 2,  # lying + rumination
    ("1",): 3,       # lying
    ("0", "4"): 4,  # standing + rumination
    ("0", "3"): 5,  # standing + drinking
}

CLASS_NAMES = (
    "standing",
    "standing_foraging",
    "lying_ruminating",
    "lying",
    "standing_ruminating",
    "standing_drinking",
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=Path, required=True)
    parser.add_argument("--frames", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--val-fraction", type=float, default=0.22)
    parser.add_argument("--seed", type=int, default=42)
    return parser.parse_args()


def normalize_combination(raw: str) -> tuple[str, ...]:
    return tuple(sorted(set(part.strip() for part in raw.split(",") if part.strip())))


def main() -> None:
    args = parse_args()
    frame_paths = {path.name: path for path in args.frames.glob("*.jpg")}
    annotations: dict[str, list[tuple[int, list[float], tuple[str, ...]]]] = {
        name: [] for name in frame_paths
    }

    with args.csv.open(encoding="utf-8-sig", newline="") as handle:
        rows = csv.DictReader(
            (line for line in handle if not line.startswith("#")),
            fieldnames=FIELDS,
        )
        for row in rows:
            frame_name = json.loads(row["file_list"])[0]
            if frame_name not in annotations:
                continue
            shape = json.loads(row["spatial_coordinates"])
            if len(shape) != 5 or int(shape[0]) != 2:
                continue
            combination = normalize_combination(json.loads(row["metadata"]).get("1", ""))
            if combination not in COMBINATION_TO_CLASS:
                raise ValueError(f"Unsupported behavior combination {combination} in {frame_name}")
            annotations[frame_name].append(
                (COMBINATION_TO_CLASS[combination], [float(value) for value in shape[1:]], combination)
            )

    empty = sorted(name for name, boxes in annotations.items() if not boxes)
    if empty:
        raise ValueError(f"Selected frames without annotations: {empty}")

    names = sorted(frame_paths)
    random.Random(args.seed).shuffle(names)
    val_count = max(1, round(len(names) * args.val_fraction))
    val_names = set(names[:val_count])

    for split in ("train", "val"):
        (args.out / "images" / split).mkdir(parents=True, exist_ok=True)
        (args.out / "labels" / split).mkdir(parents=True, exist_ok=True)

    class_counts: Counter[int] = Counter()
    split_counts: Counter[str] = Counter()
    manifest_rows: list[list[object]] = []

    for frame_name in sorted(frame_paths):
        split = "val" if frame_name in val_names else "train"
        src = frame_paths[frame_name]
        dst = args.out / "images" / split / f"cbvd5_{frame_name}"
        shutil.copy2(src, dst)
        with Image.open(src) as image:
            width, height = image.size

        label_lines: list[str] = []
        for class_id, (x, y, box_width, box_height), combination in annotations[frame_name]:
            x_center = (x + box_width / 2) / width
            y_center = (y + box_height / 2) / height
            norm_width = box_width / width
            norm_height = box_height / height
            values = (x_center, y_center, norm_width, norm_height)
            if not all(0 < value <= 1 for value in values):
                raise ValueError(f"Out-of-range box in {frame_name}: {values}")
            label_lines.append(f"{class_id} " + " ".join(f"{value:.6f}" for value in values))
            class_counts[class_id] += 1
            manifest_rows.append(
                [
                    split,
                    dst.name,
                    width,
                    height,
                    class_id,
                    CLASS_NAMES[class_id],
                    ",".join(combination),
                    x,
                    y,
                    box_width,
                    box_height,
                ]
            )
        split_counts[split] += 1
        label_path = args.out / "labels" / split / f"cbvd5_{Path(frame_name).stem}.txt"
        label_path.write_text("\n".join(label_lines) + "\n", encoding="utf-8")

    with (args.out / "annotations.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(
            [
                "split",
                "image",
                "image_width",
                "image_height",
                "class_id",
                "class_name",
                "source_behavior_ids",
                "x",
                "y",
                "width",
                "height",
            ]
        )
        writer.writerows(manifest_rows)

    summary = {
        "images": dict(split_counts),
        "instances": sum(class_counts.values()),
        "class_counts": {CLASS_NAMES[key]: class_counts[key] for key in sorted(class_counts)},
        "seed": args.seed,
        "val_fraction": args.val_fraction,
    }
    (args.out / "summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

