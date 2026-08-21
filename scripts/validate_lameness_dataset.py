"""Validate the stage 4 lameness keypoint dataset before training."""

from __future__ import annotations

import argparse
import csv
import math
from pathlib import Path

import yaml


REQUIRED_LABEL_COLUMNS = {"Video", "ID", "hard_vote"}
REQUIRED_KEYPOINT_COLUMNS = {"video", "frame"}
DEFAULT_KEYPOINTS = [
    "LFHoof", "LFAnkle", "LFKnee", "RFHoof", "RFAnkle", "RFKnee",
    "LHHoof", "LHAnkle", "LHKnee", "RHHoof", "RHAnkle", "RHKnee",
    "Nose", "HeadTop", "Spine1", "Spine2", "Spine3",
]
def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default="data/active/stage4/lameness_reference", type=Path)
    parser.add_argument("--allow-unlabeled", action="store_true")
    return parser.parse_args()


def read_header(path: Path) -> list[str]:
    with path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.reader(f)
        return next(reader, [])


def main() -> None:
    args = parse_args()
    schema_path = args.root / "schema.yaml"
    keypoints = DEFAULT_KEYPOINTS
    if schema_path.exists():
        schema = yaml.safe_load(schema_path.read_text(encoding="utf-8"))
        keypoints = [str(value) for value in schema.get("keypoints", [])]
        if not keypoints or len(keypoints) != len(set(keypoints)):
            raise SystemExit(f"invalid or duplicate keypoints in {schema_path}")
    expected_keypoint_columns = {
        f"{name}_{suffix}" for name in keypoints for suffix in ("x", "y", "likelihood")
    }
    labels_path = args.root / "labels.csv"
    keypoint_dir = args.root / "keypoints"
    errors: list[str] = []

    if not labels_path.exists():
        errors.append(f"missing labels file: {labels_path}")
    if not keypoint_dir.exists():
        errors.append(f"missing keypoints folder: {keypoint_dir}")

    label_rows: list[dict[str, str]] = []
    if labels_path.exists():
        header = set(read_header(labels_path))
        missing_cols = REQUIRED_LABEL_COLUMNS - header
        if missing_cols:
            errors.append(f"labels.csv missing columns: {', '.join(sorted(missing_cols))}")
        with labels_path.open("r", encoding="utf-8", newline="") as f:
            label_rows = list(csv.DictReader(f))
        videos = [row.get("Video", "").strip() for row in label_rows]
        if len(videos) != len(set(videos)):
            errors.append("labels.csv contains duplicate Video values")

    keypoint_files = {}
    if keypoint_dir.exists():
        keypoint_files = {path.stem: path for path in keypoint_dir.glob("*.csv")}

    for row in label_rows:
        video = row.get("Video", "").strip()
        if not video:
            errors.append("labels.csv has row with empty Video")
            continue
        if video not in keypoint_files:
            errors.append(f"missing keypoint CSV for video {video}")
        raw_score = row.get("hard_vote", "").strip()
        if not raw_score and args.allow_unlabeled:
            continue
        try:
            score = int(raw_score)
            if score not in {1, 2, 3, 4}:
                errors.append(f"video {video} has invalid hard_vote {score}")
        except ValueError:
            errors.append(f"video {video} has non-integer hard_vote")

    for video, path in keypoint_files.items():
        header = set(read_header(path))
        missing_cols = REQUIRED_KEYPOINT_COLUMNS - header
        missing_cols |= expected_keypoint_columns - header
        if missing_cols:
            errors.append(f"{path.name} missing columns: {', '.join(sorted(missing_cols))}")
        with path.open("r", encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f))
        row_count = len(rows)
        if row_count == 0:
            errors.append(f"{path.name} has no keypoint rows")
        for row_index, row in enumerate(rows, start=2):
            for column in expected_keypoint_columns:
                try:
                    value = float(row[column])
                    if not math.isfinite(value):
                        raise ValueError
                    if column.endswith("_likelihood") and not 0 <= value <= 1:
                        errors.append(f"{path.name}:{row_index} has likelihood outside 0..1 in {column}")
                except (KeyError, TypeError, ValueError):
                    errors.append(f"{path.name}:{row_index} has invalid numeric value in {column}")
                    break

    extra_files = sorted(set(keypoint_files) - {row.get("Video", "").strip() for row in label_rows})
    for video in extra_files:
        errors.append(f"keypoint CSV has no label row: {video}.csv")

    print(f"Label rows: {len(label_rows)}")
    print(f"Keypoint files: {len(keypoint_files)}")
    print(f"Keypoint schema: {len(keypoints)} points")

    if errors:
        print(f"Errors: {len(errors)}")
        for error in errors[:50]:
            print(f"- {error}")
        if len(errors) > 50:
            print(f"... {len(errors) - 50} more")
        raise SystemExit(1)

    print("Lameness dataset validation passed.")


if __name__ == "__main__":
    main()

