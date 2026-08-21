"""Standardize the external binary cattle-lameness clips without claiming production rights."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import shutil
from pathlib import Path

import cv2


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    return parser.parse_args()


def link_or_copy(source: Path, destination: Path) -> None:
    try:
        os.link(source, destination)
    except OSError:
        shutil.copy2(source, destination)


def main() -> None:
    args = parse_args()
    if args.out.exists():
        raise SystemExit(f"Output already exists: {args.out}")
    rows = []
    seen = set()
    clips_out = args.out / "clips"
    clips_out.mkdir(parents=True)
    for label_name, label in (("Normal", 0), ("Lame", 1)):
        files = sorted((args.source / label_name).glob("*.mp4"))
        for index, source in enumerate(files, start=1):
            digest = hashlib.sha256(source.read_bytes()).hexdigest()
            if digest in seen:
                continue
            seen.add(digest)
            cap = cv2.VideoCapture(str(source))
            fps = cap.get(cv2.CAP_PROP_FPS) or 0.0
            frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            cap.release()
            if frame_count <= 0 or width <= 0 or height <= 0:
                continue
            name = f"external_{label_name.lower()}_{index:03d}.mp4"
            link_or_copy(source, clips_out / name)
            rows.append({
                "clip": name, "binary_label": label, "label_name": label_name.lower(),
                "frames": frame_count, "fps": round(fps, 6), "width": width, "height": height,
                "sha256": digest, "original_name": source.name,
            })
    with (args.out / "labels.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    manifest = {
        "name": "external_cattle_lameness_video_binary_research_only",
        "purpose": "Research/evaluation candidate for binary normal-vs-lame video classification.",
        "source": "https://github.com/fahimsohan/CattleLameness",
        "paper": "https://doi.org/10.1038/s41598-025-29118-8",
        "usage_status": "RESEARCH_ONLY_NOT_IN_PRODUCTION_TRAINING",
        "license_status": "Repository has no LICENSE file; upstream dataset README limits use to research/education.",
        "limitations": [
            "Labels are based on visual gait characteristics and metadata, not the project's 1-4 expert scale.",
            "Clips are derived from YouTube and only a partial source URL list is provided.",
            "Individual-cattle grouping is unavailable, so leakage-free cattle-level splitting cannot be guaranteed.",
        ],
        "samples": len(rows), "normal": sum(r["binary_label"] == 0 for r in rows),
        "lame": sum(r["binary_label"] == 1 for r in rows),
    }
    (args.out / "source.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Prepared {len(rows)} unique valid clips at {args.out}")


if __name__ == "__main__":
    main()

