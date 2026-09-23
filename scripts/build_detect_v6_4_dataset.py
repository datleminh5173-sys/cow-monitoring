"""Build Master Cow Detection Dataset v6.4 (YOLO26m).

Upgrades v6.3.3 dataset with targeted synthetic augmentations to solve 4 core challenges:
1. Heavy Occlusions (80-90% blocked from top, bottom, left, right, thick rails, dense slats).
2. Extreme Lighting & Contrast (pitch black cows in deep shed shadows, blinding white sun glare, IR night monochrome, backlit silhouettes).
3. 360-Degree Rotation & 3D Perspective (full angle rotations 0-360°, steep overhead ceiling views, foreshortened perspectives).
4. Crowded Touching Cattle (dense herds, overlapping bodies, parallel touching backs at feed bunks).

Uses NTFS hardlinks on drive D: for 0 extra disk space on base v6.3.3 files.
"""

from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import os
import shutil
import random
import time
from pathlib import Path
import cv2
import numpy as np


def link_or_copy(src: Path, dst: Path) -> None:
    if dst.exists():
        return
    try:
        os.link(src, dst)
    except Exception:
        shutil.copy2(src, dst)


# ==============================================================================
# 1. HEAVY OCCLUSION GENERATORS (80-90% OCCLUDED)
# ==============================================================================

