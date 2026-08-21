"""
Mine and Classify Hard Poses for Cow Pose v8.6 Upgrade.

Implements the 8-point error analysis roadmap:
1. Scans video library using YOLO26 detection + YOLO26l-pose v8.5.
2. Extracts and categorizes frames into 10 hard-pose categories:
   - 01_lying (Bò nằm)
   - 02_head_down (Cúi đầu / Ăn cỏ)
   - 03_head_turned (Quay đầu sang trái/phải)
   - 04_body_turned_vertical (Quay thân / Đứng dọc)
   - 05_leg_crossing_occlusion (Chân chồng / Đan chéo)
   - 06_crowd_occlusion (Bị con khác che)
   - 07_near_camera_truncated (Bò sát camera / Bị cắt mép)
   - 08_top_down_view (Góc nhìn từ trên xuống)
   - 09_front_rear_view (Góc nhìn trước/sau)
   - 10_low_light_contrast (Ánh sáng tối / Ngược sáng)
3. Computes Keypoint Confidence & Error Matrix across all 16 joints.
4. Generates visual skeleton overlays for rapid manual auditing and outputs YOLO pose labels.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import os
import random
import sys
from collections import defaultdict
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# 16-Keypoint Schema (Anatomical order)
KEYPOINT_NAMES_16 = [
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

# Skeleton edges: (pt1, pt2, color BGR)
SKELETON_EDGES = [
    (0, 1, (255, 200, 0)),    # Head -> Neck (Cyan-Yellow)
    (1, 2, (0, 255, 255)),    # Neck -> Spine (Yellow)
    (2, 9, (0, 200, 255)),    # Spine -> Coccyx (Orange)
    # Right Front (Blue shades)
    (1, 3, (255, 100, 0)),
    (3, 4, (255, 150, 0)),
    (4, 5, (255, 220, 0)),
    # Left Front (Green shades)
    (1, 6, (0, 255, 100)),
    (6, 7, (0, 220, 150)),
    (7, 8, (0, 255, 220)),
    # Right Hind (Purple/Magenta shades)
    (9, 10, (200, 0, 255)),
    (10, 11, (220, 50, 255)),
    (11, 12, (255, 100, 255)),
    # Left Hind (Red/Coral shades)
    (9, 13, (0, 100, 255)),
    (13, 14, (0, 150, 255)),
    (14, 15, (50, 200, 255)),
]


def box_iou(box1: np.ndarray, box2: np.ndarray) -> float:
    x1 = max(box1[0], box2[0])
    y1 = max(box1[1], box2[1])
    x2 = min(box1[2], box2[2])
    y2 = min(box1[3], box2[3])
    inter_w = max(0.0, x2 - x1)
    inter_h = max(0.0, y2 - y1)
    inter = inter_w * inter_h
    area1 = (box1[2] - box1[0]) * (box1[3] - box1[1])
    area2 = (box2[2] - box2[0]) * (box2[3] - box2[1])
    union = area1 + area2 - inter
    return inter / union if union > 0 else 0.0


def classify_cow_pose(
    kpts: np.ndarray,          # Shape (16, 3): x, y, conf
    box: np.ndarray,           # Shape (4,): x1, y1, x2, y2
    all_boxes: list[np.ndarray],
    img_w: int,
    img_h: int,
    crop_bgr: np.ndarray
) -> Tuple[List[str], Dict[str, float]]:
    """
    Classifies a cow pose into one or more difficult categories.
    Returns (categories, metrics_dict).
    """
    categories = []
    metrics = {}

    bw = max(1.0, box[2] - box[0])
    bh = max(1.0, box[3] - box[1])
    aspect_ratio = bw / bh
    metrics["aspect_ratio"] = round(aspect_ratio, 3)

    # Keypoint confidences
    confs = kpts[:, 2]
    mean_conf = float(np.mean(confs))
    min_conf = float(np.min(confs))
    low_conf_count = int(np.sum(confs < 0.35))
    metrics["mean_conf"] = round(mean_conf, 3)
    metrics["low_conf_kpts"] = low_conf_count

    # Lighting / Contrast on cow ROI
    if crop_bgr.size > 0:
        gray = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2GRAY)
        mean_brightness = float(np.mean(gray))
        contrast_std = float(np.std(gray))
    else:
        mean_brightness = 128.0
        contrast_std = 50.0
    metrics["mean_brightness"] = round(mean_brightness, 1)

    # 1. Low light or extreme contrast
    if mean_brightness < 45.0 or contrast_std < 18.0 or mean_brightness > 225.0:
        categories.append("10_low_light_contrast")

    # 2. Near camera / truncated border
    margin_x = 0.015 * img_w
    margin_y = 0.015 * img_h
    is_at_border = (box[0] <= margin_x or box[1] <= margin_y or 
                    box[2] >= img_w - margin_x or box[3] >= img_h - margin_y)
    box_area_ratio = (bw * bh) / (img_w * img_h)
    metrics["box_area_ratio"] = round(box_area_ratio, 3)
    if (is_at_border and box_area_ratio > 0.15) or box_area_ratio > 0.45:
        categories.append("07_near_camera_truncated")

    # 3. Crowd occlusion (overlap with other cows)
    max_iou = 0.0
    for other_b in all_boxes:
        if np.array_equal(other_b, box):
            continue
        iou = box_iou(box, other_b)
        if iou > max_iou:
            max_iou = iou
    metrics["crowd_iou"] = round(max_iou, 3)
    if max_iou >= 0.12:
        categories.append("06_crowd_occlusion")

    # Keypoint geometric features
    head_y = kpts[0, 1]
    neck_y = kpts[1, 1]
    spine_y = kpts[2, 1]
    coccyx_y = kpts[9, 1]

    # Front hooves (5: right, 8: left), Hind hooves (12: right, 15: left)
    f_hoofs_y = [kpts[5, 1], kpts[8, 1]]
    h_hoofs_y = [kpts[12, 1], kpts[15, 1]]
    all_hoofs_y = f_hoofs_y + h_hoofs_y
    max_hoof_y = max(all_hoofs_y) if all_hoofs_y else box[3]

    # 4. Lying down (Bò nằm): wide aspect ratio, compact vertical leg span
    # In lying cows, spine to hoof vertical distance is much smaller compared to width
    leg_vertical_span = (max_hoof_y - min(neck_y, spine_y)) / bh
    metrics["leg_span_ratio"] = round(leg_vertical_span, 3)
    if (aspect_ratio >= 1.35 and leg_vertical_span < 0.65) or aspect_ratio >= 1.65:
        categories.append("01_lying")

    # 5. Head down / Grazing / Eating
    # Head is lower than neck or close to hoof level
    if head_y > neck_y + (0.05 * bh) or (head_y >= box[1] + 0.60 * bh):
        categories.append("02_head_down")

    # 6. Head turned left/right (perpendicular to body spine)
    head_x = kpts[0, 0]
    neck_x = kpts[1, 0]
    spine_x = kpts[2, 0]
    coccyx_x = kpts[9, 0]
    spine_dx = coccyx_x - spine_x
    spine_dy = coccyx_y - spine_y
    neck_head_dx = head_x - neck_x
    neck_head_dy = head_y - neck_y

    spine_angle = math.atan2(spine_dy, spine_dx) if (spine_dx != 0 or spine_dy != 0) else 0.0
    head_angle = math.atan2(neck_head_dy, neck_head_dx) if (neck_head_dx != 0 or neck_head_dy != 0) else 0.0
    angle_diff = abs(spine_angle - head_angle) * (180.0 / math.pi)
    if angle_diff > 180.0:
        angle_diff = 360.0 - angle_diff
    metrics["head_turn_angle"] = round(angle_diff, 1)
    if 45.0 <= angle_diff <= 135.0:
        categories.append("03_head_turned")

    # 7. Body turned vertical / Longitudinal standing (w/h <= 0.85)
    if aspect_ratio <= 0.82:
        categories.append("04_body_turned_vertical")

    # 8. Front / Rear view
    # Distance between head and coccyx is very small along X relative to body height
    trunk_x_span = abs(head_x - coccyx_x) / bw
    metrics["trunk_x_span"] = round(trunk_x_span, 3)
    if trunk_x_span < 0.35 and aspect_ratio < 1.1:
        categories.append("09_front_rear_view")

    # 9. Top-down view
    # In steep top-down cameras, legs appear compressed and spine runs across top of frame
    if aspect_ratio < 1.25 and leg_vertical_span < 0.55 and not ("01_lying" in categories):
        categories.append("08_top_down_view")

    # 10. Leg crossing / Leg occlusion
    # Distance between left & right hooves is tiny (< 0.04 bw) or overlapping knees
    rf_hoof = kpts[5, :2]
    lf_hoof = kpts[8, :2]
    rh_hoof = kpts[12, :2]
    lh_hoof = kpts[15, :2]

    f_hoof_dist = np.linalg.norm(rf_hoof - lf_hoof) / bw
    h_hoof_dist = np.linalg.norm(rh_hoof - lh_hoof) / bw
    metrics["f_hoof_dist"] = round(float(f_hoof_dist), 3)
    metrics["h_hoof_dist"] = round(float(h_hoof_dist), 3)

    if (f_hoof_dist < 0.045 or h_hoof_dist < 0.045 or low_conf_count >= 4) and not ("01_lying" in categories):
        categories.append("05_leg_crossing_occlusion")

    # Default fallback category if difficult keypoints
    if not categories and (low_conf_count >= 3 or min_conf < 0.25):
        categories.append("05_leg_crossing_occlusion")

    return categories, metrics


def draw_skeleton_overlay(
    img: np.ndarray,
    box: np.ndarray,
    kpts: np.ndarray,
    categories: list[str],
    metrics: dict
) -> np.ndarray:
    """Draws rich colored skeleton overlay with keypoints, links and info badge."""
    vis = img.copy()
    x1, y1, x2, y2 = [int(v) for v in box]

    # Draw semi-transparent bounding box
    cv2.rectangle(vis, (x1, y1), (x2, y2), (0, 255, 128), 2)

    # Draw edges
    for (idx1, idx2, color) in SKELETON_EDGES:
        p1 = kpts[idx1]
        p2 = kpts[idx2]
        if p1[2] > 0.15 and p2[2] > 0.15:
            pt1 = (int(p1[0]), int(p1[1]))
            pt2 = (int(p2[0]), int(p2[1]))
            cv2.line(vis, pt1, pt2, color, 3, cv2.LINE_AA)

    # Draw keypoint dots
    for i, (kx, ky, conf) in enumerate(kpts):
        if conf <= 0.10:
            continue
        pt = (int(kx), int(ky))
        # Color based on confidence: Green (>0.6), Yellow (0.35-0.6), Red (<0.35)
        if conf >= 0.60:
            dot_color = (0, 255, 0)
        elif conf >= 0.35:
            dot_color = (0, 255, 255)
        else:
            dot_color = (0, 0, 255)
        
        cv2.circle(vis, pt, 5, dot_color, -1, cv2.LINE_AA)
        cv2.circle(vis, pt, 6, (0, 0, 0), 1, cv2.LINE_AA)

    # Draw category badge
    cat_text = " | ".join([c.split("_", 1)[-1] for c in categories]) if categories else "Normal"
    badge_text = f"{cat_text} (Conf: {metrics.get('mean_conf', 0):.2f}, AR: {metrics.get('aspect_ratio', 0):.2f})"
    
    cv2.rectangle(vis, (x1, max(0, y1 - 24)), (x1 + len(badge_text) * 9 + 10, max(24, y1)), (20, 20, 20), -1)
    cv2.putText(vis, badge_text, (x1 + 5, max(16, y1 - 7)), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 255, 255), 1, cv2.LINE_AA)

    return vis


def export_yolo_pose_label(
    label_path: Path,
    box: np.ndarray,
    kpts: np.ndarray,
    img_w: int,
    img_h: int
):
    """
    Exports normalized YOLO pose format line:
    <class_id> <cx> <cy> <w> <h> <k1_x> <k1_y> <k1_v> ... <k16_x> <k16_y> <k16_v>
    v=0: absent/out of bounds, v=1: occluded (conf 0.15-0.45), v=2: visible (conf > 0.45)
    """
    bw = (box[2] - box[0]) / img_w
    bh = (box[3] - box[1]) / img_h
    cx = (box[0] + box[2]) / (2.0 * img_w)
    cy = (box[1] + box[3]) / (2.0 * img_h)

    parts = [f"0 {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}"]
    for (kx, ky, conf) in kpts:
        norm_x = max(0.0, min(1.0, kx / img_w))
        norm_y = max(0.0, min(1.0, ky / img_h))
        if conf < 0.15 or kx < 0 or ky < 0 or kx > img_w or ky > img_h:
            v = 0
        elif conf < 0.45:
            v = 1  # Occluded but labeled
        else:
            v = 2  # Visible
        parts.append(f"{norm_x:.6f} {norm_y:.6f} {v}")

    label_path.parent.mkdir(parents=True, exist_ok=True)
    label_path.write_text(" ".join(parts) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="Mine Hard Cow Poses for v8.6 Error Analysis")
    parser.add_argument("--videos-dir", type=Path, default=Path("data/sources/videos/all"))
    parser.add_argument("--det-model", type=Path, default=Path("runs/detect/runs/detect/detect-v6-1-yolo26m-max/weights/best.pt"))
    parser.add_argument("--pose-model", type=Path, default=Path("runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt"))
    parser.add_argument("--out-dir", type=Path, default=Path("data/active/v8_6_hard_cases_review"))
    parser.add_argument("--max-videos", type=int, default=50, help="Number of diverse sample videos to scan")
    parser.add_argument("--frames-per-video", type=int, default=15, help="Candidate frames to inspect per video")
    parser.add_argument("--target-hard-samples", type=int, default=400, help="Target hard examples to extract")
    parser.add_argument("--device", default="0")
    args = parser.parse_args()

    out_dir = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 70)
    print("🐄 COW POSE v8.6 HARD-CASE MINING & ERROR ANALYSIS SCANNER")
    print(f"📁 Video Library: {args.videos_dir.resolve()}")
    print(f"🎯 Detection Model: {args.det_model}")
    print(f"🦴 Pose Model v8.5: {args.pose_model}")
    print(f"💾 Output Directory: {out_dir.resolve()}")
    print("=" * 70)

    # 1. Load models
    det_model = YOLO(str(args.det_model))
    pose_model = YOLO(str(args.pose_model))

    # 2. Select diverse videos
    all_videos = sorted(list(args.videos_dir.glob("*.mp4")) + list(args.videos_dir.glob("*.avi")))
    if not all_videos:
        print(f"❌ No videos found in {args.videos_dir}")
        return

    random.seed(42)
    # Group videos by prefix to ensure diverse sources (e.g. cbvd5, zenodo, calve, etc.)
    grouped_sources = defaultdict(list)
    for v in all_videos:
        prefix = v.stem.split("__")[0] if "__" in v.stem else v.stem[:6]
        grouped_sources[prefix].append(v)

    selected_videos: list[Path] = []
    groups = list(grouped_sources.keys())
    random.shuffle(groups)
    while len(selected_videos) < args.max_videos and any(grouped_sources.values()):
        for g in groups:
            if grouped_sources[g]:
                selected_videos.append(grouped_sources[g].pop(0))
                if len(selected_videos) >= args.max_videos:
                    break

    print(f"🎬 Selected {len(selected_videos)} diverse video sources across {len(groups)} source domains.")

    # 3. Stats trackers
    category_counts = defaultdict(int)
    kpt_conf_sums = np.zeros(16, dtype=np.float64)
    kpt_counts = np.zeros(16, dtype=np.int64)
    kpt_low_conf_counts = np.zeros(16, dtype=np.int64)
    manifest_rows = []
    saved_samples = 0

    for vid_idx, vid_path in enumerate(selected_videos, 1):
        if saved_samples >= args.target_hard_samples:
            print(f"✅ Reached target {args.target_hard_samples} hard samples!")
            break

        cap = cv2.VideoCapture(str(vid_path))
        if not cap.isOpened():
            continue

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        if total_frames <= 10:
            cap.release()
            continue

        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        frame_step = max(1, total_frames // args.frames_per_video)
        frame_indices = [i * frame_step for i in range(args.frames_per_video) if i * frame_step < total_frames]

        print(f"[{vid_idx}/{len(selected_videos)}] Scanning {vid_path.name[:35]} ({total_frames} frames)...")

        for f_idx in frame_indices:
            cap.set(cv2.CAP_PROP_POS_FRAMES, f_idx)
            ret, frame = cap.read()
            if not ret or frame is None:
                continue

            img_h, img_w = frame.shape[:2]

            # Run detection
            det_res = det_model.predict(
                frame,
                conf=0.25,
                iou=0.45,
                imgsz=640,
                classes=[0],
                verbose=False,
                device=args.device
            )[0]

            if det_res.boxes is None or len(det_res.boxes) == 0:
                continue

            boxes_xyxy = det_res.boxes.xyxy.cpu().numpy()
            all_boxes = [b for b in boxes_xyxy]

            for b_idx, box in enumerate(boxes_xyxy):
                x1, y1, x2, y2 = [int(v) for v in box]
                x1_c, y1_c = max(0, x1), max(0, y1)
                x2_c, y2_c = min(img_w, x2), min(img_h, y2)
                if x2_c <= x1_c or y2_c <= y1_c:
                    continue

                crop = frame[y1_c:y2_c, x1_c:x2_c]
                if crop.size == 0:
                    continue

                # Run Pose on crop or full image
                # Letterbox crop inference for maximum keypoint precision
                pose_res = pose_model.predict(
                    crop,
                    conf=0.15,
                    imgsz=640,
                    verbose=False,
                    device=args.device
                )[0]

                if pose_res.keypoints is None or len(pose_res.keypoints) == 0:
                    continue

                # Get best keypoint prediction in crop and unproject to frame coordinates
                crop_kpts = pose_res.keypoints.data[0].cpu().numpy()  # (16, 3)
                frame_kpts = crop_kpts.copy()
                frame_kpts[:, 0] += x1_c
                frame_kpts[:, 1] += y1_c

                # Classify Hard Poses
                categories, metrics = classify_cow_pose(
                    frame_kpts, box, all_boxes, img_w, img_h, crop
                )

                if not categories:
                    continue

                # Record keypoint confidence stats
                for k_i in range(16):
                    c_val = float(frame_kpts[k_i, 2])
                    kpt_conf_sums[k_i] += c_val
                    kpt_counts[k_i] += 1
                    if c_val < 0.35:
                        kpt_low_conf_counts[k_i] += 1

                saved_samples += 1
                primary_cat = categories[0]
                category_counts[primary_cat] += 1
                for extra_c in categories[1:]:
                    category_counts[extra_c] += 1

                # Save assets
                sample_id = f"hard_{vid_path.stem[:12]}_f{f_idx}_b{b_idx}"
                
                # Subdir for primary category
                cat_dir = out_dir / primary_cat
                img_path = cat_dir / "images" / f"{sample_id}.jpg"
                lbl_path = cat_dir / "labels" / f"{sample_id}.txt"
                vis_path = cat_dir / "visual_overlays" / f"{sample_id}_overlay.jpg"

                img_path.parent.mkdir(parents=True, exist_ok=True)
                lbl_path.parent.mkdir(parents=True, exist_ok=True)
                vis_path.parent.mkdir(parents=True, exist_ok=True)

                # Save raw image frame
                cv2.imwrite(str(img_path), frame)

                # Save YOLO pose label
                export_yolo_pose_label(lbl_path, box, frame_kpts, img_w, img_h)

                # Save skeleton overlay visual
                overlay_img = draw_skeleton_overlay(frame, box, frame_kpts, categories, metrics)
                cv2.imwrite(str(vis_path), overlay_img)

                manifest_rows.append({
                    "sample_id": sample_id,
                    "video": vid_path.name,
                    "frame_idx": f_idx,
                    "primary_category": primary_cat,
                    "all_categories": ";".join(categories),
                    "aspect_ratio": metrics["aspect_ratio"],
                    "mean_conf": metrics["mean_conf"],
                    "low_conf_kpts": metrics["low_conf_kpts"],
                    "img_path": str(img_path.relative_to(out_dir)),
                    "vis_path": str(vis_path.relative_to(out_dir))
                })

                if saved_samples % 50 == 0:
                    print(f"  ⛏️ Mined {saved_samples} hard samples so far...")

        cap.release()

    # 4. Compute and save Keypoint Error Matrix & Breakdown
    kpt_report = []
    for k_i in range(16):
        total_k = max(1, kpt_counts[k_i])
        avg_c = float(kpt_conf_sums[k_i] / total_k)
        low_pct = float(kpt_low_conf_counts[k_i] / total_k * 100.0)
        kpt_report.append({
            "id": k_i,
            "name": KEYPOINT_NAMES_16[k_i],
            "average_confidence": round(avg_c, 3),
            "low_confidence_pct": round(low_pct, 1),
            "samples_analyzed": int(total_k)
        })

    summary_report = {
        "total_hard_samples_mined": saved_samples,
        "category_breakdown": dict(category_counts),
        "keypoint_error_matrix": kpt_report
    }

    # Save manifest.csv
    manifest_file = out_dir / "manifest.csv"
    if manifest_rows:
        with manifest_file.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=list(manifest_rows[0].keys()))
            writer.writeheader()
            writer.writerows(manifest_rows)

    # Save summary_report.json
    summary_file = out_dir / "error_matrix_summary.json"
    summary_file.write_text(json.dumps(summary_report, indent=2, ensure_ascii=False), encoding="utf-8")

    print("\n" + "=" * 70)
    print("🎯 MINING & ERROR ANALYSIS COMPLETE!")
    print(f"📊 Total Hard Samples Mined: {saved_samples}")
    print("\n📌 Breakdown by Hard Pose Category:")
    for cat, count in sorted(category_counts.items(), key=lambda x: x[1], reverse=True):
        print(f"  - {cat:30s}: {count:4d} samples")

    print("\n🦴 Keypoint Confidence & Error Matrix (Sorted by Difficulty):")
    for k in sorted(kpt_report, key=lambda x: x["low_confidence_pct"], reverse=True):
        print(f"  - {k['id']:2d} {k['name']:20s}: Avg Conf = {k['average_confidence']:.3f} | Error/Low-Conf Rate = {k['low_confidence_pct']:.1f}%")

    print(f"\n📂 Results exported to: {out_dir.resolve()}")
    print("=" * 70)


if __name__ == "__main__":
    main()

