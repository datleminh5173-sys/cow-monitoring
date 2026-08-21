"""Mine temporally diverse hard frames by comparing two YOLO detectors.

The output is a review set, not a train-ready ground-truth dataset. Labels are
merged pseudo-label suggestions and must be checked by a human before training.
"""

from __future__ import annotations

import argparse
import csv
import json
from dataclasses import dataclass
from pathlib import Path

import cv2
from ultralytics import YOLO


VIDEO_SUFFIXES = {".mp4", ".avi", ".mov", ".mkv", ".webm"}


@dataclass
class Candidate:
    frame_no: int
    bin_index: int
    score: float
    primary_boxes: list[list[float]]
    primary_conf: list[float]
    fallback_boxes: list[list[float]]
    fallback_conf: list[float]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--primary", required=True, type=Path)
    parser.add_argument("--fallback", required=True, type=Path)
    parser.add_argument("--total", type=int, default=600)
    parser.add_argument("--candidates-per-bin", type=int, default=3)
    parser.add_argument("--candidate-conf", type=float, default=0.05)
    parser.add_argument("--label-conf", type=float, default=0.15)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--device", default="0")
    return parser.parse_args()


def video_sources(source: Path) -> list[Path]:
    if source.is_file() and source.suffix.lower() in VIDEO_SUFFIXES:
        return [source]
    if source.is_dir():
        return sorted(
            path for path in source.iterdir()
            if path.is_file() and path.suffix.lower() in VIDEO_SUFFIXES
        )
    return []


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


def disagreement_score(
    primary_boxes: list[list[float]],
    primary_conf: list[float],
    fallback_boxes: list[list[float]],
    fallback_conf: list[float],
) -> float:
    primary_count = len(primary_boxes)
    fallback_count = len(fallback_boxes)
    score = 0.0
    if primary_count == 0 and fallback_count:
        score += 8.0
    elif fallback_count == 0 and primary_count:
        score += 4.0
    elif primary_count == 0 and fallback_count == 0:
        score += 1.0
    score += 1.5 * abs(primary_count - fallback_count)
    if primary_conf:
        score += 2.0 * (1.0 - max(primary_conf))
    else:
        score += 2.0
    if primary_boxes and fallback_boxes:
        primary_match = sum(max(iou(box, other) for other in fallback_boxes) for box in primary_boxes)
        fallback_match = sum(max(iou(box, other) for other in primary_boxes) for box in fallback_boxes)
        mean_match = (primary_match + fallback_match) / (primary_count + fallback_count)
        score += 3.0 * (1.0 - mean_match)
    return score


def candidate_positions(frame_count: int, bins: int, per_bin: int) -> list[tuple[int, int]]:
    positions: list[tuple[int, int]] = []
    for bin_index in range(bins):
        start = round(bin_index * frame_count / bins)
        end = max(start + 1, round((bin_index + 1) * frame_count / bins))
        width = end - start
        for candidate_index in range(per_bin):
            fraction = (candidate_index + 1) / (per_bin + 1)
            frame_no = min(frame_count - 1, start + round(fraction * max(0, width - 1)))
            positions.append((frame_no, bin_index))
    return positions


def read_frames(video: Path, positions: list[tuple[int, int]]) -> list[tuple[int, int, object]]:
    capture = cv2.VideoCapture(str(video))
    if not capture.isOpened():
        raise RuntimeError(f"Cannot open video: {video}")
    items = []
    for frame_no, bin_index in positions:
        capture.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
        ok, frame = capture.read()
        if ok:
            items.append((frame_no, bin_index, frame))
    capture.release()
    return items


def predict_candidates(
    items: list[tuple[int, int, object]],
    primary: YOLO,
    fallback: YOLO,
    args: argparse.Namespace,
) -> list[Candidate]:
    candidates: list[Candidate] = []
    for start in range(0, len(items), args.batch):
        batch_items = items[start:start + args.batch]
        frames = [item[2] for item in batch_items]
        primary_results = primary.predict(
            frames, conf=args.candidate_conf, imgsz=args.imgsz,
            batch=args.batch, device=args.device, verbose=False,
        )
        fallback_results = fallback.predict(
            frames, conf=args.candidate_conf, imgsz=args.imgsz,
            batch=args.batch, device=args.device, verbose=False,
        )
        for (frame_no, bin_index, _), primary_result, fallback_result in zip(
            batch_items, primary_results, fallback_results, strict=True
        ):
            primary_boxes = primary_result.boxes.xyxy.cpu().tolist()
            primary_conf = primary_result.boxes.conf.cpu().tolist()
            fallback_boxes = fallback_result.boxes.xyxy.cpu().tolist()
            fallback_conf = fallback_result.boxes.conf.cpu().tolist()
            candidates.append(Candidate(
                frame_no=frame_no,
                bin_index=bin_index,
                score=disagreement_score(
                    primary_boxes, primary_conf, fallback_boxes, fallback_conf
                ),
                primary_boxes=primary_boxes,
                primary_conf=primary_conf,
                fallback_boxes=fallback_boxes,
                fallback_conf=fallback_conf,
            ))
    return candidates


