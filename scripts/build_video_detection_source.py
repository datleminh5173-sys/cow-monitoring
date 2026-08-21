"""Sample full video timelines and auto-label cattle boxes for Stage 1.

Only explicitly cattle-only video categories are accepted. Splits are assigned
by whole-video SHA-256, so frames from one video can never cross splits. The
job is resumable through ``progress.jsonl``.
"""

from __future__ import annotations

import argparse
import csv
import json
from collections import Counter
from pathlib import Path

import cv2
from ultralytics import YOLO


CBVD_CATEGORIES = {"cbvd5_base", "cbvd5_add"}
ALLOWED_CATEGORIES = CBVD_CATEGORIES | {"raw_cow"}
NON_COW_ANIMALS = {
    "bird", "cat", "dog", "horse", "sheep", "elephant", "bear", "zebra", "giraffe"
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--library", type=Path, default=Path("data/sources/videos"))
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--model", type=Path, default=Path("models/pretrained/yolo26m.pt"))
    parser.add_argument("--cbvd-frames", type=int, default=24)
    parser.add_argument("--raw-frames", type=int, default=60)
    parser.add_argument("--conf", type=float, default=0.15)
    parser.add_argument("--imgsz", type=int, default=768)
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--device", default="0")
    parser.add_argument("--limit-videos", type=int, default=0)
    return parser.parse_args()


def split_for(digest: str) -> str:
    bucket = int(digest[:8], 16) % 100
    return "train" if bucket < 80 else "val" if bucket < 90 else "test"


def positions(frame_count: int, count: int) -> list[int]:
    if frame_count <= 0 or count <= 0:
        return []
    count = min(count, frame_count)
    return sorted({round((index + 0.5) * frame_count / count) for index in range(count)})


def iou(a: list[float], b: list[float]) -> float:
    ax1, ay1, ax2, ay2 = a
    bx1, by1, bx2, by2 = b
    ix1, iy1 = max(ax1, bx1), max(ay1, by1)
    ix2, iy2 = min(ax2, bx2), min(ay2, by2)
    intersection = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
    area_a = max(0.0, ax2 - ax1) * max(0.0, ay2 - ay1)
    area_b = max(0.0, bx2 - bx1) * max(0.0, by2 - by1)
    union = area_a + area_b - intersection
    return intersection / union if union else 0.0


def nms(proposals: list[tuple[float, str, list[float]]]) -> list[tuple[float, str, list[float]]]:
    kept: list[tuple[float, str, list[float]]] = []
    for proposal in sorted(proposals, reverse=True, key=lambda item: item[0]):
        if all(iou(proposal[2], existing[2]) < 0.60 for existing in kept):
            kept.append(proposal)
    return kept


def yolo_line(box: list[float], width: int, height: int) -> str:
    x1, y1, x2, y2 = box
    x = ((x1 + x2) / 2) / width
    y = ((y1 + y2) / 2) / height
    w = (x2 - x1) / width
    h = (y2 - y1) / height
    values = [max(0.0, min(1.0, value)) for value in (x, y, w, h)]
    return "0 " + " ".join(f"{value:.6f}" for value in values)


def read_manifest(path: Path) -> list[dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream))
    unique: dict[str, dict[str, str]] = {}
    for row in rows:
        if row["category"] not in ALLOWED_CATEGORIES:
            continue
        unique.setdefault(row["sha256"], row)
    return sorted(unique.values(), key=lambda row: (row["category"], row["library_path"]))


def load_progress(path: Path) -> tuple[list[dict], set[str]]:
    records: list[dict] = []
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                records.append(json.loads(line))
    return records, {str(record["stem"]) for record in records}


