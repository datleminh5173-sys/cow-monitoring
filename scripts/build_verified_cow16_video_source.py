"""Build a conservative cow16 candidate set from locally archived research videos.

The script samples temporally separated frames, rejects perceptual duplicates of the
active cow16 dataset, applies the existing cow16 model, and retains only high-
confidence single-cow poses. Output remains under data/sources until visual review.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path

import cv2
import imagehash
import numpy as np
from PIL import Image
from ultralytics import YOLO


IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def phash_bgr(frame: np.ndarray) -> imagehash.ImageHash:
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    return imagehash.phash(Image.fromarray(rgb))


def load_active_hashes(root: Path) -> list[imagehash.ImageHash]:
    hashes: list[imagehash.ImageHash] = []
    for path in root.rglob("*"):
        if path.suffix.lower() not in IMAGE_SUFFIXES:
            continue
        try:
            with Image.open(path) as im:
                hashes.append(imagehash.phash(im.convert("RGB")))
        except Exception:
            continue
    return hashes


def is_near_duplicate(value: imagehash.ImageHash, hashes: list[imagehash.ImageHash], threshold: int) -> bool:
    return any(value - known <= threshold for known in hashes)


def sample_videos(
    video_root: Path, active_hashes: list[imagehash.ImageHash], per_video: int, pattern: str
) -> list[dict]:
    candidates: list[dict] = []
    accepted_hashes: list[imagehash.ImageHash] = []
    videos = sorted(p for p in video_root.glob(pattern) if p.is_file())
    for video in videos:
        cap = cv2.VideoCapture(str(video))
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = float(cap.get(cv2.CAP_PROP_FPS) or 0)
        if frame_count <= 1 or fps <= 0:
            cap.release()
            continue
        # Avoid the first/last 5% because fades and title cards are common there.
        positions = np.linspace(frame_count * 0.05, frame_count * 0.95, per_video + 2, dtype=int)[1:-1]
        for frame_idx in positions:
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(frame_idx))
            ok, frame = cap.read()
            if not ok or frame is None:
                continue
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
            if sharpness < 45.0:
                continue
            value = phash_bgr(frame)
            if is_near_duplicate(value, active_hashes, 4) or is_near_duplicate(value, accepted_hashes, 4):
                continue
            accepted_hashes.append(value)
            candidates.append(
                {
                    "video": video,
                    "frame_idx": int(frame_idx),
                    "timestamp_sec": float(frame_idx / fps),
                    "frame": frame,
                    "phash": str(value),
                    "sharpness": sharpness,
                }
            )
        cap.release()
    return candidates


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--video-root", type=Path, default=Path("data/sources/videos/lameness_research/clips"))
    parser.add_argument("--active-root", type=Path, default=Path("data/active/stage3_expanded/images"))
    parser.add_argument("--weights", type=Path, default=Path("runs/pose/runs/pose/train-cow16-full-rtx4050-v2/weights/best.pt"))
    parser.add_argument("--output", type=Path, default=Path("data/sources/stage3_pose_external/cow16_video_verified_new"))
    parser.add_argument("--per-video", type=int, default=8)
    parser.add_argument("--pattern", default="*.mp4")
    parser.add_argument("--crop-multi", action="store_true", help="Crop isolated high-confidence cows from multi-cow frames")
    args = parser.parse_args()

    if args.output.exists():
        resolved = args.output.resolve()
        workspace = Path.cwd().resolve()
        if workspace not in resolved.parents:
            raise RuntimeError(f"Refusing to replace output outside workspace: {resolved}")
        shutil.rmtree(resolved)
    image_dir = args.output / "images"
    label_dir = args.output / "labels"
    image_dir.mkdir(parents=True)
    label_dir.mkdir(parents=True)

    active_hashes = load_active_hashes(args.active_root)
    candidates = sample_videos(args.video_root, active_hashes, args.per_video, args.pattern)
    model = YOLO(str(args.weights))
    accepted: list[dict] = []
    output_hashes: list[imagehash.ImageHash] = []

    for item in candidates:
        result = model.predict(item["frame"], imgsz=960, conf=0.55, iou=0.6, device=0, verbose=False)[0]
        if result.boxes is None or result.keypoints is None or len(result.boxes) == 0:
            continue
        if not args.crop_multi and len(result.boxes) != 1:
            continue
        frame_h, frame_w = item["frame"].shape[:2]
        all_xyxy = result.boxes.xyxy.cpu().numpy()
        for det_idx in range(len(result.boxes)):
            box_conf = float(result.boxes.conf[det_idx].cpu())
            box = result.boxes.xywhn[det_idx].cpu().numpy()
            area = float(box[2] * box[3])
            kxy = result.keypoints.xyn[det_idx].cpu().numpy()
            kconf = result.keypoints.conf[det_idx].cpu().numpy()
            visible = kconf >= 0.60
            if box_conf < 0.80 or area < 0.015 or int(visible.sum()) < 14 or float(kconf[visible].mean()) < 0.78:
                continue
            if not np.isfinite(kxy).all() or np.any(kxy < 0) or np.any(kxy > 1):
                continue

            output_frame = item["frame"]
            output_kxy = kxy.copy()
            output_box = box.copy()
            if args.crop_multi:
                x1, y1, x2, y2 = all_xyxy[det_idx]
                pad_x, pad_y = (x2 - x1) * 0.12, (y2 - y1) * 0.12
                cx1, cy1 = max(0, int(x1 - pad_x)), max(0, int(y1 - pad_y))
                cx2, cy2 = min(frame_w, int(x2 + pad_x)), min(frame_h, int(y2 + pad_y))
                if cx2 - cx1 < 160 or cy2 - cy1 < 120:
                    continue
                # Reject crops containing a substantial part of another detected cow.
                contaminated = False
                crop_area = float((cx2 - cx1) * (cy2 - cy1))
                for other_idx, (ox1, oy1, ox2, oy2) in enumerate(all_xyxy):
                    if other_idx == det_idx:
                        continue
                    intersection = max(0.0, min(cx2, ox2) - max(cx1, ox1)) * max(0.0, min(cy2, oy2) - max(cy1, oy1))
                    if intersection / crop_area > 0.03:
                        contaminated = True
                        break
                if contaminated:
                    continue
                output_frame = item["frame"][cy1:cy2, cx1:cx2]
                crop_w, crop_h = cx2 - cx1, cy2 - cy1
                output_kxy[:, 0] = (kxy[:, 0] * frame_w - cx1) / crop_w
                output_kxy[:, 1] = (kxy[:, 1] * frame_h - cy1) / crop_h
                output_box = np.array(
                    [((x1 + x2) / 2 - cx1) / crop_w, ((y1 + y2) / 2 - cy1) / crop_h, (x2 - x1) / crop_w, (y2 - y1) / crop_h]
                )
                if np.any(output_kxy < 0) or np.any(output_kxy > 1):
                    continue

            output_phash = phash_bgr(output_frame)
            if is_near_duplicate(output_phash, active_hashes, 4) or is_near_duplicate(output_phash, output_hashes, 4):
                continue
            output_hashes.append(output_phash)
            source_stem = item["video"].stem
            digest = hashlib.sha1(f"{source_stem}:{item['frame_idx']}:{det_idx}".encode()).hexdigest()[:10]
            stem = f"cow16vid_{source_stem}_{item['frame_idx']:08d}_d{det_idx:02d}_{digest}"
            image_path = image_dir / f"{stem}.jpg"
            label_path = label_dir / f"{stem}.txt"
            cv2.imwrite(str(image_path), output_frame, [cv2.IMWRITE_JPEG_QUALITY, 95])

            values = ["0", *(f"{float(v):.6f}" for v in output_box)]
            for (x, y), conf in zip(output_kxy, kconf):
                if conf < 0.35:
                    values.extend(("0.000000", "0.000000", "0"))
                else:
                    values.extend((f"{float(x):.6f}", f"{float(y):.6f}", "2"))
            label_path.write_text(" ".join(values) + "\n", encoding="utf-8")
            accepted.append(
                {
                    "file": image_path.name,
                    "source_video": item["video"].name,
                    "frame_idx": item["frame_idx"],
                    "detection_index": det_idx,
                    "timestamp_sec": round(item["timestamp_sec"], 3),
                    "phash": str(output_phash),
                    "sharpness": round(item["sharpness"], 3),
                    "box_conf": round(box_conf, 6),
                    "visible_keypoints_ge_060": int(visible.sum()),
                    "mean_visible_keypoint_conf": round(float(kconf[visible].mean()), 6),
                    "review_status": "pending_visual_review",
                }
            )

    manifest = {
        "schema": "cow16: head-top, neck, spine, right-front-root/knee/hoof, left-front-root/knee/hoof, coccyx, right-hind-root/knee/hoof, left-hind-root/knee/hoof",
        "source_video_root": str(args.video_root),
        "weights": str(args.weights),
        "active_hash_count": len(active_hashes),
        "sampled_nonduplicate_candidates": len(candidates),
        "accepted_before_visual_review": len(accepted),
        "filters": {"phash_distance_min": 5, "box_conf_min": 0.8, "visible_kpts_min": 14, "visible_kpt_conf_min": 0.6, "mean_visible_kpt_conf_min": 0.78},
        "items": accepted,
    }
    (args.output / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in manifest.items() if k != "items"}, indent=2))


if __name__ == "__main__":
    main()