def merged_boxes(candidate: Candidate, label_conf: float) -> list[list[float]]:
    proposals = []
    for source, boxes, confidences in (
        ("primary", candidate.primary_boxes, candidate.primary_conf),
        ("fallback", candidate.fallback_boxes, candidate.fallback_conf),
    ):
        for box, confidence in zip(boxes, confidences, strict=True):
            if confidence >= label_conf:
                proposals.append((confidence, source, box))
    proposals.sort(reverse=True, key=lambda item: item[0])
    kept: list[list[float]] = []
    for _, _, box in proposals:
        if all(iou(box, existing) < 0.60 for existing in kept):
            kept.append(box)
    return kept


def yolo_line(box: list[float], width: int, height: int) -> str:
    x1, y1, x2, y2 = box
    x = max(0.0, min(1.0, ((x1 + x2) / 2) / width))
    y = max(0.0, min(1.0, ((y1 + y2) / 2) / height))
    w = max(0.0, min(1.0, (x2 - x1) / width))
    h = max(0.0, min(1.0, (y2 - y1) / height))
    return f"0 {x:.6f} {y:.6f} {w:.6f} {h:.6f}"


def allocate_quotas(total: int, video_count: int) -> list[int]:
    base, remainder = divmod(total, video_count)
    return [base + (index < remainder) for index in range(video_count)]


def main() -> None:
    args = parse_args()
    videos = video_sources(args.source)
    if not videos:
        raise SystemExit(f"No videos found at {args.source}")
    if args.total < len(videos):
        raise SystemExit("--total must be at least the number of videos")
    if args.candidates_per_bin < 1:
        raise SystemExit("--candidates-per-bin must be positive")
    if args.out.exists() and any(args.out.rglob("*.jpg")):
        raise SystemExit(f"Output already contains images: {args.out}")

    image_dir = args.out / "images" / "review"
    label_dir = args.out / "labels" / "review"
    image_dir.mkdir(parents=True, exist_ok=True)
    label_dir.mkdir(parents=True, exist_ok=True)
    primary = YOLO(str(args.primary))
    fallback = YOLO(str(args.fallback))
    quotas = allocate_quotas(args.total, len(videos))
    manifest_rows: list[dict[str, object]] = []

    for video, quota in zip(videos, quotas, strict=True):
        capture = cv2.VideoCapture(str(video))
        frame_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = capture.get(cv2.CAP_PROP_FPS) or 30.0
        capture.release()
        if frame_count <= 0:
            print(f"Skipping unreadable video: {video}", flush=True)
            continue

        positions = candidate_positions(frame_count, quota, args.candidates_per_bin)
        items = read_frames(video, positions)
        candidates = predict_candidates(items, primary, fallback, args)
        best_by_bin: dict[int, Candidate] = {}
        for candidate in candidates:
            current = best_by_bin.get(candidate.bin_index)
            if current is None or candidate.score > current.score:
                best_by_bin[candidate.bin_index] = candidate

        selected = sorted(best_by_bin.values(), key=lambda item: item.frame_no)
        capture = cv2.VideoCapture(str(video))
        saved = 0
        for candidate in selected:
            capture.set(cv2.CAP_PROP_POS_FRAMES, candidate.frame_no)
            ok, frame = capture.read()
            if not ok:
                continue
            height, width = frame.shape[:2]
            stem = f"{video.stem}_frame_{candidate.frame_no:08d}"
            image_path = image_dir / f"{stem}.jpg"
            label_path = label_dir / f"{stem}.txt"
            if not cv2.imwrite(str(image_path), frame, [cv2.IMWRITE_JPEG_QUALITY, 95]):
                raise RuntimeError(f"Could not write {image_path}")
            boxes = merged_boxes(candidate, args.label_conf)
            lines = [yolo_line(box, width, height) for box in boxes]
            label_path.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
            manifest_rows.append({
                "image": image_path.as_posix(),
                "label": label_path.as_posix(),
                "video": video.as_posix(),
                "frame": candidate.frame_no,
                "seconds": round(candidate.frame_no / fps, 3),
                "hardness_score": round(candidate.score, 6),
                "primary_boxes_at_005": len(candidate.primary_boxes),
                "fallback_boxes_at_005": len(candidate.fallback_boxes),
                "suggested_boxes_at_label_conf": len(boxes),
                "reviewed": False,
            })
            saved += 1
        capture.release()
        print(f"{video.name}: candidates={len(candidates)}, selected={saved}", flush=True)

    manifest_csv = args.out / "manifest.csv"
    with manifest_csv.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(manifest_rows[0]))
        writer.writeheader()
        writer.writerows(manifest_rows)
    summary = {
        "warning": "Pseudo-label suggestions only; review every image before training.",
        "primary": str(args.primary),
        "fallback": str(args.fallback),
        "candidate_conf": args.candidate_conf,
        "label_conf": args.label_conf,
        "images": len(manifest_rows),
        "videos": len(videos),
    }
    (args.out / "manifest.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    (args.out / "data.yaml").write_text(
        f"path: {args.out.resolve().as_posix()}\ntrain: images/review\nval: images/review\nnames:\n  0: cow\n",
        encoding="utf-8",
    )
    print(f"Done: images={len(manifest_rows)}, output={args.out}")


if __name__ == "__main__":
    main()

