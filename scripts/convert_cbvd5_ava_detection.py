"""Convert CBVD-5 AVA action boxes into a cow-only YOLO detection source."""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import shutil
from collections import defaultdict
from pathlib import Path


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, default=Path(r"D:\archive (1)"))
    parser.add_argument("--out", type=Path, default=Path("data/sources/cbvd5_ava_detection"))
    return parser.parse_args()


def split_for(video_id: str) -> str:
    bucket = int(hashlib.sha256(f"cbvd5:{video_id}".encode()).hexdigest()[:8], 16) % 100
    return "train" if bucket < 80 else "val" if bucket < 90 else "test"


def link_or_copy(source: Path, destination: Path) -> None:
    try:
        os.link(source, destination)
    except OSError:
        shutil.copy2(source, destination)


def main() -> None:
    args = parse_args()
    if args.out.exists() and any(args.out.rglob("*")):
        raise SystemExit(f"Output must be empty: {args.out}")
    args.out.mkdir(parents=True, exist_ok=True)

    boxes: dict[tuple[str, int], set[tuple[float, float, float, float]]] = defaultdict(set)
    for split in ("train", "val", "test"):
        csv_path = args.archive / "annotations" / f"ava_{split}_v2.1.csv"
        with csv_path.open("r", encoding="utf-8", newline="") as stream:
            for row in csv.reader(stream):
                if len(row) < 7:
                    continue
                video_id, timestamp = row[0], int(row[1])
                x1, y1, x2, y2 = map(float, row[2:6])
                if not (0 <= x1 < x2 <= 1 and 0 <= y1 < y2 <= 1):
                    continue
                boxes[(video_id, timestamp)].add((x1, y1, x2, y2))

    manifest = []
    missing = []
    frame_root = args.archive / "labelframes" / "labelframes"
    for (video_id, timestamp), image_boxes in sorted(boxes.items(), key=lambda item: (int(item[0][0]), item[0][1])):
        source = frame_root / f"{video_id}_{timestamp:05d}.jpg"
        if not source.exists():
            missing.append(str(source))
            continue
        split = split_for(video_id)
        stem = f"cbvd5_ava_{int(video_id):04d}_{timestamp:05d}"
        image = args.out / "images" / split / f"{stem}.jpg"
        label = args.out / "labels" / split / f"{stem}.txt"
        image.parent.mkdir(parents=True, exist_ok=True)
        label.parent.mkdir(parents=True, exist_ok=True)
        link_or_copy(source, image)
        lines = []
        for x1, y1, x2, y2 in sorted(image_boxes):
            x, y = (x1 + x2) / 2, (y1 + y2) / 2
            width, height = x2 - x1, y2 - y1
            lines.append(f"0 {x:.6f} {y:.6f} {width:.6f} {height:.6f}")
        label.write_text("\n".join(lines) + "\n", encoding="utf-8")
        manifest.append(
            {
                "video_id": video_id,
                "timestamp": timestamp,
                "split": split,
                "boxes": len(lines),
                "source": str(source),
                "image": image.as_posix(),
                "label": label.as_posix(),
            }
        )

    summary = {
        "images": len(manifest),
        "boxes": sum(item["boxes"] for item in manifest),
        "videos": len({item["video_id"] for item in manifest}),
        "missing_images": len(missing),
    }
    (args.out / "data.yaml").write_text(
        f"path: {args.out.resolve().as_posix()}\ntrain: images/train\nval: images/val\n"
        "test: images/test\nnames:\n  0: cow\n",
        encoding="utf-8",
    )
    (args.out / "manifest.json").write_text(
        json.dumps({"summary": summary, "missing": missing, "items": manifest}, indent=2),
        encoding="utf-8",
    )
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

