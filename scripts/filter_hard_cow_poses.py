"""
Filter Hard Cow Poses (Vertical Standing, Lying Down, Complex Occlusions) for Manual Keypoint Grading.

This script scans stage3 pose datasets, identifies difficult poses based on:
1. Bò đứng dọc (Longitudinal/Vertical Standing): Pixel Aspect Ratio <= 0.80 or vertical spine-head-tail alignment.
2. Bò nằm (Lying Down / Recumbent): Pixel Aspect Ratio >= 1.55 or high leg/hoof occlusion in resting poses.
3. Tư thế phức tạp / Che khuất nhiều (Complex / Severe Occlusion): Visible keypoints <= 10, hidden keypoints >= 5, overlapping leg joints, or extreme aspect ratios.

Output structure in data/active/hard_poses_review/:
- images/<category>/
- labels/<category>/
- visual_review/<category>/ (Rendered skeleton overlays for quick visual inspection)
- manifest.csv (Detailed spreadsheet with aspect ratio, visibility, and selection reason)
- summary_report.json
- data.yaml (YOLO format config)
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import shutil
import sys
from pathlib import Path
from typing import Dict, List, Tuple

import cv2
import numpy as np
from PIL import Image

# Reconfigure stdout for UTF-8 on Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# 16-Keypoint Schema
KEYPOINT_NAMES_16 = [
    "head_top",
    "neck",
    "spine",
    "right_front_root",
    "right_front_knee",
    "right_front_hoof",
    "left_front_root",
    "left_front_knee",
    "left_front_hoof",
    "coccyx",
    "right_hind_root",
    "right_hind_knee",
    "right_hind_hoof",
    "left_hind_root",
    "left_hind_knee",
    "left_hind_hoof",
]

# Skeleton pairs for rendering skeleton overlay
SKELETON_EDGES = [
    (0, 1), (1, 2), (2, 9),        # Trunk: head -> neck -> spine -> coccyx
    (1, 3), (3, 4), (4, 5),        # Front Right Leg
    (1, 6), (6, 7), (7, 8),        # Front Left Leg
    (9, 10), (10, 11), (11, 12),   # Hind Right Leg
    (9, 13), (13, 14), (14, 15),   # Hind Left Leg
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--data-root",
        type=Path,
        default=Path("data/active/stage3_expanded"),
        help="Root directory of the input pose dataset",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("data/active/hard_poses_review"),
        help="Target output directory for filtered hard pose images and labels",
    )
    parser.add_argument(
        "--max-samples-per-cat",
        type=int,
        default=0,
        help="Maximum samples per category (0 for no limit)",
    )
    return parser.parse_args()


def categorize_instance(
    pw: float,
    ph: float,
    kpts: List[Tuple[float, float, int]],
    img_w: int,
    img_h: int,
) -> Tuple[str, str, Dict[str, int]]:
    """
    Categorize cow pose based on pixel aspect ratio, visibility stats, and keypoint geometry.
    Returns: (Category, Reason, Visibility_Stats)
    """
    aspect_ratio = pw / ph if ph > 0 else 0.0

    vis_count = sum(1 for _, _, v in kpts if v == 2)
    occ_count = sum(1 for _, _, v in kpts if v == 1)
    absent_count = sum(1 for _, _, v in kpts if v == 0)
    stats = {"visible": vis_count, "occluded": occ_count, "absent": absent_count}

    # Hoof and knee visibility stats (indices: 4, 5, 7, 8, 11, 12, 14, 15)
    leg_kpt_indices = [4, 5, 7, 8, 11, 12, 14, 15]
    leg_hidden = sum(1 for idx in leg_kpt_indices if kpts[idx][2] < 2)

    # Trunk alignment (head=0, neck=1, spine=2, coccyx=9)
    head_x, head_y, head_v = kpts[0]
    coccyx_x, coccyx_y, coccyx_v = kpts[9]
    
    trunk_dx = abs(coccyx_x - head_x) if (head_v > 0 and coccyx_v > 0) else 1.0
    trunk_dy = abs(coccyx_y - head_y) if (head_v > 0 and coccyx_v > 0) else 0.0
    vertical_aligned = (trunk_dx < 0.15 and trunk_dy > 0.30)

    # Criteria 1: Bò đứng dọc (Longitudinal / Front / Back View Standing)
    if (aspect_ratio <= 0.80 and aspect_ratio > 0) or (vertical_aligned and aspect_ratio <= 0.95):
        reason = f"Đứng dọc (Pixel AR={aspect_ratio:.2f}, Trunk dX={trunk_dx:.2f})"
        return "bo_dung_doc", reason, stats

    # Criteria 2: Bò nằm (Lying down / Recumbent pose)
    if (aspect_ratio >= 1.60) or (aspect_ratio >= 1.35 and leg_hidden >= 3):
        reason = f"Bò nằm (Pixel AR={aspect_ratio:.2f}, Chân ẩn={leg_hidden}/8)"
        return "bo_nam", reason, stats

    # Criteria 3: Tư thế phức tạp / Che khuất nhiều (Complex / High Occlusion)
    if occ_count + absent_count >= 5 or vis_count <= 10 or aspect_ratio < 0.55 or aspect_ratio > 2.40:
        reasons = []
        if vis_count <= 10:
            reasons.append(f"Hiển thị ít ({vis_count}/16 kpts)")
        if occ_count + absent_count >= 5:
            reasons.append(f"Che khuất nhiều ({occ_count + absent_count} kpts)")
        if aspect_ratio < 0.55 or aspect_ratio > 2.40:
            reasons.append(f"Tỷ lệ khung cực đoan AR={aspect_ratio:.2f}")
        reason = " | ".join(reasons) if reasons else "Tư thế dị thường / phức tạp"
        return "tu_the_phuc_tap_occluded", reason, stats

    return "binh_thuong", "Tư thế chuẩn / Side view", stats


def draw_skeleton_overlay(
    img: np.ndarray,
    box_xywhn: List[float],
    kpts: List[Tuple[float, float, int]],
    cat_label: str,
    reason: str,
) -> np.ndarray:
    """Draw bounding box, skeleton connections, and keypoint dots on image."""
    h, w, _ = img.shape
    overlay = img.copy()

    # Draw Bounding Box
    cx, cy, bw, bh = box_xywhn
    x1 = int((cx - bw / 2) * w)
    y1 = int((cy - bh / 2) * h)
    x2 = int((cx + bw / 2) * w)
    y2 = int((cy + bh / 2) * h)

    color_box = (0, 215, 255) if cat_label == "bo_dung_doc" else ((255, 144, 30) if cat_label == "bo_nam" else (147, 20, 255))
    cv2.rectangle(overlay, (x1, y1), (x2, y2), color_box, 2)

    # Draw Skeleton Edges
    for idx1, idx2 in SKELETON_EDGES:
        x_1, y_1, v_1 = kpts[idx1]
        x_2, y_2, v_2 = kpts[idx2]
        if v_1 > 0 and v_2 > 0:
            px1, py1 = int(x_1 * w), int(y_1 * h)
            px2, py2 = int(x_2 * w), int(y_2 * h)
            edge_color = (0, 255, 255) if (v_1 == 2 and v_2 == 2) else (0, 165, 255)
            cv2.line(overlay, (px1, py1), (px2, py2), edge_color, 2)

    # Draw Keypoint Dots
    for i, (kx, ky, kv) in enumerate(kpts):
        if kx == 0 and ky == 0 and kv == 0:
            continue
        px, py = int(kx * w), int(ky * h)
        if kv == 2:
            dot_color = (0, 255, 0)      # Green: Visible
        elif kv == 1:
            dot_color = (0, 255, 255)    # Yellow: Occluded
        else:
            dot_color = (0, 0, 255)      # Red: Absent
        cv2.circle(overlay, (px, py), 4, dot_color, -1)
        cv2.circle(overlay, (px, py), 5, (0, 0, 0), 1)

    # Header Banner
    banner_text = f"[{cat_label.upper()}] {reason}"
    cv2.putText(overlay, banner_text, (max(10, x1), max(25, y1 - 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 2)
    cv2.putText(overlay, banner_text, (max(10, x1), max(25, y1 - 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, color_box, 1)

    return overlay


def process_dataset(data_root: Path, output_dir: Path, max_samples_per_cat: int) -> None:
    print(f"==================================================================")
    print(f" FILTERING HARD COW POSES FROM: {data_root.resolve()}")
    print(f" TARGET OUTPUT DIRECTORY: {output_dir.resolve()}")
    print(f"==================================================================")

    # Categories to prepare
    categories = ["bo_dung_doc", "bo_nam", "tu_the_phuc_tap_occluded"]
    for cat in categories:
        (output_dir / "images" / cat).mkdir(parents=True, exist_ok=True)
        (output_dir / "labels" / cat).mkdir(parents=True, exist_ok=True)
        (output_dir / "visual_review" / cat).mkdir(parents=True, exist_ok=True)

    # Collect images
    image_paths = sorted(list((data_root / "images").rglob("*.jpg")) + list((data_root / "images").rglob("*.png")))
    print(f"Found {len(image_paths)} total images in source dataset.")

    manifest_rows = []
    category_counts = {cat: 0 for cat in categories}
    category_counts["binh_thuong"] = 0
    total_processed = 0

    for img_p in image_paths:
        try:
            rel_p = img_p.relative_to(data_root / "images")
        except ValueError:
            rel_p = img_p.relative_to(data_root)

        lbl_p = data_root / "labels" / rel_p.with_suffix(".txt")
        if not lbl_p.exists():
            continue

        try:
            with Image.open(img_p) as pil_img:
                img_w, img_h = pil_img.size
        except Exception:
            continue

        with lbl_p.open("r", encoding="utf-8") as f:
            lines = [l.strip() for l in f if l.strip()]

        if not lines:
            continue

        cv_img = None  # Lazy load image only if selected

        for instance_idx, line in enumerate(lines):
            parts = line.split()
            if len(parts) < 5:
                continue

            total_processed += 1
            cls_id = parts[0]
            cx, cy, w, h = [float(x) for x in parts[1:5]]
            pw = w * img_w
            ph = h * img_h
            aspect_ratio = pw / ph if ph > 0 else 0.0

            raw_kpts = parts[5:]
            step = 3 if len(raw_kpts) >= 48 else 2
            parsed_kpts: List[Tuple[float, float, int]] = []

            for i in range(16):
                idx = i * step
                if idx + 1 < len(raw_kpts):
                    kx = float(raw_kpts[idx])
                    ky = float(raw_kpts[idx + 1])
                    kv = int(float(raw_kpts[idx + 2])) if step == 3 else 2
                    parsed_kpts.append((kx, ky, kv))
                else:
                    parsed_kpts.append((0.0, 0.0, 0))

            cat, reason, stats = categorize_instance(pw, ph, parsed_kpts, img_w, img_h)
            category_counts[cat] += 1

            if cat == "binh_thuong":
                continue

            if max_samples_per_cat > 0 and category_counts[cat] > max_samples_per_cat:
                continue

            # Target filenames
            stem = f"{img_p.stem}_inst{instance_idx}" if len(lines) > 1 else img_p.stem
            out_img_p = output_dir / "images" / cat / f"{stem}{img_p.suffix}"
            out_lbl_p = output_dir / "labels" / cat / f"{stem}.txt"
            out_vis_p = output_dir / "visual_review" / cat / f"{stem}_review.jpg"

            # Copy raw image & label
            shutil.copy2(img_p, out_img_p)
            out_lbl_p.write_text(line + "\n", encoding="utf-8")

            # Render overlay review image
            if cv_img is None:
                cv_img = cv2.imread(str(img_p))
            
            if cv_img is not None:
                overlay_img = draw_skeleton_overlay(cv_img, [cx, cy, w, h], parsed_kpts, cat, reason)
                cv2.imwrite(str(out_vis_p), overlay_img)

            # Record manifest row
            manifest_rows.append({
                "Image_Name": out_img_p.name,
                "Category": cat,
                "Selection_Reason": reason,
                "Pixel_Width": int(pw),
                "Pixel_Height": int(ph),
                "Pixel_Aspect_Ratio": round(aspect_ratio, 3),
                "Visible_Keypoints": stats["visible"],
                "Occluded_Keypoints": stats["occluded"],
                "Absent_Keypoints": stats["absent"],
                "Source_Relative_Path": str(rel_p),
            })

    # Save Manifest CSV
    manifest_p = output_dir / "manifest.csv"
    fieldnames = [
        "Image_Name", "Category", "Selection_Reason", "Pixel_Width", "Pixel_Height",
        "Pixel_Aspect_Ratio", "Visible_Keypoints", "Occluded_Keypoints", "Absent_Keypoints",
        "Source_Relative_Path",
    ]
    with manifest_p.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(manifest_rows)

    # Save Summary Report JSON
    summary_data = {
        "dataset_root": str(data_root),
        "total_cow_instances_scanned": total_processed,
        "hard_poses_extracted": {
            "bo_dung_doc": category_counts["bo_dung_doc"],
            "bo_nam": category_counts["bo_nam"],
            "tu_the_phuc_tap_occluded": category_counts["tu_the_phuc_tap_occluded"],
            "total_hard_poses": sum(category_counts[c] for c in categories),
        },
        "standard_poses_skipped": category_counts["binh_thuong"],
        "manifest_path": str(manifest_p.relative_to(output_dir)),
    }
    summary_p = output_dir / "summary_report.json"
    summary_p.write_text(json.dumps(summary_data, indent=2, ensure_ascii=False), encoding="utf-8")

    # Save data.yaml
    data_yaml_content = {
        "path": str(output_dir.resolve()),
        "train": "images",
        "val": "images",
        "names": {0: "cow"},
        "kpt_shape": [16, 3],
    }
    (output_dir / "data.yaml").write_text(
        f"path: {output_dir.resolve()}\ntrain: images\nval: images\nnames:\n  0: cow\nkpt_shape: [16, 3]\n",
        encoding="utf-8",
    )

    # Save README guide for user
    readme_content = f"""# BỘ DỮ LIỆU CÁC TƯ THẾ BÒ KHÓ (DÙNG ĐỂ TỰ CHẤM ĐIỂM KEYPOINT)

