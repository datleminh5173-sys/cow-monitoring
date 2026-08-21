"""Render pose-test videos with track boxes only; never draw keypoints/skeletons."""

from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from pathlib import Path

import cv2


VIDEO_EXTS = {".mp4", ".avi", ".mov", ".mkv", ".webm"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, required=True)
    parser.add_argument("--results-root", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    return parser.parse_args()


def load_rows(path: Path) -> dict[int, list[dict[str, str]]]:
    by_frame: dict[int, list[dict[str, str]]] = defaultdict(list)
    with path.open("r", encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream):
            by_frame[int(row["frame"])].append(row)
    return by_frame


def color_for_track(track_id: int) -> tuple[int, int, int]:
    # Stable BGR colors for the same track across all frames.
    return ((37 * track_id + 61) % 256, (97 * track_id + 83) % 256, (173 * track_id + 127) % 256)


def render(source: Path, rows_path: Path, output: Path) -> dict[str, object]:
    rows_by_frame = load_rows(rows_path)
    capture = cv2.VideoCapture(str(source))
    if not capture.isOpened():
        raise RuntimeError(f"Cannot open source video: {source}")
    width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = capture.get(cv2.CAP_PROP_FPS) or 25.0
    output.parent.mkdir(parents=True, exist_ok=True)
    writer = cv2.VideoWriter(
        str(output), cv2.VideoWriter_fourcc(*"mp4v"), fps, (width, height)
    )
    if not writer.isOpened():
        capture.release()
        raise RuntimeError(f"Cannot create output video: {output}")

    frame_index = 0
    try:
        while True:
            ok, frame = capture.read()
            if not ok:
                break
            matched = rows_by_frame.get(frame_index, [])
            for row in matched:
                track_id = int(row["track_id"])
                x1, y1, x2, y2 = (int(float(row[key])) for key in ("x1", "y1", "x2", "y2"))
                color = color_for_track(track_id)
                cv2.rectangle(frame, (x1, y1), (x2, y2), color, 3)
                label = f"ID {track_id} | POSE-16 matched"
                (text_w, text_h), baseline = cv2.getTextSize(
                    label, cv2.FONT_HERSHEY_SIMPLEX, 0.7, 2
                )
                top = max(0, y1 - text_h - baseline - 8)
                cv2.rectangle(frame, (x1, top), (x1 + text_w + 8, y1), color, -1)
                cv2.putText(
                    frame, label, (x1 + 4, y1 - 6), cv2.FONT_HERSHEY_SIMPLEX,
                    0.7, (255, 255, 255), 2, cv2.LINE_AA
                )
            cv2.putText(
                frame, "Pose v7 | bbox/track only (no skeleton)", (18, 34),
                cv2.FONT_HERSHEY_SIMPLEX, 0.85, (255, 255, 255), 3, cv2.LINE_AA
            )
            writer.write(frame)
            frame_index += 1
    finally:
        capture.release()
        writer.release()
    return {"source": source.name, "output": str(output), "frames": frame_index, "matched_rows": sum(map(len, rows_by_frame.values()))}


def main() -> None:
    args = parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    rendered = []
    for result_dir in sorted(p for p in args.results_root.iterdir() if p.is_dir()):
        rows_path = result_dir / "keypoints_tracks.csv"
        if not rows_path.exists():
            continue
        source = args.source_dir / f"{result_dir.name}.mp4"
        if not source.exists() or source.suffix.lower() not in VIDEO_EXTS:
            raise SystemExit(f"Source video not found for {result_dir.name}: {source}")
        output = args.out / f"{result_dir.name}_pose_no_skeleton.mp4"
        rendered.append(render(source, rows_path, output))
        print(f"{source.name}: frames={rendered[-1]['frames']} -> {output}")
    if not rendered:
        raise SystemExit("No keypoints_tracks.csv files found")


if __name__ == "__main__":
    main()

