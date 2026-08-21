"""Sample videos and create a reviewable YOLO detection dataset with pseudo-labels."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import cv2
import yaml
from ultralytics import YOLO


VIDEO_SUFFIXES = {".mp4", ".avi", ".mov", ".mkv"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True, help="Video file or directory.")
    parser.add_argument("--pattern", default="*", help="Filename glob used when source is a directory.")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--every-seconds", type=float, default=10.0)
    parser.add_argument("--confidence", type=float, default=0.55)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=16)
    parser.add_argument("--device", default="0")
    parser.add_argument("--val-percent", type=int, default=20)
    parser.add_argument("--prefix", default="")
    return parser.parse_args()


def videos_at(source: Path, pattern: str) -> list[Path]:
    if source.is_file():
        return [source]
    return sorted(p for p in source.glob(pattern) if p.is_file() and p.suffix.lower() in VIDEO_SUFFIXES)


def split_for(video: Path, val_percent: int) -> str:
    bucket = int(hashlib.sha256(video.name.encode("utf-8")).hexdigest()[:8], 16) % 100
    return "val" if bucket < val_percent else "train"


def flush_batch(model: YOLO, items: list[tuple[Path, object]], confidence: float,
                imgsz: int, batch: int, device: str) -> tuple[int, int]:
    if not items:
        return 0, 0
    results = model.predict(
        source=[frame for _, frame in items], conf=confidence, imgsz=imgsz,
        batch=batch, device=device, verbose=False,
    )
    images_written = 0
    boxes_written = 0
    for (image_path, frame), result in zip(items, results):
        image_path.parent.mkdir(parents=True, exist_ok=True)
        label_path = image_path.parents[2] / "labels" / image_path.parent.name / f"{image_path.stem}.txt"
        label_path.parent.mkdir(parents=True, exist_ok=True)
        lines = []
        if result.boxes is not None:
            for cls, xywhn in zip(result.boxes.cls.tolist(), result.boxes.xywhn.tolist()):
                values = " ".join(f"{value:.6f}" for value in xywhn)
                lines.append(f"{int(cls)} {values}")
        if not cv2.imwrite(str(image_path), frame, [cv2.IMWRITE_JPEG_QUALITY, 95]):
            raise RuntimeError(f"Could not write {image_path}")
        label_path.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
        images_written += 1
        boxes_written += len(lines)
    return images_written, boxes_written


def main() -> None:
    args = parse_args()
    if args.every_seconds <= 0:
        raise SystemExit("--every-seconds must be positive")
    videos = videos_at(args.source, args.pattern)
    if not videos:
        raise SystemExit(f"No videos found at {args.source}")
    if args.out.exists() and any(args.out.rglob("*.jpg")):
        raise SystemExit(f"Output already contains frames; choose a new directory: {args.out}")

    model = YOLO(str(args.model))
    manifest: dict[str, object] = {
        "model": str(args.model), "confidence": args.confidence,
        "every_seconds": args.every_seconds, "videos": [],
    }
    total_images = total_boxes = 0
    for video in videos:
        split = split_for(video, args.val_percent)
        cap = cv2.VideoCapture(str(video))
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        step = max(1, round(fps * args.every_seconds))
        pending: list[tuple[Path, object]] = []
        video_images = video_boxes = 0
        for frame_no in range(0, frame_count, step):
            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
            ok, frame = cap.read()
            if not ok:
                continue
            stem = f"{args.prefix}{video.stem}_frame_{frame_no:08d}"
            pending.append((args.out / "images" / split / f"{stem}.jpg", frame))
            if len(pending) >= args.batch:
                image_count, box_count = flush_batch(
                    model, pending, args.confidence, args.imgsz, args.batch, args.device
                )
                video_images += image_count
                video_boxes += box_count
                pending.clear()
        image_count, box_count = flush_batch(
            model, pending, args.confidence, args.imgsz, args.batch, args.device
        )
        cap.release()
        video_images += image_count
        video_boxes += box_count
        total_images += video_images
        total_boxes += video_boxes
        manifest["videos"].append({
            "name": video.name, "split": split, "fps": fps,
            "source_frames": frame_count, "sampled_frames": video_images,
            "boxes": video_boxes,
        })
        print(f"{video.name}: split={split}, frames={video_images}, boxes={video_boxes}", flush=True)

    data = {
        "path": str(args.out.resolve()), "train": "images/train", "val": "images/val",
        "names": {int(k): str(v) for k, v in model.names.items()},
    }
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "data.yaml").write_text(yaml.safe_dump(data, sort_keys=False), encoding="utf-8")
    manifest["images"] = total_images
    manifest["boxes"] = total_boxes
    (args.out / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Done: images={total_images}, boxes={total_boxes}, output={args.out}")


if __name__ == "__main__":
    main()

