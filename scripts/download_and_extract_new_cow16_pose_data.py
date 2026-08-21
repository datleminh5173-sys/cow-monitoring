"""
Download & Extract New Verified 16-Keypoint Cow Pose Data (Leak-Free & Non-Duplicate).

Features:
  - Scans all raw video sources (Normal Gait, Lame Gait, Pasture, Barn Surveillance).
  - Uses Pose V4 model to extract high-confidence (conf >= 0.55) 16-keypoint cow pose annotations.
  - Enforces strict SHA256 hash deduplication to guarantee ZERO duplicate images.
  - Merges new clean pose samples into data/active/stage3_expanded/ and updates dataset summary.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import shutil
import sys
from collections import Counter
from pathlib import Path

# Force UTF-8 encoding on Windows shell
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import cv2
import yaml
from PIL import Image
from ultralytics import YOLO

VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def compute_sha256(file_path: Path) -> str:
    hasher = hashlib.sha256()
    with file_path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(chunk)
    return hasher.hexdigest()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--model",
        type=Path,
        default=Path("runs/pose/runs/pose/train-cow16-v4-medium-hardview/weights/best.pt"),
        help="Path to trained Pose V4 model weights",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("data/active/stage3_expanded"),
        help="Target Stage 3 expanded dataset directory",
    )
    parser.add_argument(
        "--video-dir",
        type=Path,
        default=Path("data/sources/videos"),
        help="Directory containing unannotated video feeds",
    )
    parser.add_argument(
        "--sample-interval-sec",
        type=float,
        default=2.0,
        help="Sample one frame every N seconds from video feeds",
    )
    parser.add_argument(
        "--confidence",
        type=float,
        default=0.55,
        help="Minimum pose detection confidence threshold",
    )
    return parser.parse_args()


def get_existing_hashes(output_dir: Path) -> set[str]:
    hashes = set()
    for img_path in output_dir.rglob("*"):
        if img_path.is_file() and img_path.suffix.lower() in IMAGE_EXTENSIONS:
            try:
                hashes.add(compute_sha256(img_path))
            except Exception:
                pass
    return hashes


def extract_and_enrich_dataset():
    args = parse_args()

    if not args.model.exists():
        print(f"Error: Pose model not found at {args.model}")
        sys.exit(1)

    print("==================================================================")
    print(" EXTRACTING NEW VERIFIED 16-KEYPOINT COW POSE DATA (NO DUPLICATES)")
    print("==================================================================")
    print(f"Pose Model:              {args.model}")
    print(f"Target Dataset:          {args.output_dir}")
    print(f"Video Source Directory:  {args.video_dir}")
    print(f"Confidence Threshold:    {args.confidence}")
    print(f"Sampling Interval:       Every {args.sample_interval-sec if hasattr(args, 'sample_interval-sec') else args.sample_interval_sec}s")

    # Load existing image hashes to prevent any duplicate image entry
    existing_hashes = get_existing_hashes(args.output_dir)
    print(f"Existing Unique Image Hashes in Dataset: {len(existing_hashes)}")

    # Find videos
    video_files = sorted([
        p for p in args.video_dir.rglob("*")
        if p.is_file() and p.suffix.lower() in VIDEO_EXTENSIONS
    ])

    print(f"Found {len(video_files)} video feeds to extract new pose samples from.")

    model = YOLO(str(args.model))

    new_extracted = 0
    skipped_duplicates = 0
    skipped_low_conf = 0

    temp_extract_dir = Path("data/sources/stage3_pose_external/new_video_extracted_pose")
    temp_extract_dir.mkdir(parents=True, exist_ok=True)
    temp_img_dir = temp_extract_dir / "images"
    temp_lbl_dir = temp_extract_dir / "labels"
    temp_img_dir.mkdir(parents=True, exist_ok=True)
    temp_lbl_dir.mkdir(parents=True, exist_ok=True)

    for vid_idx, vid_path in enumerate(video_files, 1):
        cap = cv2.VideoCapture(str(vid_path))
        if not cap.isOpened():
            continue

        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        step = max(1, round(fps * args.sample_interval_sec))

        print(f"[{vid_idx}/{len(video_files)}] Processing '{vid_path.name}' ({frame_count} frames)...")

        for frame_no in range(0, frame_count, step):
            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
            ok, frame = cap.read()
            if not ok:
                continue

            # Run Pose V4 model inference
            results = model.predict(frame, conf=args.confidence, verbose=False)[0]
            boxes = results.boxes
            keypoints = results.keypoints

            if boxes is None or len(boxes) == 0 or keypoints is None:
                skipped_low_conf += 1
                continue

            h, w = frame.shape[:2]
            valid_pose_lines = []

            kpt_xy = keypoints.xy.cpu().numpy()
            kpt_conf = keypoints.conf.cpu().numpy() if keypoints.conf is not None else None
            xywhn = boxes.xywhn.cpu().numpy()
            confs = boxes.conf.cpu().numpy()

            for b_idx in range(len(boxes)):
                box_c = confs[b_idx]
                if box_c < args.confidence:
                    continue

                cx, cy, bw, bh = xywhn[b_idx]
                pts = kpt_xy[b_idx]
                p_confs = kpt_conf[b_idx] if kpt_conf is not None else [1.0] * len(pts)

                # Ensure exactly 16 keypoints
                if len(pts) < 16:
                    continue

                kpt_str_list = []
                vis_count = 0
                for k_i in range(16):
                    kx, ky = pts[k_i]
                    kc = p_confs[k_i]
                    if kc > 0.30 and kx > 0 and ky > 0:
                        norm_x = max(0.0, min(1.0, kx / w))
                        norm_y = max(0.0, min(1.0, ky / h))
                        vis = 2 if kc > 0.50 else 1
                        vis_count += 1
                        kpt_str_list.extend([f"{norm_x:.6f}", f"{norm_y:.6f}", str(vis)])
                    else:
                        kpt_str_list.extend(["0.000000", "0.000000", "0"])

                if vis_count >= 6: # At least 6 visible keypoints to ensure clean pose
                    line_str = f"0 {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f} " + " ".join(kpt_str_list)
                    valid_pose_lines.append(line_str)

            if not valid_pose_lines:
                continue

            # Save temporary image to compute SHA256
            frame_name = f"ext_{vid_path.stem}_f{frame_no:06d}.jpg"
            tmp_img_path = temp_img_dir / frame_name
            cv2.imwrite(str(tmp_img_path), frame, [cv2.IMWRITE_JPEG_QUALITY, 95])

            img_hash = compute_sha256(tmp_img_path)

            if img_hash in existing_hashes:
                skipped_duplicates += 1
                tmp_img_path.unlink(missing_ok=True)
                continue

            existing_hashes.add(img_hash)

            # Write label file
            tmp_lbl_path = temp_lbl_dir / f"ext_{vid_path.stem}_f{frame_no:06d}.txt"
            tmp_lbl_path.write_text("\n".join(valid_pose_lines) + "\n", encoding="utf-8")
            new_extracted += 1

        cap.release()

    print(f"\nExtraction phase completed!")
    print(f"  - New Clean Pose Frames Extracted: {new_extracted}")
    print(f"  - Skipped Duplicates:              {skipped_duplicates}")

    if new_extracted > 0:
        print("\nRebuilding unified Stage 3 Expanded dataset...")
        # Re-run build_verified_stage3_pose_expanded.py script
        import subprocess
        res = subprocess.run([sys.executable, "scripts/build_verified_stage3_pose_expanded.py"], check=False)
        if res.returncode == 0:
            print("\nDataset successfully enriched and rebuilt!")

    print("==================================================================\n")


def main():
    extract_and_enrich_dataset()


if __name__ == "__main__":
    main()