def main() -> None:
    args = parse_args()
    videos = read_manifest(args.library / "manifest.csv")
    if args.limit_videos:
        videos = videos[: args.limit_videos]
    if not videos:
        raise SystemExit("No cattle-only videos found in the library manifest")

    args.out.mkdir(parents=True, exist_ok=True)
    progress_path = args.out / "progress.jsonl"
    records, completed = load_progress(progress_path)
    model = YOLO(str(args.model))
    names = model.names
    wanted_ids = [
        class_id for class_id, name in names.items()
        if name == "cow" or name in NON_COW_ANIMALS
    ]

    with progress_path.open("a", encoding="utf-8") as progress:
        for video_index, video in enumerate(videos, start=1):
            path = args.library / video["library_path"]
            capture = cv2.VideoCapture(str(path))
            if not capture.isOpened():
                print(f"SKIP unreadable: {path}", flush=True)
                continue
            frame_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT))
            fps = float(capture.get(cv2.CAP_PROP_FPS) or 0.0)
            requested = args.cbvd_frames if video["category"] in CBVD_CATEGORIES else args.raw_frames
            frame_positions = positions(frame_count, requested)
            split = split_for(video["sha256"])

            for offset in range(0, len(frame_positions), args.batch):
                batch_positions = frame_positions[offset : offset + args.batch]
                items = []
                for frame_no in batch_positions:
                    stem = f'{video["category"]}_{video["sha256"][:12]}_f{frame_no:08d}'
                    if stem in completed:
                        continue
                    capture.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
                    ok, frame = capture.read()
                    if ok:
                        items.append((stem, frame_no, frame))
                if not items:
                    continue
                results = model.predict(
                    source=[item[2] for item in items],
                    conf=args.conf,
                    imgsz=args.imgsz,
                    batch=args.batch,
                    device=args.device,
                    classes=wanted_ids,
                    verbose=False,
                )
                for (stem, frame_no, frame), result in zip(items, results, strict=True):
                    height, width = frame.shape[:2]
                    proposals: list[tuple[float, str, list[float]]] = []
                    if result.boxes is not None:
                        for class_id, confidence, box in zip(
                            result.boxes.cls.tolist(),
                            result.boxes.conf.tolist(),
                            result.boxes.xyxy.tolist(),
                            strict=True,
                        ):
                            proposals.append((float(confidence), names[int(class_id)], box))

                    # CBVD-5 is a cattle-only behavior dataset. COCO sometimes calls
                    # a side-view cow horse/sheep/dog, so terrestrial animal boxes
                    # are remapped only for this trusted source. Raw web/farm videos
                    # retain cow predictions only and are easier to audit separately.
                    if video["category"] in CBVD_CATEGORIES:
                        label_proposals = [item for item in proposals if item[1] != "bird"]
                    else:
                        label_proposals = [item for item in proposals if item[1] == "cow"]
                    boxes = nms(label_proposals)
                    flagged = [
                        {"class": name, "confidence": round(confidence, 5)}
                        for confidence, name, _ in proposals
                        if name in NON_COW_ANIMALS and confidence >= 0.25
                    ]
                    if not boxes:
                        record = {
                            "stem": stem, "status": "no_box", "category": video["category"],
                            "video_sha256": video["sha256"], "video": video["library_path"],
                            "frame": frame_no, "seconds": round(frame_no / fps, 3) if fps else None,
                            "split": split, "flags": flagged,
                        }
                    else:
                        image_path = args.out / "images" / split / f"{stem}.jpg"
                        label_path = args.out / "labels" / split / f"{stem}.txt"
                        image_path.parent.mkdir(parents=True, exist_ok=True)
                        label_path.parent.mkdir(parents=True, exist_ok=True)
                        cv2.imwrite(str(image_path), frame, [cv2.IMWRITE_JPEG_QUALITY, 92])
                        label_path.write_text(
                            "\n".join(yolo_line(box, width, height) for _, _, box in boxes) + "\n",
                            encoding="utf-8",
                        )
                        record = {
                            "stem": stem, "status": "kept", "category": video["category"],
                            "video_sha256": video["sha256"], "video": video["library_path"],
                            "frame": frame_no, "seconds": round(frame_no / fps, 3) if fps else None,
                            "split": split, "boxes": len(boxes), "flags": flagged,
                            "image": image_path.as_posix(), "label": label_path.as_posix(),
                        }
                    progress.write(json.dumps(record, ensure_ascii=False) + "\n")
                    progress.flush()
                    records.append(record)
                    completed.add(stem)
            capture.release()
            print(
                f'[{video_index}/{len(videos)}] {video["category"]} {path.name}: '
                f'frames={len(frame_positions)}',
                flush=True,
            )

    kept = [record for record in records if record["status"] == "kept"]
    summary = {
        "model": str(args.model),
        "videos": len(videos),
        "sample_records": len(records),
        "kept_images": len(kept),
        "no_box": sum(record["status"] == "no_box" for record in records),
        "boxes": sum(int(record.get("boxes", 0)) for record in kept),
        "flagged_images": sum(bool(record.get("flags")) for record in records),
        "by_category": dict(Counter(str(record["category"]) for record in kept)),
        "by_split": dict(Counter(str(record["split"]) for record in kept)),
    }
    (args.out / "data.yaml").write_text(
        f"path: {args.out.resolve().as_posix()}\ntrain: images/train\nval: images/val\n"
        "test: images/test\nnames:\n  0: cow\n",
        encoding="utf-8",
    )
    (args.out / "manifest.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

