"""
Batch Pre-Annotate Stage 1 Cow Images with 16 Keypoints using Trained Top-Down YOLO Pose Model (GPU Accelerated).

Usage:
  python scripts/batch_pre_annotate_stage1.py --split val
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys
import cv2
import numpy as np
import torch
from tqdm import tqdm
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]
STAGE1_ROOT = WORKSPACE / "data/active/stage1_v7"
DEFAULT_MODEL = WORKSPACE / "runs/pose/runs/pose/cow-pose-v8.0-yolo26m-max-acc/weights/best.pt"
AI_MARKER = "# AI_PREANNOTATED_V7_POSE"


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL, help="Path to YOLO pose model weights")
    parser.add_argument("--split", type=str, default="val", choices=["all", "train", "val", "test"], help="Dataset split to pre-annotate")
    parser.add_argument("--max-images", type=int, default=0, help="Maximum images per split (0 for all)")
    parser.add_argument("--conf", type=float, default=0.15, help="Confidence threshold for pose detection")
    parser.add_argument("--batch-size", type=int, default=16, help="GPU batch size")
    parser.add_argument("--imgsz-crop", type=int, default=384, help="Crop pose inference resolution")
    return parser.parse_args()


def process_split(model: YOLO, split: str, max_images: int, conf: float, batch_size: int, device: str, model_path: Path, imgsz_crop: int):
    img_dir = STAGE1_ROOT / "images" / split
    lbl_dir = STAGE1_ROOT / "labels" / split
    lbl_dir.mkdir(parents=True, exist_ok=True)

    if not img_dir.exists():
        print(f"Skipping {split}: Image directory not found at {img_dir}")
        return

    image_files = []
    for ext in ["*.jpg", "*.png", "*.jpeg"]:
        image_files.extend(list(img_dir.glob(ext)))
    image_files = sorted(image_files)

    if max_images > 0:
        image_files = image_files[:max_images]

    to_process = []
    skipped_count = 0

    for img_path in image_files:
        lbl_path = lbl_dir / f"{img_path.stem}.txt"
        label_text = ""
        if lbl_path.exists() and lbl_path.stat().st_size > 0:
            label_text = lbl_path.read_text(encoding="utf-8", errors="ignore")

        is_human_reviewed = "# HUMAN_REVIEWED" in label_text
        if is_human_reviewed:
            skipped_count += 1
        else:
            to_process.append(img_path)

    print(f"\n[{split.upper()}] Found {len(image_files)} images ({skipped_count} human-reviewed protected, {len(to_process)} to pre-annotate with V7 Pose).", flush=True)

    if not to_process:
        print(f"[{split.upper()}] All images already human-annotated!")
        return

    processed_count = 0
    footer = (
        f"{AI_MARKER}\n"
        "# REVIEW_STATUS: NEEDS_HUMAN_REVIEW\n"
        f"# MODEL: {model_path.as_posix()}\n"
    )

    for img_path in tqdm(to_process, desc=f"Annotating {split}"):
        lbl_path = lbl_dir / f"{img_path.stem}.txt"
        img = cv2.imread(str(img_path))
        if img is None:
            continue

        height, width = img.shape[:2]

        # Read existing bounding boxes from label file
        boxes_xywhn = []
        if lbl_path.exists() and lbl_path.stat().st_size > 0:
            content = lbl_path.read_text(encoding="utf-8", errors="ignore")
            for line in content.splitlines():
                line = line.strip()
                if line and not line.startswith("#"):
                    parts = line.split()
                    if len(parts) >= 5:
                        xc, yc, w, h = map(float, parts[1:5])
                        boxes_xywhn.append([xc, yc, w, h])

        # If no bounding boxes in label file, run single full-frame prediction
        if not boxes_xywhn:
            res = model.predict(img, imgsz=640, conf=conf, device=device, verbose=False)[0]
            if res.boxes is not None and len(res.boxes) > 0:
                boxes_xywhn = res.boxes.xywhn.cpu().numpy().tolist()

        if not boxes_xywhn:
            lbl_path.write_text(footer, encoding="utf-8")
            continue

        crop_batch = []
        crop_meta = []

        for box in boxes_xywhn:
            xc, yc, w, h = box
            x1 = int((xc - w / 2.0) * width)
            y1 = int((yc - h / 2.0) * height)
            x2 = int((xc + w / 2.0) * width)
            y2 = int((yc + h / 2.0) * height)

            pad_w = int((x2 - x1) * 0.10)
            pad_h = int((y2 - y1) * 0.10)

            cx1 = max(0, x1 - pad_w)
            cy1 = max(0, y1 - pad_h)
            cx2 = min(width, x2 + pad_w)
            cy2 = min(height, y2 + pad_h)

            crop = img[cy1:cy2, cx1:cx2]
            if crop.size == 0:
                continue

            crop_batch.append(crop)
            crop_meta.append((box, cx1, cy1, cx2 - cx1, cy2 - cy1))

        rows = []
        if crop_batch:
            pose_results = model.predict(crop_batch, imgsz=imgsz_crop, conf=conf, device=device, verbose=False)

            for meta, p_res in zip(crop_meta, pose_results):
                orig_box, cx1, cy1, crop_w, crop_h = meta
                xc, yc, w, h = orig_box

                row = ["0", f"{xc:.6f}", f"{yc:.6f}", f"{w:.6f}", f"{h:.6f}"]

                if p_res.keypoints is not None and len(p_res.keypoints) > 0:
                    cands = p_res.keypoints.data.cpu().numpy() # (N, 16, 3)
                    # Pick candidate with highest mean confidence
                    best_cand = max(cands, key=lambda c: float(np.mean(c[:, 2])))

                    for k in range(16):
                        kx, ky, kc = best_cand[k]
                        if kc >= 0.10:
                            gx = (kx + cx1) / float(width)
                            gy = (ky + cy1) / float(height)
                            v = 2
                        else:
                            gx, gy, v = 0.0, 0.0, 0
                        row.extend([f"{gx:.6f}", f"{gy:.6f}", str(v)])
                else:
                    for k in range(16):
                        row.extend(["0.000000", "0.000000", "0"])

                rows.append(" ".join(row))

        if rows:
            lbl_path.write_text("\n".join(rows) + "\n" + footer, encoding="utf-8")
            processed_count += 1
        else:
            lbl_path.write_text(footer, encoding="utf-8")

    print(f"[{split.upper()}] Finished: {processed_count} images pre-annotated with 16 keypoints.", flush=True)


def main():
    args = parse_args()
    if not args.model.exists():
        print(f"Error: Model weights not found at {args.model}")
        sys.exit(1)

    device = "0" if torch.cuda.is_available() else "cpu"
    print(f"===========================================================")
    print(f"  Top-Down Pre-Annotating Stage 1 Keypoints (Device: {device})")
    print(f"  Model: {args.model}")
    print(f"===========================================================")

    model = YOLO(str(args.model))
    splits = ["train", "val", "test"] if args.split == "all" else [args.split]
    for split in splits:
        process_split(model, split, args.max_images, args.conf, args.batch_size, device, args.model, args.imgsz_crop)

    print("\nAll requested splits successfully pre-annotated!")


if __name__ == "__main__":
    main()