def apply_heavy_occlusion(img: np.ndarray, boxes: list[tuple[int, float, float, float, float]]) -> np.ndarray:
    """Applies realistic 80-90% directional occlusion to cow objects in the image.
    Preserves ground-truth bounding boxes so model learns to detect heavily occluded cows.
    """
    h, w = img.shape[:2]
    out = img.copy()

    occ_style = random.choice([
        "bottom_80",       # Concrete feed bunk / wall blocking 80-85% lower body
        "top_80",          # Low hanging roof / equipment blocking 80% upper body
        "left_80",         # Thick concrete pillar / wall blocking left 80%
        "right_80",        # Stall divider / gate blocking right 80%
        "galvanized_rails",# 4-5 thick steel pipes cutting across body
        "dense_slats",     # Vertical iron grating with 80% surface coverage
    ])

    # Colors for barn obstacles
    steel_base = random.randint(110, 160)
    steel_color = (steel_base, steel_base + random.randint(-4, 4), steel_base + random.randint(-4, 4))
    highlight_color = (min(255, steel_base + 60), min(255, steel_base + 60), min(255, steel_base + 60))
    shadow_color = (max(0, steel_base - 50), max(0, steel_base - 50), max(0, steel_base - 50))

    concrete_base = random.randint(90, 140)
    concrete_color = (concrete_base, concrete_base + 3, concrete_base + 6)

    trough_base = random.randint(40, 90)
    trough_color = (trough_base, trough_base + random.randint(-5, 5), trough_base + random.randint(-5, 5))

    for cls_id, bx, by, bw, bh in boxes:
        x1 = int(max(0, (bx - bw / 2) * w))
        y1 = int(max(0, (by - bh / 2) * h))
        x2 = int(min(w, (bx + bw / 2) * w))
        y2 = int(min(h, (by + bh / 2) * h))

        box_w = x2 - x1
        box_h = y2 - y1
        if box_w < 20 or box_h < 20:
            continue

        if occ_style == "bottom_80":
            # Trough or wall covers bottom 75-88% of cow
            occ_ratio = random.uniform(0.75, 0.88)
            trough_top = int(y1 + box_h * (1.0 - occ_ratio))
            cv2.rectangle(out, (max(0, x1 - 10), trough_top), (min(w, x2 + 10), min(h, y2 + 15)), concrete_color, -1)
            # Trough lip highlight
            cv2.line(out, (max(0, x1 - 10), trough_top), (min(w, x2 + 10), trough_top), highlight_color, 4, cv2.LINE_AA)

        elif occ_style == "top_80":
            # Overhang covers top 75-88% of cow
            occ_ratio = random.uniform(0.75, 0.88)
            overhang_bot = int(y1 + box_h * occ_ratio)
            cv2.rectangle(out, (max(0, x1 - 10), max(0, y1 - 10)), (min(w, x2 + 10), overhang_bot), trough_color, -1)
            cv2.line(out, (max(0, x1 - 10), overhang_bot), (min(w, x2 + 10), overhang_bot), shadow_color, 4, cv2.LINE_AA)

        elif occ_style == "left_80":
            # Pillar covers left 75-88% of cow
            occ_ratio = random.uniform(0.75, 0.88)
            pillar_right = int(x1 + box_w * occ_ratio)
            cv2.rectangle(out, (max(0, x1 - 10), max(0, y1 - 10)), (pillar_right, min(h, y2 + 10)), concrete_color, -1)
            cv2.line(out, (pillar_right, max(0, y1 - 10)), (pillar_right, min(h, y2 + 10)), highlight_color, 3, cv2.LINE_AA)

        elif occ_style == "right_80":
            # Pillar covers right 75-88% of cow
            occ_ratio = random.uniform(0.75, 0.88)
            pillar_left = int(x1 + box_w * (1.0 - occ_ratio))
            cv2.rectangle(out, (pillar_left, max(0, y1 - 10)), (min(w, x2 + 10), min(h, y2 + 10)), concrete_color, -1)
            cv2.line(out, (pillar_left, max(0, y1 - 10)), (pillar_left, min(h, y2 + 10)), shadow_color, 3, cv2.LINE_AA)

        elif occ_style == "galvanized_rails":
            num_rails = random.randint(4, 6)
            rail_thick = random.randint(int(box_h * 0.08), int(box_h * 0.16))
            rail_gap = int(box_h / (num_rails + 1))
            for r in range(num_rails):
                ry = int(y1 + (r + 1) * rail_gap)
                tilt = random.randint(-15, 15)
                p1 = (max(0, x1 - 30), max(0, min(h, ry - tilt)))
                p2 = (min(w, x2 + 30), max(0, min(h, ry + tilt)))
                cv2.line(out, p1, p2, steel_color, rail_thick, cv2.LINE_AA)
                cv2.line(out, (p1[0], p1[1] - rail_thick // 3), (p2[0], p2[1] - rail_thick // 3), highlight_color, max(1, rail_thick // 3), cv2.LINE_AA)

        elif occ_style == "dense_slats":
            num_slats = random.randint(6, 10)
            slat_thick = random.randint(int(box_w * 0.08), int(box_w * 0.14))
            slat_gap = int(box_w / (num_slats + 1))
            for s_idx in range(num_slats):
                sx = int(x1 + (s_idx + 1) * slat_gap)
                cv2.rectangle(out, (sx - slat_thick // 2, max(0, y1 - 20)), (sx + slat_thick // 2, min(h, y2 + 20)), steel_color, -1)
                cv2.line(out, (sx - slat_thick // 2, max(0, y1 - 20)), (sx - slat_thick // 2, min(h, y2 + 20)), highlight_color, 2, cv2.LINE_AA)

    return out


# ==============================================================================
# 2. EXTREME LIGHTING & CONTRAST GENERATORS (BLACK / WHITE / IR)
# ==============================================================================

def apply_extreme_lighting(img: np.ndarray, boxes: list[tuple[int, float, float, float, float]]) -> np.ndarray:
    """Simulates pitch-black cows in dark barn shadows, blinding white sun glare,
    night IR monochrome, and high-contrast backlit silhouettes.
    """
    mode = random.choice([
        "pitch_black_shadow",
        "blinding_white_glare",
        "night_ir_monochrome",
        "backlit_silhouette",
    ])
    out = img.copy()
    hsv = cv2.cvtColor(out, cv2.COLOR_BGR2HSV).astype(np.float32)

    if mode == "pitch_black_shadow":
        # Deep barn shadows: cut brightness drastically, add camera ISO noise
        scale_v = random.uniform(0.22, 0.42)
        hsv[:, :, 2] = np.clip(hsv[:, :, 2] * scale_v, 0, 255)
        hsv[:, :, 1] = np.clip(hsv[:, :, 1] * random.uniform(0.5, 0.85), 0, 255)
        out = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
        # Add slight shadow sensor noise
        noise = np.random.normal(0, random.uniform(6, 12), out.shape).astype(np.int16)
        out = np.clip(out.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    elif mode == "blinding_white_glare":
        # Blown-out sun glare or harsh LED floodlight: high brightness, low saturation
        hsv[:, :, 2] = np.clip(hsv[:, :, 2] * random.uniform(1.45, 1.95) + 30, 0, 255)
        hsv[:, :, 1] = np.clip(hsv[:, :, 1] * random.uniform(0.15, 0.40), 0, 255)
        out = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
        # Add bright flare hotspot
        if boxes:
            _, bx, by, bw, bh = random.choice(boxes)
            fcx = int(bx * out.shape[1])
            fcy = int(by * out.shape[0])
            axes = (int(bw * out.shape[1] * 0.8), int(bh * out.shape[0] * 0.8))
            overlay = out.copy()
            cv2.ellipse(overlay, (fcx, fcy), axes, 0, 0, 360, (255, 255, 255), -1)
            cv2.addWeighted(overlay, random.uniform(0.25, 0.45), out, 0.75, 0, out)

    elif mode == "night_ir_monochrome":
        # Grayscale night vision camera simulation
        gray = cv2.cvtColor(out, cv2.COLOR_BGR2GRAY)
        # Apply slight contrast stretch
        clahe = cv2.createCLAHE(clipLimit=random.uniform(2.0, 3.5), tileGridSize=(8, 8))
        cl = clahe.apply(gray)
        # Replicate to 3 channels with slight cool tint
        out = cv2.merge([cl, cl, np.clip(cl.astype(np.int16) + 5, 0, 255).astype(np.uint8)])

    elif mode == "backlit_silhouette":
        # Bright exterior background, very dark cows (silhouette)
        h, w = out.shape[:2]
        # First darken whole image
        hsv[:, :, 2] = np.clip(hsv[:, :, 2] * random.uniform(0.30, 0.50), 0, 255)
        darkened = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
        # Brighten background area outside cow boxes
        bright_bg = cv2.convertScaleAbs(out, alpha=random.uniform(1.3, 1.7), beta=25)
        mask = np.ones((h, w), dtype=np.uint8) * 255
        for _, bx, by, bw, bh in boxes:
            x1 = int(max(0, (bx - bw / 2) * w))
            y1 = int(max(0, (by - bh / 2) * h))
            x2 = int(min(w, (bx + bw / 2) * w))
            y2 = int(min(h, (by + bh / 2) * h))
            mask[y1:y2, x1:x2] = 0
        # Smooth mask edge
        mask_blur = cv2.GaussianBlur(mask, (21, 21), 0)[:, :, None] / 255.0
        out = (bright_bg * mask_blur + darkened * (1.0 - mask_blur)).astype(np.uint8)

    return out


# ==============================================================================
# 3. 360-DEGREE ROTATION & 3D PERSPECTIVE GENERATOR
# ==============================================================================

def apply_360_rotation(img: np.ndarray, boxes: list[tuple[int, float, float, float, float]]) -> tuple[np.ndarray, list[tuple[int, float, float, float, float]]]:
    """Rotates image freely (0-360 deg) and recomputes perfectly fitted bounding boxes."""
    angle_deg = random.choice([45, 90, 135, 180, 225, 270, 315, random.uniform(25, 335)])
    h, w = img.shape[:2]
    cx, cy = w / 2, h / 2
    M = cv2.getRotationMatrix2D((cx, cy), angle_deg, 1.0)

    cos = np.abs(M[0, 0])
    sin = np.abs(M[0, 1])
    new_w = int((h * sin) + (w * cos))
    new_h = int((h * cos) + (w * sin))

    M[0, 2] += (new_w / 2) - cx
    M[1, 2] += (new_h / 2) - cy

    rotated_img = cv2.warpAffine(img, M, (new_w, new_h), borderValue=(114, 114, 114))

    new_boxes = []
    for (cls_id, bx, by, bw, bh) in boxes:
        x1 = (bx - bw / 2) * w
        y1 = (by - bh / 2) * h
        x2 = (bx + bw / 2) * w
        y2 = (by + bh / 2) * h

        corners = np.array([[x1, y1], [x2, y1], [x2, y2], [x1, y2]])
        ones = np.ones(shape=(len(corners), 1))
        corners_hom = np.hstack([corners, ones])
        trans_corners = M.dot(corners_hom.T).T

        min_x = max(0, trans_corners[:, 0].min())
        max_x = min(new_w, trans_corners[:, 0].max())
        min_y = max(0, trans_corners[:, 1].min())
        max_y = min(new_h, trans_corners[:, 1].max())

        box_w = max_x - min_x
        box_h = max_y - min_y
        if box_w >= 12 and box_h >= 12:
            norm_cx = ((min_x + max_x) / 2) / new_w
            norm_cy = ((min_y + max_y) / 2) / new_h
            norm_w = box_w / new_w
            norm_h = box_h / new_h
            new_boxes.append((cls_id, norm_cx, norm_cy, norm_w, norm_h))

    return rotated_img, new_boxes


def apply_3d_perspective(img: np.ndarray, boxes: list[tuple[int, float, float, float, float]]) -> tuple[np.ndarray, list[tuple[int, float, float, float, float]]]:
    """Simulates steep overhead ceiling view (foreshortened spine) or extreme camera pitch/yaw."""
    h, w = img.shape[:2]
    src_pts = np.float32([[0, 0], [w, 0], [w, h], [0, h]])

    warp_mode = random.choice(["steep_overhead", "rear_foreshortened", "frontal_foreshortened", "lateral_tilt"])

    if warp_mode == "steep_overhead":
        # Simulates high ceiling camera looking steep down: top is narrower, height is compressed
        dst_pts = np.float32([
            [w * 0.12, h * 0.10],
            [w * 0.88, h * 0.10],
            [w * 0.96, h * 0.85],
            [w * 0.04, h * 0.85]
        ])
    elif warp_mode == "rear_foreshortened":
        # Rump large, head small in distance
        dst_pts = np.float32([
            [w * 0.20, h * 0.15],
            [w * 0.80, h * 0.15],
            [w * 0.98, h * 0.98],
            [w * 0.02, h * 0.98]
        ])
    elif warp_mode == "frontal_foreshortened":
        # Head large, body small in distance
        dst_pts = np.float32([
            [w * 0.02, h * 0.05],
            [w * 0.98, h * 0.05],
            [w * 0.80, h * 0.90],
            [w * 0.20, h * 0.90]
        ])
    else: # lateral tilt
        dst_pts = np.float32([
            [w * 0.05, h * 0.15],
            [w * 0.92, h * 0.03],
            [w * 0.96, h * 0.88],
            [w * 0.08, h * 0.98]
        ])

    H = cv2.getPerspectiveTransform(src_pts, dst_pts)
    warped_img = cv2.warpPerspective(img, H, (w, h), borderValue=(114, 114, 114), flags=cv2.INTER_LINEAR)

    new_boxes = []
    for (cls_id, bx, by, bw, bh) in boxes:
        x1 = (bx - bw / 2) * w
        y1 = (by - bh / 2) * h
        x2 = (bx + bw / 2) * w
        y2 = (by + bh / 2) * h

        corners = np.array([[[x1, y1]], [[x2, y1]], [[x2, y2]], [[x1, y2]]], dtype=np.float32)
        trans_corners = cv2.perspectiveTransform(corners, H)

        xs = trans_corners[:, 0, 0]
        ys = trans_corners[:, 0, 1]

        min_x = max(0, xs.min())
        max_x = min(w, xs.max())
        min_y = max(0, ys.min())
        max_y = min(h, ys.max())

        box_w = max_x - min_x
        box_h = max_y - min_y
        if box_w >= 15 and box_h >= 15:
            norm_cx = ((min_x + max_x) / 2) / w
            norm_cy = ((min_y + max_y) / 2) / h
            norm_w = box_w / w
            norm_h = box_h / h
            new_boxes.append((cls_id, norm_cx, norm_cy, norm_w, norm_h))

    return warped_img, new_boxes


# ==============================================================================
# 4. CROWDED TOUCHING CATTLE / PARALLEL BACKS GENERATOR
# ==============================================================================

def apply_crowded_touching_cattle(
    img: np.ndarray,
    boxes: list[tuple[int, float, float, float, float]],
    donor_pool: list[tuple[np.ndarray, list[tuple[int, float, float, float, float]]]]
) -> tuple[np.ndarray, list[tuple[int, float, float, float, float]]]:
    """Takes a cow crop from donor images and composites it right next to/overlapping an existing cow,
    simulating dense feeding troughs where cattle backs and flanks touch tightly.
    """
    if not boxes or not donor_pool:
        return img, boxes

    h, w = img.shape[:2]
    out = img.copy()
    new_boxes = list(boxes)

    # Pick a random donor
    donor_img, donor_boxes = random.choice(donor_pool)
    if not donor_boxes:
        return img, boxes

    dh, dw = donor_img.shape[:2]
    d_cls, dbx, dby, dbw, dbh = random.choice(donor_boxes)
    dx1 = int(max(0, (dbx - dbw / 2) * dw))
    dy1 = int(max(0, (dby - dbh / 2) * dh))
    dx2 = int(min(dw, (dbx + dbw / 2) * dw))
    dy2 = int(min(dh, (dby + dbh / 2) * dh))

    if dx2 - dx1 < 25 or dy2 - dy1 < 25:
        return img, boxes

    crop = donor_img[dy1:dy2, dx1:dx2]

    # Target cow to place adjacent to (touching back-to-back or flank-to-flank)
    _, tbx, tby, tbw, tbh = random.choice(boxes)
    tx1 = int((tbx - tbw / 2) * w)
    ty1 = int((tby - tbh / 2) * h)
    tx2 = int((tbx + tbw / 2) * w)
    ty2 = int((tby + tbh / 2) * h)
    t_w = tx2 - tx1
    t_h = ty2 - ty1

    # Resize donor crop to match target scale
    scale_jitter = random.uniform(0.85, 1.15)
    new_crop_w = max(20, int(t_w * scale_jitter))
    new_crop_h = max(20, int(t_h * scale_jitter))
    crop_resized = cv2.resize(crop, (new_crop_w, new_crop_h), interpolation=cv2.INTER_LINEAR)

    # Placement: overlapping side-by-side (touching flank) or staggered (touching back)
    placement_side = random.choice(["left_overlap", "right_overlap", "staggered_back"])
    if placement_side == "left_overlap":
        # Overlap 30-50% with left edge of target
        overlap = random.uniform(0.30, 0.50)
        px1 = int(tx1 - new_crop_w * (1.0 - overlap))
        py1 = int(ty1 + random.randint(-15, 15))
    elif placement_side == "right_overlap":
        # Overlap 30-50% with right edge of target
        overlap = random.uniform(0.30, 0.50)
        px1 = int(tx2 - new_crop_w * overlap)
        py1 = int(ty1 + random.randint(-15, 15))
    else: # staggered_back
        overlap = random.uniform(0.25, 0.45)
        px1 = int(tx1 + random.randint(-20, 20))
        py1 = int(ty1 - new_crop_h * (1.0 - overlap))

    px2 = px1 + new_crop_w
    py2 = py1 + new_crop_h

    # Clip to canvas boundary
    cx1 = max(0, px1)
    cy1 = max(0, py1)
    cx2 = min(w, px2)
    cy2 = min(h, py2)

    crop_x1 = cx1 - px1
    crop_y1 = cy1 - py1
    crop_x2 = crop_x1 + (cx2 - cx1)
    crop_y2 = crop_y1 + (cy2 - cy1)

    if (cx2 - cx1) > 20 and (cy2 - cy1) > 20:
        # Alpha feathering along border for seamless blending
        sub_crop = crop_resized[crop_y1:crop_y2, crop_x1:crop_x2]
        feather_mask = np.ones((cy2 - cy1, cx2 - cx1), dtype=np.float32)
        border_size = max(3, min(cx2 - cx1, cy2 - cy1) // 10)
        for i in range(border_size):
            alpha = i / float(border_size)
            feather_mask[i, :] = np.minimum(feather_mask[i, :], alpha)
            feather_mask[-(i + 1), :] = np.minimum(feather_mask[-(i + 1), :], alpha)
            feather_mask[:, i] = np.minimum(feather_mask[:, i], alpha)
            feather_mask[:, -(i + 1)] = np.minimum(feather_mask[:, -(i + 1)], alpha)

        feather_mask = feather_mask[:, :, None]
        bg_region = out[cy1:cy2, cx1:cx2].astype(np.float32)
        blended = (sub_crop.astype(np.float32) * feather_mask + bg_region * (1.0 - feather_mask)).astype(np.uint8)
        out[cy1:cy2, cx1:cx2] = blended

        # Add new box
        p_cx = ((cx1 + cx2) / 2) / w
        p_cy = ((cy1 + cy2) / 2) / h
        p_bw = (cx2 - cx1) / w
        p_bh = (cy2 - cy1) / h
        new_boxes.append((0, p_cx, p_cy, p_bw, p_bh))

    return out, new_boxes


# ==============================================================================
# 5. MAIN DATASET BUILDER
# ==============================================================================

def parse_yolo_label(lbl_path: Path) -> list[tuple[int, float, float, float, float]]:
    boxes = []
    if not lbl_path.exists():
        return boxes
    for line in lbl_path.read_text(encoding="utf-8").strip().splitlines():
        parts = line.strip().split()
        if len(parts) >= 5:
            cls_id = int(parts[0])
            bx, by, bw, bh = float(parts[1]), float(parts[2]), float(parts[3]), float(parts[4])
            boxes.append((cls_id, bx, by, bw, bh))
    return boxes


def write_yolo_label(lbl_path: Path, boxes: list[tuple[int, float, float, float, float]]) -> None:
    lines = [f"{cls_id} {bx:.6f} {by:.6f} {bw:.6f} {bh:.6f}" for (cls_id, bx, by, bw, bh) in boxes]
    lbl_path.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")


def build_v6_4_dataset() -> None:
    root = Path(__file__).resolve().parent.parent
    src_dir = root / "data" / "active" / "detect_v6_3_3_yolo26m"
    out_dir = root / "data" / "active" / "detect_v6_4_yolo26m"

    out_dir.mkdir(parents=True, exist_ok=True)
    for split in ["train", "val", "test"]:
        (out_dir / "images" / split).mkdir(parents=True, exist_ok=True)
        (out_dir / "labels" / split).mkdir(parents=True, exist_ok=True)

    print("=" * 76)
    print(" 🐮 XÂY DỰNG TẬP DỮ LIỆU COW DETECTION v6.4 (CHỐNG KHUẤT 90%, ÁNH SÁNG & ĐA DÁNG)")
    print("=" * 76)

    t0 = time.time()
    counts = {"train": 0, "val": 0, "test": 0}

    # Step 1: Link all base files from v6.3.3 via NTFS hardlinks (0 MB extra)
    print("\n📦 [1/3] Đồng bộ nền tảng v6.3.3 sang v6.4 qua NTFS hardlink (0 MB tốn thêm)...")
    for split in ["train", "val", "test"]:
        s_img_dir = src_dir / "images" / split
        s_lbl_dir = src_dir / "labels" / split
        d_img_dir = out_dir / "images" / split
        d_lbl_dir = out_dir / "labels" / split

        if not s_img_dir.exists():
            continue

        imgs = list(s_img_dir.glob("*.*"))
        print(f"   -> Đang liên kết {split:5s}: {len(imgs):,} ảnh...")
        for img_p in imgs:
            lbl_p = s_lbl_dir / f"{img_p.stem}.txt"
            link_or_copy(img_p, d_img_dir / img_p.name)
            if lbl_p.exists():
                link_or_copy(lbl_p, d_lbl_dir / lbl_p.name)
            counts[split] += 1

    # Step 2: Build donor pool for synthetic touching cattle
    print("\n📦 [2/3] Tuyển chọn donor crops để tổng hợp bò đứng chen chúc/sát nhau...")
    train_imgs = list((out_dir / "images" / "train").glob("*.jpg"))
    random.seed(42)
    sample_pool_paths = random.sample(train_imgs, min(200, len(train_imgs)))
    donor_pool = []
    for sp in sample_pool_paths:
        lbl_p = out_dir / "labels" / "train" / f"{sp.stem}.txt"
        b = parse_yolo_label(lbl_p)
        if b:
            im = cv2.imread(str(sp))
            if im is not None:
                donor_pool.append((im, b))

    # Step 3: Generate Targeted Augmentation Batches for Train Split
    print("\n📦 [3/3] Sinh tập tăng cường chuyên sâu cho 4 bài toán hóc búa...")
    # Select candidate images with cows for augmentations
    candidate_paths = [p for p in train_imgs if (out_dir / "labels" / "train" / f"{p.stem}.txt").exists()]
    random.shuffle(candidate_paths)

    aug_counts = {
        "occlusion": 0,
        "lighting": 0,
        "rotation_3d": 0,
        "crowded": 0,
    }

    # 3.1 Heavy Occlusion Batch (1,600 images)
    print("   -> 1. Tạo 1,600 ảnh BÒ KHUẤT 80-90% (trên, dưới, trái, phải, rào sắt, nan chắn)...")
    occ_candidates = candidate_paths[:1600]
    for idx, cp in enumerate(occ_candidates):
        lbl_p = out_dir / "labels" / "train" / f"{cp.stem}.txt"
        boxes = parse_yolo_label(lbl_p)
        if not boxes:
            continue
        im = cv2.imread(str(cp))
        if im is None:
            continue

        occ_img = apply_heavy_occlusion(im, boxes)
        new_name = f"aug_occ80_{idx:05d}_{cp.name}"
        cv2.imwrite(str(out_dir / "images" / "train" / new_name), occ_img, [cv2.IMWRITE_JPEG_QUALITY, 92])
        write_yolo_label(out_dir / "labels" / "train" / f"aug_occ80_{idx:05d}_{cp.stem}.txt", boxes)
        aug_counts["occlusion"] += 1
        counts["train"] += 1

    # 3.2 Extreme Lighting Batch (1,400 images)
    print("   -> 2. Tạo 1,400 ảnh ÁNH SÁNG CỰC HẠN (bò đen góc tối, bò trắng cháy sáng, camera hồng ngoại, ngược sáng)...")
    light_candidates = candidate_paths[1600:3000]
    for idx, cp in enumerate(light_candidates):
        lbl_p = out_dir / "labels" / "train" / f"{cp.stem}.txt"
        boxes = parse_yolo_label(lbl_p)
        if not boxes:
            continue
        im = cv2.imread(str(cp))
        if im is None:
            continue

        light_img = apply_extreme_lighting(im, boxes)
        new_name = f"aug_light_{idx:05d}_{cp.name}"
        cv2.imwrite(str(out_dir / "images" / "train" / new_name), light_img, [cv2.IMWRITE_JPEG_QUALITY, 92])
        write_yolo_label(out_dir / "labels" / "train" / f"aug_light_{idx:05d}_{cp.stem}.txt", boxes)
        aug_counts["lighting"] += 1
        counts["train"] += 1

    # 3.3 360-Degree Rotation & 3D Perspective Batch (1,200 images)
    print("   -> 3. Tạo 1,200 ảnh XOAY 360 ĐỘ & BIẾN DẠNG 3D (mọi góc xoay, góc trần dốc đứng, mông/đầu xa gần)...")
    rot_candidates = candidate_paths[3000:4200]
    for idx, cp in enumerate(rot_candidates):
        lbl_p = out_dir / "labels" / "train" / f"{cp.stem}.txt"
        boxes = parse_yolo_label(lbl_p)
        if not boxes:
            continue
        im = cv2.imread(str(cp))
        if im is None:
            continue

        if random.random() < 0.5:
            rot_img, rot_boxes = apply_360_rotation(im, boxes)
        else:
            rot_img, rot_boxes = apply_3d_perspective(im, boxes)

        if rot_boxes:
            new_name = f"aug_rot3d_{idx:05d}_{cp.name}"
            cv2.imwrite(str(out_dir / "images" / "train" / new_name), rot_img, [cv2.IMWRITE_JPEG_QUALITY, 92])
            write_yolo_label(out_dir / "labels" / "train" / f"aug_rot3d_{idx:05d}_{cp.stem}.txt", rot_boxes)
            aug_counts["rotation_3d"] += 1
            counts["train"] += 1

    # 3.4 Crowded Touching Backs Batch (1,200 images)
    print("   -> 4. Tạo 1,200 ảnh BÒ ĐỨNG SÁT NHAU / DÃY LƯNG GẦN NHAU (chen chúc máng ăn, chạm sườn, dính lưng)...")
    crowd_candidates = candidate_paths[4200:5400]
    for idx, cp in enumerate(crowd_candidates):
        lbl_p = out_dir / "labels" / "train" / f"{cp.stem}.txt"
        boxes = parse_yolo_label(lbl_p)
        if not boxes:
            continue
        im = cv2.imread(str(cp))
        if im is None:
            continue

        crowd_img, crowd_boxes = apply_crowded_touching_cattle(im, boxes, donor_pool)
        new_name = f"aug_crowd_{idx:05d}_{cp.name}"
        cv2.imwrite(str(out_dir / "images" / "train" / new_name), crowd_img, [cv2.IMWRITE_JPEG_QUALITY, 92])
        write_yolo_label(out_dir / "labels" / "train" / f"aug_crowd_{idx:05d}_{cp.stem}.txt", crowd_boxes)
        aug_counts["crowded"] += 1
        counts["train"] += 1

    # Create data.yaml
    yaml_content = f"""# Master Cow Detection Dataset v6.4 (Anti-Occlusion 90% + Extreme Lighting + 360 Multi-Pose + Dense Herds)
path: {out_dir.as_posix()}
train: images/train
val: images/val
test: images/test

# Classes
names:
  0: cow
"""
    yaml_path = out_dir / "data.yaml"
    yaml_path.write_text(yaml_content, encoding="utf-8")

    elapsed = time.time() - t0
    total_new = sum(aug_counts.values())

    print("\n" + "=" * 76)
    print(" 🎉 XÂY DỰNG TẬP DỮ LIỆU v6.4 HOÀN TẤT XUẤT SẮC!")
    print("=" * 76)
    print(f"-> Thời gian thực hiện          : {elapsed:.1f} giây ({elapsed / 60:.1f} phút)")
    print(f"-> Thư mục dataset              : {out_dir}")
    print(f"-> File cấu hình                : {yaml_path}")
    print(f"-> Ảnh tăng cường sinh mới      : {total_new:,} ảnh")
    print(f"   * Khuất nặng 80-90%          : {aug_counts['occlusion']:,} ảnh")
    print(f"   * Ánh sáng cực hạn (đen/trắng): {aug_counts['lighting']:,} ảnh")
    print(f"   * Xoay 360° & Phối cảnh 3D   : {aug_counts['rotation_3d']:,} ảnh")
    print(f"   * Bò đứng sát nhau / Dãy lưng: {aug_counts['crowded']:,} ảnh")
    print(f"-> Tổng ảnh Train v6.4          : {counts['train']:,} ảnh")
    print(f"-> Tổng ảnh Val v6.4            : {counts['val']:,} ảnh (100% chuẩn benchmark độc lập)")
    print(f"-> Tổng ảnh Test v6.4           : {counts['test']:,} ảnh")
    print(f"-> Tổng toàn bộ dataset v6.4    : {sum(counts.values()):,} ảnh")
    print("=" * 76 + "\n")


if __name__ == "__main__":
    build_v6_4_dataset()
