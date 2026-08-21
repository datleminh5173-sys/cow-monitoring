"""Extract video frames/crops with margin padding, 16-keypoint pose annotations (cow16 schema),
and optional visual overlay rendering for human review before training.

Workflow:
1. AI Model-assisted pre-labeling (predicts 16 keypoints).
2. Non-tight crop extraction (`padding_ratio=0.20`).
3. Quality scoring & candidate filtering.
4. Visual Overlay Rendering (`overlays/` folder) to easily inspect keypoint accuracy.
"""

from __future__ import annotations

import argparse
import csv
import json
import logging
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Sequence

import cv2
import numpy as np

try:
    from ultralytics import YOLO
    HAS_ULTRALYTICS = True
except ImportError:
    HAS_ULTRALYTICS = False

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("stage3_frame_scorer")

VIDEO_EXTS = {".mp4", ".avi", ".mov", ".mkv", ".webm"}

# 16 Keypoint Schema (cow16)
COW16_KEYPOINTS = [
    "head_top",          # 0
    "neck",              # 1
    "spine",             # 2
    "right_front_root",  # 3
    "right_front_knee",  # 4
    "right_front_hoof",  # 5
    "left_front_root",   # 6
    "left_front_knee",   # 7
    "left_front_hoof",   # 8
    "coccyx",            # 9
    "right_hind_root",   # 10
    "right_hind_knee",   # 11
    "right_hind_hoof",   # 12
    "left_hind_root",    # 13
    "left_hind_knee",    # 14
    "left_hind_hoof",    # 15
]

# Skeleton connections for visual overlay
COW16_SKELETON = [
    (0, 1), (1, 2), (2, 9),         # Spine: Head -> Neck -> Spine -> Coccyx
    (1, 3), (3, 4), (4, 5),         # Right Front Leg: Neck -> Root -> Knee -> Hoof
    (1, 6), (6, 7), (7, 8),         # Left Front Leg: Neck -> Root -> Knee -> Hoof
    (9, 10), (10, 11), (11, 12),    # Right Hind Leg: Coccyx -> Root -> Knee -> Hoof
    (9, 13), (13, 14), (14, 15),    # Left Hind Leg: Coccyx -> Root -> Knee -> Hoof
]


@dataclass
class FrameQualityScore:
    frame_no: int
    seconds: float
    bbox_original: list[int]
    bbox_padded: list[int]
    det_confidence: float
    blurriness_var: float
    blur_score: float
    size_score: float
    margin_score: float
    pose_score: float
    final_score: float
    crop_width: int
    crop_height: int
    visible_keypoints_count: int
    selected: bool


def expand_bbox(
    box: Sequence[float | int],
    img_width: int,
    img_height: int,
    padding_ratio: float = 0.20,
) -> tuple[int, int, int, int]:
    """Expand bounding box by padding_ratio without exceeding image bounds."""
    x1, y1, x2, y2 = [float(v) for v in box]
    w = max(1.0, x2 - x1)
    h = max(1.0, y2 - y1)

    pad_w = w * padding_ratio
    pad_h = h * padding_ratio

    px1 = max(0, int(np.floor(x1 - pad_w)))
    py1 = max(0, int(np.floor(y1 - pad_h)))
    px2 = min(img_width, int(np.ceil(x2 + pad_w)))
    py2 = min(img_height, int(np.ceil(y2 + pad_h)))

    return px1, py1, px2, py2


def compute_blurriness_variance(crop_bgr: np.ndarray) -> float:
    """Compute variance of Laplacian as a metric for image sharpness."""
    if crop_bgr.size == 0:
        return 0.0
    gray = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2GRAY) if crop_bgr.ndim == 3 else crop_bgr
    var = cv2.Laplacian(gray, cv2.CV_64F).var()
    return float(var)


def normalize_blur_score(var: float, min_var: float = 20.0, max_var: float = 300.0) -> float:
    """Normalize Laplacian variance to a 0-100 score scale."""
    if var <= min_var:
        return 0.0
    if var >= max_var:
        return 100.0
    return float(((var - min_var) / (max_var - min_var)) * 100.0)


