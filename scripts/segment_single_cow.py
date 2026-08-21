"""Tool for high-precision Cow Instance Segmentation & Background Cutout.

Features:
1. Generates tight Polygon Masks around cow body.
2. Extracts clean PNG Cutout of the cow (transparent background).
3. Evaluates single cow or batch images/videos.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import cv2
import numpy as np
from ultralytics import YOLO


def segment_cow_image(model: YOLO, img_path: str, out_dir: Path, conf: float = 0.35):
    img = cv2.imread(img_path)
    if img is None:
        print(f"Error loading image: {img_path}")
        return

    h, w = img.shape[:2]

    # Predict Segmentation Masks (class 19 in COCO = cow)
    results = model.predict(img, conf=conf, classes=[19], verbose=False)[0]

    annotated = img.copy()
    cutout = np.zeros((h, w, 4), dtype=np.uint8)

    if results.masks is not None and len(results.masks) > 0:
        # Get polygon coordinates & binary mask of primary cow
        masks_data = results.masks.data.cpu().numpy() # (N, H, W)
        boxes = results.boxes.xyxy.cpu().numpy()

        for idx, (mask_raw, box) in enumerate(zip(masks_data, boxes)):
            # Resize mask to original image dimensions
            mask = cv2.resize(mask_raw.astype(np.float32), (w, h)) > 0.5

            # 1. Overlay colored polygon mask
            color_mask = np.zeros_like(img, dtype=np.uint8)
            color_mask[mask] = (0, 255, 128) # Bright Cyan/Green mask
            annotated = cv2.addWeighted(annotated, 1.0, color_mask, 0.45, 0)

            # Draw polygon contour border
            contours, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            cv2.drawContours(annotated, contours, -1, (0, 255, 255), 2, cv2.LINE_AA)

            # Bounding box & label
            x1, y1, x2, y2 = map(int, box)
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (255, 140, 0), 2)
            cv2.putText(annotated, f"Cow Segmented #{idx+1}", (x1, max(y1 - 6, 20)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2, cv2.LINE_AA)

            # 2. Create Transparent PNG Cutout (keeping ONLY the cow, removing background)
            for c in range(3):
                cutout[:, :, c][mask] = img[:, :, c][mask]
            cutout[:, :, 3][mask] = 255 # Alpha channel

    out_dir.mkdir(parents=True, exist_ok=True)
    stem = Path(img_path).stem
    out_mask_path = out_dir / f"{stem}_seg_mask.jpg"
    out_cutout_path = out_dir / f"{stem}_cutout.png"

    cv2.imwrite(str(out_mask_path), annotated)
    cv2.imwrite(str(out_cutout_path), cutout)

    print(f"✅ Segmentation Mask saved to: {out_mask_path}")
    print(f"✅ Transparent PNG Cutout saved to: {out_cutout_path}")


def main():
    parser = argparse.ArgumentParser(description="Cow Instance Segmentation Tool")
    parser.add_argument("--image", required=True, help="Path to input cow image")
    parser.add_argument("--model", default="models/pretrained/yolo26s-seg.pt", help="Segmentation model path")
    parser.add_argument("--out", default="runs/segmentation_results", help="Output directory")
    parser.add_argument("--conf", type=float, default=0.35, help="Confidence threshold")
    args = parser.parse_args()

    workspace = Path(__file__).resolve().parents[1]
    out_dir = (workspace / args.out).resolve()
    img_path = (workspace / args.image).resolve() if not Path(args.image).is_absolute() else Path(args.image)

    model = YOLO(args.model)
    segment_cow_image(model, str(img_path), out_dir, conf=args.conf)


if __name__ == "__main__":
    main()