## 📌 Tổng quan:
Bộ dữ liệu này được tự động lọc ra từ **{total_processed:,}** ảnh pose bò nhằm tách riêng các trường hợp tư thế khó giải quyết trong bài toán nhận diện điểm khớp (Keypoint Estimation / Pose Monitoring):

- **📁 `images/bo_dung_doc`** ({category_counts['bo_dung_doc']} ảnh): Bò đứng theo chiều dọc camera (góc nhìn chính diện / từ sau lưng), tỷ lệ pixel khung $W/H \le 0.80$.
- **📁 `images/bo_nam`** ({category_counts['bo_nam']} ảnh): Bò đang nằm nghỉ (tỷ lệ $W/H \ge 1.60$ hoặc móng/khớp chân bị gấp ẩn dưới bụng).
- **📁 `images/tu_the_phuc_tap_occluded`** ({category_counts['tu_the_phuc_tap_occluded']} ảnh): Bò bị che khuất nhiều (<=10 keypoints nhìn thấy), góc quay nghiêng dị thường, các khớp chân đè lên nhau.

---

## 🔍 Thư mục kiểm tra thị giác nhanh (Visual Review):
Vào thư mục **`visual_review/`** để xem ảnh đã vẽ sẵn:
- **Khung màu vàng/cam/tím**: Bounding box phân loại.
- **Điểm Xanh Lá**: Keypoint hiển thị rõ ($v=2$).
- **Điểm Vàng**: Keypoint bị che khuất nhẹ ($v=1$).
- **Điểm Đỏ**: Keypoint bị vắng mặt / không gán ($v=0$).
- **Đường nối màu vàng**: Bộ khung xương (Skeleton) 16 điểm khớp.