def compute_size_score(width: int, height: int, min_dim: int = 128, ideal_dim: int = 384) -> float:
    """Score crop resolution. Higher score for larger, clear crops."""
    min_side = min(width, height)
    if min_side < min_dim:
        return max(0.0, float(min_side / min_dim) * 40.0)
    if min_side >= ideal_dim:
        return 100.0
    return 40.0 + float((min_side - min_dim) / (ideal_dim - min_dim)) * 60.0


def compute_margin_score(bbox: Sequence[float | int], img_w: int, img_h: int, margin_px: int = 10) -> float:
    """Penalize boxes touching image edges where body parts might be cut off."""
    x1, y1, x2, y2 = [float(v) for v in bbox]
    touch_left = x1 <= margin_px
    touch_top = y1 <= margin_px
    touch_right = x2 >= (img_w - margin_px)
    touch_bottom = y2 >= (img_h - margin_px)

    touch_count = sum([touch_left, touch_top, touch_right, touch_bottom])
    if touch_count == 0:
        return 100.0
    if touch_count == 1:
        return 70.0
    if touch_count == 2:
        return 40.0
    return 10.0


def compute_pose_score(keypoint_confs: np.ndarray | None, conf_thresh: float = 0.35) -> tuple[float, int]:
    """Evaluate quality of 16 pose keypoints."""
    if keypoint_confs is None or len(keypoint_confs) == 0:
        return 50.0, 0

    valid_mask = keypoint_confs >= conf_thresh
    valid_count = int(np.sum(valid_mask))
    total_count = len(keypoint_confs)
    if total_count == 0:
        return 0.0, 0

    ratio_score = (valid_count / total_count) * 60.0
    mean_conf_score = float(np.mean(keypoint_confs[valid_mask])) * 40.0 if valid_count > 0 else 0.0
    return min(100.0, float(ratio_score + mean_conf_score)), valid_count


def calculate_composite_score(
    det_conf: float,
    blur_score: float,
    size_score: float,
    margin_score: float,
    pose_score: float = 50.0,
) -> float:
    """Calculate weighted overall quality score in range [0, 100]."""
    w_det = 0.25
    w_blur = 0.25
    w_size = 0.20
    w_margin = 0.15
    w_pose = 0.15

    score = (
        (det_conf * 100.0) * w_det
        + blur_score * w_blur
        + size_score * w_size
        + margin_score * w_margin
        + pose_score * w_pose
    )
    return round(float(np.clip(score, 0.0, 100.0)), 2)


