"""Clean Stage 2+3 per-track CSVs into a reviewable Stage 4 collection."""
from __future__ import annotations

import argparse
import csv
import json
import os
import shutil
from pathlib import Path

import yaml


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pipeline-root", type=Path, default=Path("runs/pipeline/keypoints_tracks"))
    parser.add_argument("--out", type=Path, default=Path("data/quarantine/runtime_pose18_collection"))
    parser.add_argument("--schema", type=Path, default=Path("configs/stage4_runtime_pose18.yaml"))
    parser.add_argument("--min-frames", type=int, default=30)
    parser.add_argument("--min-visible-fraction", type=float, default=0.50)
    return parser.parse_args()


def link_or_copy(source: Path, destination: Path) -> None:
    try:
        os.link(source, destination)
    except OSError:
        shutil.copy2(source, destination)


def quality(path: Path, names: list[str]) -> tuple[int, float, str, str]:
    with path.open("r", encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream))
    if not rows:
        return 0, 0.0, "", ""
    visible = 0
    total = len(rows) * len(names)
    for row in rows:
        for name in names:
            try:
                visible += float(row[f"{name}_likelihood"]) >= 0.5
            except (KeyError, TypeError, ValueError):
                pass
    return len(rows), visible / total if total else 0.0, rows[0].get("video", ""), rows[0].get("track_id", "")


def main() -> None:
    args = parse_args()
    if args.out.exists():
        raise SystemExit(f"Output already exists: {args.out}")
    config = yaml.safe_load(args.schema.read_text(encoding="utf-8"))
    names = [str(value) for value in config["keypoints"]]
    candidates = sorted(args.pipeline_root.glob("*/tracks/track_*.csv"))
    if not candidates:
        raise SystemExit(f"No per-track CSV files found under {args.pipeline_root}")

    keypoint_out = args.out / "keypoints"
    keypoint_out.mkdir(parents=True)
    accepted: list[dict[str, object]] = []
    rejected: list[dict[str, object]] = []
    for source in candidates:
        frames, visible_fraction, video, track_id = quality(source, names)
        item = {
            "source": source.as_posix(), "video": video, "track_id": track_id,
            "frames": frames, "visible_fraction": round(visible_fraction, 6),
        }
        if frames < args.min_frames or visible_fraction < args.min_visible_fraction:
            item["reason"] = "too_short" if frames < args.min_frames else "low_keypoint_visibility"
            rejected.append(item)
            continue
        safe_video = "".join(ch if ch.isalnum() or ch in "-_" else "_" for ch in video)
        sample = f"{safe_video}__track_{int(track_id):04d}"
        destination = keypoint_out / f"{sample}.csv"
        link_or_copy(source, destination)
        item["sample"] = sample
        accepted.append(item)

    with (args.out / "labels.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(["Video", "ID", "hard_vote", "review_status", "source_video"])
        for item in accepted:
            writer.writerow([item["sample"], item["track_id"], "", "needs_expert_label", item["video"]])
    shutil.copy2(args.schema, args.out / "schema.yaml")
    manifest = {
        "purpose": "Stage 4 farm lameness-label collection; fill hard_vote only after reviewing each track.",
        "pipeline_root": args.pipeline_root.as_posix(), "schema": config["schema"],
        "minimum_frames": args.min_frames, "minimum_visible_fraction": args.min_visible_fraction,
        "accepted": accepted, "rejected": rejected,
    }
    (args.out / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Accepted tracks: {len(accepted)}")
    print(f"Rejected tracks: {len(rejected)}")
    print(f"Label template: {args.out / 'labels.csv'}")


if __name__ == "__main__":
    main()