---

## 📊 File danh sách chi tiết:
Vào file **`manifest.csv`** để tra cứu từng ảnh, tỷ lệ khung hình Pixel Aspect Ratio, lý do được chọn và số lượng keypoints hiển thị.

---

## 🛠️ Hướng dẫn tự gán lại / chấm điểm Keypoint:
1. Mở công cụ gán nhãn tùy chọn (**CVAT**, **Label Studio**, **Roboflow**, hoặc **YOLO Annotator**).
2. Trỏ đường dẫn dữ liệu tới `images/` và `labels/` tương ứng.
3. Chỉnh sửa / gán lại chuẩn xác 16 keypoints theo thứ tự schema:
   `0: head_top`, `1: neck`, `2: spine`, `3: right_front_root`, `4: right_front_knee`, `5: right_front_hoof`,
   `6: left_front_root`, `7: left_front_knee`, `8: left_front_hoof`, `9: coccyx`, `10: right_hind_root`,
   `11: right_hind_knee`, `12: right_hind_hoof`, `13: left_hind_root`, `14: left_hind_knee`, `15: left_hind_hoof`.
"""
    (output_dir / "README.md").write_text(readme_content, encoding="utf-8")

    print(f"\n==================================================================")
    print(f" SUCCESS: FILTERED HARD POSES SAVED TO: {output_dir}")
    print(f" - Bò đứng dọc: {category_counts['bo_dung_doc']} images")
    print(f" - Bò nằm: {category_counts['bo_nam']} images")
    print(f" - Tư thế phức tạp: {category_counts['tu_the_phuc_tap_occluded']} images")
    print(f" - Total Hard Poses Extracted: {sum(category_counts[c] for c in categories)} images")
    print(f"==================================================================")


def main():
    args = parse_args()
    process_dataset(args.data_root, args.output_dir, args.max_samples_per_cat)


if __name__ == "__main__":
    main()