def draw_cow16_overlay(
    crop_bgr: np.ndarray,
    kpts_xy: np.ndarray | None,
    kpts_conf: np.ndarray | None,
    px1: int,
    py1: int,
    conf_thresh: float = 0.35,
) -> np.ndarray:
    """Draw 16 keypoints and skeleton lines on top of crop for visual verification."""
    vis = crop_bgr.copy()
    if kpts_xy is None or kpts_conf is None:
        return vis

    cw, ch = vis.shape[1], vis.shape[0]
    points: dict[int, tuple[int, int]] = {}

    for idx, ((kx, ky), kconf) in enumerate(zip(kpts_xy, kpts_conf)):
        if kconf >= conf_thresh:
            cx = int(round(kx - px1))
            cy = int(round(ky - py1))
            if 0 <= cx < cw and 0 <= cy < ch:
                points[idx] = (cx, cy)

    # Draw skeleton lines
    for p1_idx, p2_idx in COW16_SKELETON:
        if p1_idx in points and p2_idx in points:
            pt1 = points[p1_idx]
            pt2 = points[p2_idx]
            cv2.line(vis, pt1, pt2, (255, 191, 0), 2, cv2.LINE_AA)

    # Draw keypoint dots & numbers
    for idx, (cx, cy) in points.items():
        kconf = kpts_conf[idx]
        color = (0, 255, 0) if kconf >= 0.65 else (0, 255, 255)
        cv2.circle(vis, (cx, cy), 4, color, -1, cv2.LINE_AA)
        cv2.circle(vis, (cx, cy), 5, (0, 0, 0), 1, cv2.LINE_AA)
        cv2.putText(vis, str(idx + 1), (cx + 4, cy - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1, cv2.LINE_AA)

    return vis


def process_video(
    video_path: Path,
    output_dir: Path,
    pose_model: Any | None,
    args: argparse.Namespace,
) -> list[FrameQualityScore]:
    """Extract, pad, score 16 keypoints, and save frames/crops & visual overlays from a video."""
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        logger.error(f"Cannot open video file: {video_path}")
        return []

    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    step = max(1, round(fps / args.sample_fps))

    img_out_dir = output_dir / "images"
    lbl_out_dir = output_dir / "labels"
    ovl_out_dir = output_dir / "overlays_for_review"
    img_out_dir.mkdir(parents=True, exist_ok=True)
    lbl_out_dir.mkdir(parents=True, exist_ok=True)

    if args.render_overlays:
        ovl_out_dir.mkdir(parents=True, exist_ok=True)

    frame_index = 0
    scores_list: list[FrameQualityScore] = []
    crop_data_store: list[dict[str, Any]] = []

    logger.info(f"Processing '{video_path.name}' ({total_frames} frames @ {fps:.1f} FPS, sampling step={step})...")

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        if frame_index % step != 0:
            frame_index += 1
            continue

        img_h, img_w = frame.shape[:2]
        seconds = round(frame_index / fps, 3)

        # Pose model inference (predicts both bbox and 16 keypoints)
        if pose_model is not None:
            results = pose_model.predict(
                frame,
                conf=args.conf_thresh,
                device=args.device,
                verbose=False,
            )
            res = results[0] if len(results) > 0 else None
            boxes_data = res.boxes.xyxy.cpu().numpy() if res is not None and res.boxes else np.empty((0, 4))
            confs_data = res.boxes.conf.cpu().numpy() if res is not None and res.boxes else np.empty((0,))

            kpts_xy = None
            kpts_conf = None
            if res is not None and res.keypoints is not None:
                if hasattr(res.keypoints, "xy") and res.keypoints.xy is not None:
                    kpts_xy = res.keypoints.xy.cpu().numpy()
                if hasattr(res.keypoints, "conf") and res.keypoints.conf is not None:
                    kpts_conf = res.keypoints.conf.cpu().numpy()
        else:
            boxes_data = np.array([[0, 0, img_w, img_h]])
            confs_data = np.array([0.90])
            kpts_xy = None
            kpts_conf = None

        for crop_idx, (box, det_conf) in enumerate(zip(boxes_data, confs_data)):
            x1, y1, x2, y2 = [int(v) for v in box]
            px1, py1, px2, py2 = expand_bbox(box, img_w, img_h, padding_ratio=args.padding_ratio)

            crop_w = px2 - px1
            crop_h = py2 - py1

            if crop_w < args.min_size or crop_h < args.min_size:
                continue

            crop_bgr = frame[py1:py2, px1:px2]
            var_laplacian = compute_blurriness_variance(crop_bgr)
            blur_score = normalize_blur_score(var_laplacian)
            size_score = compute_size_score(crop_w, crop_h, min_dim=args.min_size)
            margin_score = compute_margin_score(box, img_w, img_h)

            crop_kpts_xy = kpts_xy[crop_idx] if kpts_xy is not None and crop_idx < len(kpts_xy) else None
            crop_kpts_conf = kpts_conf[crop_idx] if kpts_conf is not None and crop_idx < len(kpts_conf) else None

            pose_score, vis_kpt_count = compute_pose_score(crop_kpts_conf, conf_thresh=0.35)

            final_score = calculate_composite_score(
                det_conf=float(det_conf),
                blur_score=blur_score,
                size_score=size_score,
                margin_score=margin_score,
                pose_score=pose_score,
            )

            score_item = FrameQualityScore(
                frame_no=frame_index,
                seconds=seconds,
                bbox_original=[x1, y1, x2, y2],
                bbox_padded=[px1, py1, px2, py2],
                det_confidence=round(float(det_conf), 4),
                blurriness_var=round(var_laplacian, 2),
                blur_score=round(blur_score, 2),
                size_score=round(size_score, 2),
                margin_score=round(margin_score, 2),
                pose_score=round(pose_score, 2),
                final_score=final_score,
                crop_width=crop_w,
                crop_height=crop_h,
                visible_keypoints_count=vis_kpt_count,
                selected=False,
            )
            scores_list.append(score_item)
            crop_data_store.append({
                "score_item": score_item,
                "kpts_xy": crop_kpts_xy,
                "kpts_conf": crop_kpts_conf,
            })

        frame_index += 1

    cap.release()

    # Sort candidates by final quality score
    crop_data_store.sort(key=lambda item: item["score_item"].final_score, reverse=True)
    selected_count = 0

    cap = cv2.VideoCapture(str(video_path))
    for data in crop_data_store:
        item: FrameQualityScore = data["score_item"]
        if item.final_score < args.min_score:
            continue
        if selected_count >= args.max_per_video:
            break

        item.selected = True
        selected_count += 1

        px1, py1, px2, py2 = item.bbox_padded
        cap.set(cv2.CAP_PROP_POS_FRAMES, item.frame_no)
        ok, frame = cap.read()
        if not ok:
            continue

        stem = f"{video_path.stem}_f{item.frame_no:06d}_c{selected_count:03d}"
        img_name = f"{stem}.jpg"
        lbl_name = f"{stem}.txt"

        # Save cropped image with margin padding
        crop_img = frame[py1:py2, px1:px2]
        cv2.imwrite(str(img_out_dir / img_name), crop_img, [cv2.IMWRITE_JPEG_QUALITY, 95])

        # Optional: Save visual overlay for easy human review
        if args.render_overlays:
            overlay_img = draw_cow16_overlay(
                crop_img, data["kpts_xy"], data["kpts_conf"], px1, py1, conf_thresh=0.35
            )
            cv2.imwrite(str(ovl_out_dir / f"overlay_{img_name}"), overlay_img, [cv2.IMWRITE_JPEG_QUALITY, 95])

        # Generate YOLO 16-keypoint pose label
        cw = px2 - px1
        ch = py2 - py1
        bx1, by1, bx2, by2 = item.bbox_original
        rel_cx = ((bx1 + bx2) / 2.0 - px1) / cw
        rel_cy = ((by1 + by2) / 2.0 - py1) / ch
        rel_w = (bx2 - bx1) / cw
        rel_h = (by2 - by1) / ch

        label_parts = [f"0 {rel_cx:.6f} {rel_cy:.6f} {rel_w:.6f} {rel_h:.6f}"]

        kpts_xy_arr = data["kpts_xy"]
        kpts_conf_arr = data["kpts_conf"]

        if kpts_xy_arr is not None and kpts_conf_arr is not None:
            for (kx, ky), kconf in zip(kpts_xy_arr, kpts_conf_arr):
                if kconf < 0.35:
                    label_parts.append("0.000000 0.000000 0")
                else:
                    rel_kx = (kx - px1) / cw
                    rel_ky = (ky - py1) / ch
                    vis_flag = 2 if (0 <= rel_kx <= 1.0 and 0 <= rel_ky <= 1.0) else 1
                    label_parts.append(f"{rel_kx:.6f} {rel_ky:.6f} {vis_flag}")

        label_content = " ".join(label_parts) + "\n"
        (lbl_out_dir / lbl_name).write_text(label_content, encoding="utf-8")

    cap.release()
    logger.info(f"Video '{video_path.name}': candidates={len(scores_list)}, selected clean 16-kpt frames={selected_count}")
    return scores_list


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Extract video frames/crops with padding and 16-keypoint pose annotations (cow16 schema)."
    )
    parser.add_argument("--source", type=Path, required=True, help="Path to video file or folder of videos.")
    parser.add_argument("--out", type=Path, default=Path("data/active/stage3_scored_frames"), help="Output dataset path.")
    parser.add_argument(
        "--pose-model",
        type=Path,
        default=Path("runs/pose/runs/pose/train-cow16-v4-medium-hardview/weights/best.pt"),
        help="Path to 16-keypoint YOLO pose model.",
    )
    parser.add_argument("--padding-ratio", type=float, default=0.20, help="Margin expansion ratio around bbox (default 0.20 = +20%).")
    parser.add_argument("--min-score", type=float, default=50.0, help="Minimum quality score (0..100) to keep crop.")
    parser.add_argument("--sample-fps", type=float, default=1.0, help="Frame sampling rate per second.")
    parser.add_argument("--max-per-video", type=int, default=100, help="Maximum crops to select per video.")
    parser.add_argument("--min-size", type=int, default=128, help="Minimum width/height in px for crop.")
    parser.add_argument("--conf-thresh", type=float, default=0.25, help="YOLO detection confidence threshold.")
    parser.add_argument("--render-overlays", action="store_true", default=True, help="Render overlay images with 16 keypoints drawn for visual review.")
    parser.add_argument("--device", default="0", help="CUDA device or 'cpu'.")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    output_dir = args.out.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    # Collect videos
    if args.source.is_file() and args.source.suffix.lower() in VIDEO_EXTS:
        videos = [args.source]
    elif args.source.is_dir():
        videos = sorted([p for p in args.source.rglob("*") if p.is_file() and p.suffix.lower() in VIDEO_EXTS])
    else:
        raise SystemExit(f"No valid video found at source: {args.source}")

    logger.info(f"Found {len(videos)} video(s) for Stage 3 16-keypoint pose data preparation.")

    # Load 16-keypoint pose model
    pose_model = None
    if HAS_ULTRALYTICS:
        if args.pose_model.exists():
            logger.info(f"Loading trained 16-keypoint pose model: {args.pose_model}")
            pose_model = YOLO(str(args.pose_model))
        else:
            fallback_pose = Path("models/pretrained/yolo26n-pose.pt")
            if fallback_pose.exists():
                logger.warning(f"16-kpt model not found at '{args.pose_model}'. Loading fallback pose model: {fallback_pose}")
                pose_model = YOLO(str(fallback_pose))

    all_scores: list[dict[str, Any]] = []
    for video in videos:
        scores = process_video(video, output_dir, pose_model, args)
        for score_item in scores:
            d = asdict(score_item)
            d["video"] = video.name
            all_scores.append(d)

    # Write manifest CSV
    manifest_csv = output_dir / "manifest.csv"
    if all_scores:
        fieldnames = ["video"] + [k for k in all_scores[0].keys() if k != "video"]
        with manifest_csv.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(all_scores)

    # Write data.yaml for 16-keypoint pose training
    yaml_content = f"""path: {output_dir.as_posix()}
train: images
val: images
names:
  0: cow
kpt_shape: [16, 3]
flip_idx: [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]
"""
    (output_dir / "data.yaml").write_text(yaml_content, encoding="utf-8")

    # Write summary JSON
    selected_total = sum(1 for s in all_scores if s["selected"])
    summary = {
        "videos_processed": len(videos),
        "total_candidates": len(all_scores),
        "selected_clean_frames": selected_total,
        "keypoints_count": 16,
        "padding_ratio": args.padding_ratio,
        "min_score": args.min_score,
        "output_dir": output_dir.as_posix(),
        "workflow": "AI model-assisted prelabeling -> visual overlay rendering -> human review prior to Stage 3 training promotion",
    }
    (output_dir / "summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")

    logger.info(f"DONE. Extracted {selected_total} clean, padded frames with 16-keypoint labels & visual overlays to '{output_dir}'.")


if __name__ == "__main__":
    main()

