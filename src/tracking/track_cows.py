"""Track cows in video streams with Exponential Moving Average (EMA) Box Smoothing to prevent box jitter."""

from __future__ import annotations

import argparse
import csv
from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO


VIDEO_EXTS = {".mp4", ".avi", ".mov", ".mkv", ".webm"}


class BoxEMAFilter:
    """Per Track-ID Exponential Moving Average (EMA) Bounding Box Smoother."""

    def __init__(self, alpha: float = 0.40):
        self.alpha = alpha
        self.history: dict[int, list[float]] = {}

    def update(self, track_id: int, box: list[float]) -> list[float]:
        if track_id not in self.history:
            self.history[track_id] = list(box)
            return list(box)

        prev = self.history[track_id]
        smoothed = [
            self.alpha * curr + (1.0 - self.alpha) * p
            for curr, p in zip(box, prev, strict=True)
        ]
        self.history[track_id] = smoothed
        return smoothed


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", required=True, type=Path)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--out", default=Path("runs/track"), type=Path)
    parser.add_argument("--tracker", default="botsort.yaml")
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument("--iou", type=float, default=0.7)
    parser.add_argument("--device", default="0")
    parser.add_argument("--max-frames", type=int, default=0, help="0 processes the complete video.")
    return parser.parse_args()


def sources(path: Path) -> list[Path]:
    if path.is_file():
        return [path]
    if path.is_dir():
        return sorted(item for item in path.iterdir() if item.suffix.lower() in VIDEO_EXTS)
    return []


def track_video(model: YOLO, source: Path, args: argparse.Namespace) -> tuple[Path, Path, int]:
    capture = cv2.VideoCapture(str(source))
    if not capture.isOpened():
        raise RuntimeError(f"Cannot open video: {source}")

    width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = capture.get(cv2.CAP_PROP_FPS) or 25.0
    output_dir = args.out / source.stem
    output_dir.mkdir(parents=True, exist_ok=True)
    video_path = output_dir / "tracked.mp4"
    csv_path = output_dir / "tracks.csv"
    writer = cv2.VideoWriter(str(video_path), cv2.VideoWriter_fourcc(*"mp4v"), fps, (width, height))
    if not writer.isOpened():
        capture.release()
        raise RuntimeError(f"Cannot create output video: {video_path}")

    box_filter = BoxEMAFilter(alpha=0.40)
    frame_index = 0

    with csv_path.open("w", encoding="utf-8", newline="") as stream:
        csv_writer = csv.writer(stream)
        csv_writer.writerow(["frame", "track_id", "class_id", "confidence", "x1", "y1", "x2", "y2"])

        cow_det_classes = [k for k, v in model.names.items() if v.lower() == "cow"]
        det_kwargs = {
            "persist": True, "tracker": args.tracker, "conf": args.conf,
            "iou": args.iou, "device": args.device, "verbose": False,
        }
        if cow_det_classes:
            det_kwargs["classes"] = cow_det_classes

        while True:
            ok, frame = capture.read()
            if not ok or (args.max_frames and frame_index >= args.max_frames):
                break

            result = model.track(frame, **det_kwargs)[0]
            boxes = result.boxes
            if boxes is not None and boxes.id is not None:
                ids = boxes.id.int().cpu().tolist()
                classes = boxes.cls.int().cpu().tolist()
                confidences = boxes.conf.cpu().tolist()
                coordinates = boxes.xyxy.cpu().tolist()

                for track_id, class_id, confidence, xyxy in zip(
                    ids, classes, confidences, coordinates, strict=True
                ):
                    smoothed_box = box_filter.update(track_id, xyxy)
                    csv_writer.writerow(
                        [frame_index, track_id, class_id, f"{confidence:.6f}", *[f"{value:.2f}" for value in smoothed_box]]
                    )

                    # Draw smoothed box on output video
                    x1, y1, x2, y2 = map(int, smoothed_box)
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (255, 140, 0), 2)
                    label = f"Cow #{track_id} ({confidence:.2f})"
                    t_size, _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
                    cv2.rectangle(frame, (x1, y1 - t_size[1] - 6), (x1 + t_size[0] + 4, y1), (255, 140, 0), -1)
                    cv2.putText(frame, label, (x1 + 2, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)

            writer.write(frame)
            frame_index += 1

    capture.release()
    writer.release()
    return video_path, csv_path, frame_index


def main() -> None:
    args = parse_args()
    if not args.model.exists():
        raise SystemExit(f"Detection model not found: {args.model}")
    video_sources = sources(args.source)
    if not video_sources:
        raise SystemExit(f"No supported videos found at: {args.source}")

    for source in video_sources:
        model = YOLO(str(args.model))
        video_path, csv_path, frames = track_video(model, source, args)
        print(f"Tracked {frames} frames from {source.name}")
        print(f"Video: {video_path}")
        print(f"CSV: {csv_path}")


if __name__ == "__main__":
    main()

