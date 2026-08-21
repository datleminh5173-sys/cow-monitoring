"""
Build Stage 3 Pose v8.6 Master Dataset with Full Farm Augmentations:
1. Multi-Angle 2D Affine Rotation (-35 to +35 deg) for Cow Instances & 16 Keypoints.
2. Dynamic Quality Degradation (300px to 1280px resolution jump, JPEG artifacts, Motion Blur, ISO noise).
3. Realistic Barn Occlusions (Horizontal galvanized rails, vertical posts, wire mesh) with auto keypoint visibility (v=1).
4. Harsh Sunlight & Diagonal Roof Shadows.
5. Segmentation-Guided Copy-Paste across barn scenes.
"""

from __future__ import annotations

import json
import os
import random
import shutil
import sys
from pathlib import Path
from typing import List, Tuple, Dict

import cv2
import numpy as np
import yaml

try:
    from tqdm import tqdm
except ImportError:
    def tqdm(iterable, *args, **kwargs):
        desc = kwargs.get("desc", "")
        items = list(iterable)
        total = len(items)
        for i, item in enumerate(items):
            if i % max(1, total // 10) == 0:
                print(f"[*] {desc}: {i}/{total} ({i*100//max(1, total)}%)")
            yield item

from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)

WORKSPACE = Path(__file__).resolve().parents[1]
MASTER_SRC_DIR = WORKSPACE / "data/active/stage3_v8_6_master_dataset"
BASE_SRC_DIR = WORKSPACE / "data/active/stage3_v8_6_pose"

SRC_DATA_DIR = MASTER_SRC_DIR if MASTER_SRC_DIR.exists() and (MASTER_SRC_DIR / "images/train").exists() else BASE_SRC_DIR
OUT_DATA_DIR = WORKSPACE / "data/active/stage3_v8_6_seg_copypaste_pose"
PREVIEW_DIR = WORKSPACE / "runs/seg_copypaste_previews"


def parse_yolo_pose_label(label_path: Path) -> list[dict]:
    """Reads YOLO pose label file into structured dictionary objects."""
    if not label_path.exists() or label_path.stat().st_size == 0:
        return []
    
    objects = []
    try:
        lines = [l.strip() for l in label_path.read_text(encoding="utf-8", errors="ignore").splitlines() if l.strip()]
        for line in lines:
            parts = line.split()
            if len(parts) < 5:
                continue
            cls_id = int(parts[0])
            cx, cy, w, h = [float(x) for x in parts[1:5]]
            
            raw_kpts = parts[5:]
            if len(raw_kpts) < 32:
                continue
            
            step = 3 if len(raw_kpts) >= 48 else 2
            kpts = []
            for i in range(16):
                idx = i * step
                if idx + 1 < len(raw_kpts):
                    kx = float(raw_kpts[idx])
                    ky = float(raw_kpts[idx + 1])
                    kv = float(raw_kpts[idx + 2]) if step == 3 else (2.0 if (kx > 0 or ky > 0) else 0.0)
                    kpts.append([kx, ky, kv])
                else:
                    kpts.append([0.0, 0.0, 0.0])
            
            if any(kv > 0 for _, _, kv in kpts):
                objects.append({
                    "cls": cls_id,
                    "box": [cx, cy, w, h],
                    "kpts": kpts
                })
    except Exception:
        return []
    
    return objects


def format_yolo_pose_line(obj: dict) -> str:
    """Formats an object dict back into YOLO pose label line."""
    cx, cy, w, h = obj["box"]
    line_parts = [f"{obj['cls']} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}"]
    for (kx, ky, kv) in obj["kpts"]:
        line_parts.append(f"{kx:.6f} {ky:.6f} {int(round(kv))}")
    return " ".join(line_parts)


class CowInstanceBank:
    """Extracts and holds high-fidelity Cow RGBA patches with localized 16-keypoints."""

    def __init__(self, seg_model_path: str = "yolo26x-seg.pt", device: str = "0"):
        print(f"🔮 [CowInstanceBank] Loading YOLO26x-Seg model from: {seg_model_path}...")
        self.model = YOLO(seg_model_path)
        self.device = device
        self.instances: list[dict] = []

    def extract_from_dataset(self, img_dir: Path, lbl_dir: Path, max_samples: int = 500):
        """Scans dataset images, runs YOLO26x-Seg, and crops clean cow instances."""
        img_files = sorted(list(img_dir.glob("*.jpg")) + list(img_dir.glob("*.png")))
        if not img_files:
            print(f"⚠️ [CowInstanceBank] No images found in {img_dir}")
            return

        sampled_files = random.sample(img_files, min(len(img_files), max_samples))
        print(f"⛏️ [CowInstanceBank] Extracting clean cow instances from {len(sampled_files)} images...")

        for img_p in tqdm(sampled_files, desc="Mining Seg Instances"):
            lbl_p = lbl_dir / f"{img_p.stem}.txt"
            if not lbl_p.exists():
                continue

            objects = parse_yolo_pose_label(lbl_p)
            if not objects:
                continue

            img = cv2.imread(str(img_p))
            if img is None:
                continue
            h_img, w_img = img.shape[:2]

            try:
                seg_res = self.model(img, imgsz=640, conf=0.25, classes=[19], device=self.device, verbose=False)[0]
            except Exception:
                continue

            if seg_res.masks is None or len(seg_res.masks) == 0:
                continue

            s_boxes = seg_res.boxes.xyxy.cpu().numpy()
            s_polys = seg_res.masks.xy

            for obj in objects:
                cx, cy, bw, bh = obj["box"]
                x1 = int((cx - bw / 2) * w_img)
                y1 = int((cy - bh / 2) * h_img)
                x2 = int((cx + bw / 2) * w_img)
                y2 = int((cy + bh / 2) * h_img)
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(w_img, x2), min(h_img, y2)

                if (x2 - x1) < 40 or (y2 - y1) < 40:
                    continue

                best_iou = 0.0
                best_poly = None
                for s_i, s_box in enumerate(s_boxes):
                    inter_x1 = max(x1, s_box[0])
                    inter_y1 = max(y1, s_box[1])
                    inter_x2 = min(x2, s_box[2])
                    inter_y2 = min(y2, s_box[3])
                    inter = max(0.0, inter_x2 - inter_x1) * max(0.0, inter_y2 - inter_y1)
                    u = (x2 - x1) * (y2 - y1) + (s_box[2] - s_box[0]) * (s_box[3] - s_box[1]) - inter
                    iou_val = inter / u if u > 0 else 0
                    if iou_val > best_iou and iou_val >= 0.35:
                        best_iou = iou_val
                        best_poly = s_polys[s_i]

                if best_poly is None or len(best_poly) < 3:
                    continue

                mask_full = np.zeros((h_img, w_img), dtype=np.uint8)
                cv2.fillPoly(mask_full, [np.int32(best_poly)], 255)

                cow_crop = img[y1:y2, x1:x2].copy()
                mask_crop = mask_full[y1:y2, x1:x2].copy()
                mask_crop_blur = cv2.GaussianBlur(mask_crop, (5, 5), 1.2)

                crop_w = x2 - x1
                crop_h = y2 - y1
                local_kpts = []
                for (kx, ky, kv) in obj["kpts"]:
                    if kv > 0:
                        abs_kx = kx * w_img
                        abs_ky = ky * h_img
                        rel_kx = (abs_kx - x1) / crop_w
                        rel_ky = (abs_ky - y1) / crop_h
                        local_kpts.append([rel_kx, rel_ky, kv])
                    else:
                        local_kpts.append([0.0, 0.0, 0.0])

                self.instances.append({
                    "crop_bgr": cow_crop,
                    "crop_mask": mask_crop_blur,
                    "local_kpts": local_kpts,
                    "orig_aspect": crop_w / crop_h,
                    "cls": obj["cls"]
                })

        print(f"✅ [CowInstanceBank] Extracted {len(self.instances)} high-quality segmented cow instances!")


def rotate_instance(
    crop: np.ndarray,
    mask: np.ndarray,
    local_kpts: list[list[float]],
    angle_deg: float
) -> tuple[np.ndarray, np.ndarray, list[list[float]]]:
    """Rotates a cropped cow instance and its localized keypoints accurately using 2D Affine transform."""
    h, w = crop.shape[:2]
    cx, cy = w / 2.0, h / 2.0
    M = cv2.getRotationMatrix2D((cx, cy), angle_deg, 1.0)
    
    cos = np.abs(M[0, 0])
    sin = np.abs(M[0, 1])
    nW = int((h * sin) + (w * cos))
    nH = int((h * cos) + (w * sin))
    M[0, 2] += (nW / 2) - cx
    M[1, 2] += (nH / 2) - cy

    rot_crop = cv2.warpAffine(crop, M, (nW, nH), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0))
    rot_mask = cv2.warpAffine(mask, M, (nW, nH), flags=cv2.INTER_LINEAR, borderValue=0)

    rot_kpts = []
    for (lkx, lky, lkv) in local_kpts:
        if lkv > 0:
            px = lkx * w
            py = lky * h
            r_pt = M @ np.array([px, py, 1.0])
            rx = float(np.clip(r_pt[0] / max(1, nW), 0.0, 1.0))
            ry = float(np.clip(r_pt[1] / max(1, nH), 0.0, 1.0))
            rot_kpts.append([rx, ry, float(lkv)])
        else:
            rot_kpts.append([0.0, 0.0, 0.0])

    return rot_crop, rot_mask, rot_kpts


def apply_quality_degradation(img: np.ndarray) -> np.ndarray:
    """Simulates varied camera quality: jumps resolution from 300px to 1280px, JPEG artifacts, and blur."""
    h_orig, w_orig = img.shape[:2]
    out = img.copy()

    # 1. Random Resolution Downscale & Upscale (Simulating 300px - 1280px CCTV stream)
    if random.random() < 0.70:
        target_res = random.choice([300, 360, 420, 480, 576, 640, 720, 800, 960, 1080, 1280])
        scale = target_res / max(w_orig, h_orig)
        if scale < 0.95 or scale > 1.05:
            down_w = max(100, int(w_orig * scale))
            down_h = max(100, int(h_orig * scale))
            inter_down = random.choice([cv2.INTER_NEAREST, cv2.INTER_AREA, cv2.INTER_LINEAR])
            inter_up = random.choice([cv2.INTER_LINEAR, cv2.INTER_CUBIC, cv2.INTER_NEAREST])
            
            low_res = cv2.resize(out, (down_w, down_h), interpolation=inter_down)
            out = cv2.resize(low_res, (w_orig, h_orig), interpolation=inter_up)

    # 2. Random JPEG Compression Noise (Stream compression artifacts)
    if random.random() < 0.60:
        jpeg_quality = random.randint(20, 88)
        _, enc = cv2.imencode(".jpg", out, [int(cv2.IMWRITE_JPEG_QUALITY), jpeg_quality])
        out = cv2.imdecode(enc, cv2.IMREAD_COLOR)

    # 3. Motion Blur or Lens Vibration
    if random.random() < 0.40:
        ksize = random.choice([7, 11, 15, 21])
        angle = random.uniform(0, 180)
        kernel = np.zeros((ksize, ksize), dtype=np.float32)
        center = ksize // 2
        rad = np.deg2rad(angle)
        dx = np.cos(rad) * center
        dy = np.sin(rad) * center
        cv2.line(kernel, (int(center - dx), int(center - dy)), (int(center + dx), int(center + dy)), 1.0, 1)
        ksum = np.sum(kernel)
        if ksum > 0:
            kernel /= ksum
        out = cv2.filter2D(out, -1, kernel)

    # 4. Low-Light Sensor Noise / ISO Grain
    if random.random() < 0.30:
        noise_sigma = random.uniform(5, 18)
        gauss = np.random.normal(0, noise_sigma, out.shape).astype(np.float32)
        out = np.clip(out.astype(np.float32) + gauss, 0, 255).astype(np.uint8)

    return out


def apply_barn_occlusions(img: np.ndarray, objects: list[dict]) -> tuple[np.ndarray, list[dict]]:
    """Draws galvanized metal rails and vertical barn posts, marking occluded keypoints as v=1."""
    h, w = img.shape[:2]
    out = img.copy()
    out_objects = [dict(cls=o["cls"], box=list(o["box"]), kpts=[list(k) for k in o["kpts"]]) for o in objects]

    occ_type = random.choice(["rails", "posts", "both"])

    # 1. Horizontal / Angled Rails
    if occ_type in ["rails", "both"]:
        num_rails = random.randint(1, 3)
        base_y = random.randint(int(h * 0.35), int(h * 0.75))
        rail_gap = random.randint(40, 80)
        rail_thickness = random.randint(14, 28)

        for i in range(num_rails):
            y = int(base_y + i * rail_gap)
            if y >= h - 10:
                break
            color_base = random.randint(100, 150)
            pipe_color = (color_base, color_base + random.randint(-5, 5), color_base + random.randint(-5, 5))
            tilt = random.randint(-12, 12)
            pt1 = (0, max(0, y - tilt))
            pt2 = (w, min(h, y + tilt))

            cv2.line(out, pt1, pt2, pipe_color, rail_thickness, cv2.LINE_AA)
            cv2.line(out, (pt1[0], pt1[1] - rail_thickness // 4), (pt2[0], pt2[1] - rail_thickness // 4), (min(255, color_base + 50), min(255, color_base + 50), min(255, color_base + 50)), max(1, rail_thickness // 4), cv2.LINE_AA)

            # Check occlusion on keypoints
            for obj in out_objects:
                for k_i, (kx, ky, kv) in enumerate(obj["kpts"]):
                    if kv > 0:
                        abs_y = ky * h
                        if abs(abs_y - y) <= rail_thickness:
                            obj["kpts"][k_i][2] = 1.0  # Occluded

    # 2. Vertical Posts
    if occ_type in ["posts", "both"]:
        num_posts = random.randint(1, 2)
        for _ in range(num_posts):
            x = random.randint(int(w * 0.10), int(w * 0.90))
            post_w = random.randint(25, 60)
            color_base = random.randint(70, 130)
            post_color = (color_base, color_base + random.randint(-5, 5), color_base + random.randint(-5, 5))

            cv2.rectangle(out, (x, 0), (x + post_w, h), post_color, -1)
            cv2.line(out, (x, 0), (x, h), (max(0, color_base - 35), max(0, color_base - 35), max(0, color_base - 35)), 2, cv2.LINE_AA)
            cv2.line(out, (x + post_w, 0), (x + post_w, h), (min(255, color_base + 35), min(255, color_base + 35), min(255, color_base + 35)), 2, cv2.LINE_AA)

            # Check occlusion on keypoints
            for obj in out_objects:
                for k_i, (kx, ky, kv) in enumerate(obj["kpts"]):
                    if kv > 0:
                        abs_x = kx * w
                        if x <= abs_x <= x + post_w:
                            obj["kpts"][k_i][2] = 1.0  # Occluded

    return out, out_objects


def apply_harsh_roof_shadows(img: np.ndarray) -> np.ndarray:
    """Applies realistic diagonal shadow bands cast by tin roof rafters."""
    h, w = img.shape[:2]
    overlay = np.ones((h, w), dtype=np.float32)
    
    num_stripes = random.randint(2, 4)
    start_x = random.randint(-w // 2, w // 2)
    stripe_w = random.randint(int(w * 0.15), int(w * 0.35))
    gap = random.randint(int(w * 0.20), int(w * 0.40))
    
    pts_list = []
    for i in range(num_stripes):
        x1 = start_x + i * (stripe_w + gap)
        pts = np.array([
            [x1, 0],
            [x1 + stripe_w, 0],
            [x1 + stripe_w - int(h * 0.45), h],
            [x1 - int(h * 0.45), h]
        ], dtype=np.int32)
        pts_list.append(pts)
        
    shadow_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.fillPoly(shadow_mask, pts_list, 255)
    shadow_mask = cv2.GaussianBlur(shadow_mask, (21, 21), 7)
    
    shadow_intensity = random.uniform(0.35, 0.60) # darkens to 35-60%
    alpha = (shadow_mask.astype(np.float32) / 255.0) * (1.0 - shadow_intensity)
    
    out = img.astype(np.float32) * (1.0 - alpha[:, :, np.newaxis])
    return np.clip(out, 0, 255).astype(np.uint8)


def apply_seg_copy_paste(
    base_img: np.ndarray,
    base_objects: list[dict],
    bank: CowInstanceBank,
    num_pastes: int = 1
) -> tuple[np.ndarray, list[dict]]:
    """Pastes segmented cows with random 2D rotation (-35 to +35 deg), scaling, and occlusion reasoning."""
    if not bank.instances:
        return base_img, base_objects

    h_img, w_img = base_img.shape[:2]
    out_img = base_img.copy()
    out_objects = [dict(cls=o["cls"], box=list(o["box"]), kpts=[list(k) for k in o["kpts"]]) for o in base_objects]

    for _ in range(num_pastes):
        inst = random.choice(bank.instances)
        cow_bgr = inst["crop_bgr"]
        cow_mask = inst["crop_mask"]
        local_kpts = inst["local_kpts"]

        # 1. Random multi-angle rotation (-35 to +35 degrees)
        if random.random() < 0.75:
            rot_angle = random.uniform(-35.0, 35.0)
            cow_bgr, cow_mask, local_kpts = rotate_instance(cow_bgr, cow_mask, local_kpts, rot_angle)

        ch, cw = cow_bgr.shape[:2]
        curr_aspect = cw / max(1, ch)

        # 2. Target paste scale
        target_w = random.randint(int(w_img * 0.20), max(int(w_img * 0.22), int(w_img * 0.50)))
        target_w = max(40, min(w_img - 10, target_w))
        target_h = int(target_w / max(0.2, curr_aspect))
        target_h = max(40, min(h_img - 10, target_h))

        scaled_bgr = cv2.resize(cow_bgr, (target_w, target_h), interpolation=cv2.INTER_LINEAR)
        scaled_mask = cv2.resize(cow_mask, (target_w, target_h), interpolation=cv2.INTER_LINEAR)

        # 3. Random horizontal flip
        if random.random() > 0.5:
            scaled_bgr = cv2.flip(scaled_bgr, 1)
            scaled_mask = cv2.flip(scaled_mask, 1)
            flip_map = {3: 6, 4: 7, 5: 8, 6: 3, 7: 4, 8: 5, 10: 13, 11: 14, 12: 15, 13: 10, 14: 11, 15: 12}
            flipped_kpts = [list(k) for k in local_kpts]
            for idx, (lkx, lky, lkv) in enumerate(local_kpts):
                target_idx = flip_map.get(idx, idx)
                flipped_kpts[target_idx] = [1.0 - lkx if lkv > 0 else 0.0, lky, lkv]
            local_kpts = flipped_kpts

        # 4. Color & lighting jitter
        brightness_factor = random.uniform(0.80, 1.20)
        scaled_bgr = np.clip(scaled_bgr.astype(np.float32) * brightness_factor, 0, 255).astype(np.uint8)

        # 5. Position on barn floor
        max_y = max(0, h_img - target_h)
        min_y = min(max_y, int(h_img * 0.15))
        paste_y1 = random.randint(min_y, max_y) if max_y > min_y else min_y
        max_x = max(0, w_img - target_w)
        paste_x1 = random.randint(0, max_x) if max_x > 0 else 0

        paste_x2 = min(w_img, paste_x1 + target_w)
        paste_y2 = min(h_img, paste_y1 + target_h)
        act_w = paste_x2 - paste_x1
        act_h = paste_y2 - paste_y1

        if act_w <= 10 or act_h <= 10:
            continue

        scaled_bgr = scaled_bgr[:act_h, :act_w]
        scaled_mask = scaled_mask[:act_h, :act_w]

        # 6. Alpha Blend onto out_img
        alpha = (scaled_mask.astype(np.float32) / 255.0)[:, :, np.newaxis]
        roi = out_img[paste_y1:paste_y2, paste_x1:paste_x2].astype(np.float32)
        blended = scaled_bgr.astype(np.float32) * alpha + roi * (1.0 - alpha)
        out_img[paste_y1:paste_y2, paste_x1:paste_x2] = np.clip(blended, 0, 255).astype(np.uint8)

        # 7. Update existing background cows if occluded
        for bg_obj in out_objects:
            for k_i, (bkx, bky, bkv) in enumerate(bg_obj["kpts"]):
                if bkv > 0:
                    abs_bkx = int(bkx * w_img)
                    abs_bky = int(bky * h_img)
                    if paste_x1 <= abs_bkx < paste_x2 and paste_y1 <= abs_bky < paste_y2:
                        mask_px = scaled_mask[abs_bky - paste_y1, abs_bkx - paste_x1]
                        if mask_px > 120:
                            bg_obj["kpts"][k_i][2] = 1.0  # Occluded

        # 8. Compute pasted cow keypoints and bounding box
        new_kpts = []
        valid_px = []
        for (rel_kx, rel_ky, rel_kv) in local_kpts:
            if rel_kv > 0:
                abs_kx = (paste_x1 + rel_kx * target_w) / w_img
                abs_ky = (paste_y1 + rel_ky * target_h) / h_img
                new_kpts.append([abs_kx, abs_ky, 2.0])
                valid_px.append((abs_kx, abs_ky))
            else:
                new_kpts.append([0.0, 0.0, 0.0])

        if valid_px:
            xs = [p[0] for p in valid_px]
            ys = [p[1] for p in valid_px]
            min_x, max_x_box = max(0.0, min(xs) - 0.02), min(1.0, max(xs) + 0.02)
            min_y, max_y_box = max(0.0, min(ys) - 0.02), min(1.0, max(ys) + 0.02)
            new_cx = (min_x + max_x_box) / 2.0
            new_cy = (min_y + max_y_box) / 2.0
            new_bw = max_x_box - min_x
            new_bh = max_y_box - min_y
        else:
            new_cx = (paste_x1 + target_w / 2) / w_img
            new_cy = (paste_y1 + target_h / 2) / h_img
            new_bw = target_w / w_img
            new_bh = target_h / h_img

        out_objects.append({
            "cls": inst["cls"],
            "box": [new_cx, new_cy, new_bw, new_bh],
            "kpts": new_kpts
        })

    return out_img, out_objects


def render_preview(img: np.ndarray, objects: list[dict]) -> np.ndarray:
    """Draws bounding boxes and skeletons on image for visual inspection."""
    h, w = img.shape[:2]
    canvas = img.copy()
    colors = [(0, 242, 254), (50, 255, 120), (255, 110, 0), (255, 0, 180), (0, 215, 255)]

    for idx, obj in enumerate(objects):
        col = colors[idx % len(colors)]
        cx, cy, bw, bh = obj["box"]
        x1, y1 = int((cx - bw / 2) * w), int((cy - bh / 2) * h)
        x2, y2 = int((cx + bw / 2) * w), int((cy + bh / 2) * h)
        cv2.rectangle(canvas, (x1, y1), (x2, y2), col, 2)

        for (kx, ky, kv) in obj["kpts"]:
            if kv > 0:
                px, py = int(kx * w), int(ky * h)
                dot_col = (0, 255, 0) if kv == 2.0 else (0, 0, 255)  # Green = visible, Red = occluded
                cv2.circle(canvas, (px, py), 4, dot_col, -1)

    return canvas


def main():
    print("=" * 70)
    print(" 🐮 STAGE 3 POSE v8.6 -- MASTER FARM AUGMENTATION GENERATOR")
    print(f" 📂 Source Dataset: {SRC_DATA_DIR.resolve()}")
    print("=" * 70)

    # 1. Initialize Instance Bank & Mine Seg Masks
    bank = CowInstanceBank(seg_model_path="yolo26x-seg.pt", device="0")
    bank.extract_from_dataset(
        img_dir=SRC_DATA_DIR / "images/train",
        lbl_dir=SRC_DATA_DIR / "labels/train",
        max_samples=500
    )

    if not bank.instances:
        print("❌ [Error] Failed to extract cow instances. Exiting...")
        return

    # 2. Setup Output Directories
    for split in ["train", "val", "test"]:
        (OUT_DATA_DIR / "images" / split).mkdir(parents=True, exist_ok=True)
        (OUT_DATA_DIR / "labels" / split).mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    # 3. Copy Val & Test Sets As-Is (Pure Benchmark)
    for split in ["val", "test"]:
        src_img_s = SRC_DATA_DIR / "images" / split
        src_lbl_s = SRC_DATA_DIR / "labels" / split
        dst_img_s = OUT_DATA_DIR / "images" / split
        dst_lbl_s = OUT_DATA_DIR / "labels" / split

        for p in src_img_s.glob("*.*"):
            shutil.copy2(p, dst_img_s / p.name)
        for p in src_lbl_s.glob("*.txt"):
            shutil.copy2(p, dst_lbl_s / p.name)
        print(f"📋 Copied pure benchmark split: {split}")

    # 4. Build Augmented Training Split
    src_train_imgs = sorted(list((SRC_DATA_DIR / "images/train").glob("*.jpg")) + list((SRC_DATA_DIR / "images/train").glob("*.png")))
    dst_train_img = OUT_DATA_DIR / "images/train"
    dst_train_lbl = OUT_DATA_DIR / "labels/train"

    print(f"🚀 Generating Master Augmented dataset from {len(src_train_imgs)} train images...")
    preview_count = 0

    for img_p in tqdm(src_train_imgs, desc="Augmenting Train Split"):
        lbl_p = SRC_DATA_DIR / "labels/train" / f"{img_p.stem}.txt"
        if not lbl_p.exists():
            continue

        objects = parse_yolo_pose_label(lbl_p)
        if not objects:
            continue

        img = cv2.imread(str(img_p))
        if img is None:
            continue

        # 1. Save Original Sample
        shutil.copy2(img_p, dst_train_img / img_p.name)
        shutil.copy2(lbl_p, dst_train_lbl / lbl_p.name)

        # 2. Generate Synthetic Copy-Paste with Multi-Angle Rotation & Occlusion (60% prob)
        if random.random() < 0.60:
            num_pastes = random.choice([1, 2])
            aug_img, aug_objects = apply_seg_copy_paste(img, objects, bank, num_pastes=num_pastes)

            # Maybe add roof shadows or barn rails
            if random.random() < 0.35:
                aug_img = apply_harsh_roof_shadows(aug_img)
            if random.random() < 0.35:
                aug_img, aug_objects = apply_barn_occlusions(aug_img, aug_objects)

            # Apply dynamic quality degradation (resolution jump 300px-1280px, blur, jpeg noise)
            if random.random() < 0.75:
                aug_img = apply_quality_degradation(aug_img)

            aug_stem = f"{img_p.stem}_segcp_rot"
            out_img_p = dst_train_img / f"{aug_stem}.jpg"
            out_lbl_p = dst_train_lbl / f"{aug_stem}.txt"

            cv2.imwrite(str(out_img_p), aug_img)
            lines = [format_yolo_pose_line(o) for o in aug_objects]
            out_lbl_p.write_text("\n".join(lines), encoding="utf-8")

            if preview_count < 25:
                prev = render_preview(aug_img, aug_objects)
                cv2.imwrite(str(PREVIEW_DIR / f"preview_{aug_stem}.jpg"), prev)
                preview_count += 1

        # 3. Generate Barn Obstacles & Harsh Shadow Sample (40% prob)
        if random.random() < 0.40:
            occ_img, occ_objects = apply_barn_occlusions(img, objects)
            if random.random() < 0.50:
                occ_img = apply_harsh_roof_shadows(occ_img)
            if random.random() < 0.70:
                occ_img = apply_quality_degradation(occ_img)

            occ_stem = f"{img_p.stem}_barn_occ"
            out_img_p = dst_train_img / f"{occ_stem}.jpg"
            out_lbl_p = dst_train_lbl / f"{occ_stem}.txt"

            cv2.imwrite(str(out_img_p), occ_img)
            lines = [format_yolo_pose_line(o) for o in occ_objects]
            out_lbl_p.write_text("\n".join(lines), encoding="utf-8")

        # 4. Generate Pure Quality-Degraded Sample (jump 300px-1280px, motion blur, CCTV grain) (40% prob)
        if random.random() < 0.40:
            deg_img = apply_quality_degradation(img)
            deg_stem = f"{img_p.stem}_multiquality"
            out_img_p = dst_train_img / f"{deg_stem}.jpg"
            out_lbl_p = dst_train_lbl / f"{deg_stem}.txt"

            cv2.imwrite(str(out_img_p), deg_img)
            shutil.copy2(lbl_p, out_lbl_p)

    # 4b. Generate Background Negative Samples (Empty Barn, Straw, Feeding Pens, Fence Backgrounds)
    print("🌾 Generating Background Negative Samples (Empty Barn / Straw / Pens without Cows)...")
    neg_count = 0
    sampled_for_neg = random.sample(src_train_imgs, min(len(src_train_imgs), 300))
    for neg_p in sampled_for_neg:
        if neg_count >= 150:
            break
        img = cv2.imread(str(neg_p))
        if img is None:
            continue
        h, w = img.shape[:2]
        lbl_p = SRC_DATA_DIR / "labels/train" / f"{neg_p.stem}.txt"
        objects = parse_yolo_pose_label(lbl_p) if lbl_p.exists() else []

        # Mask out cow boxes with neighboring floor/straw texture (inpainting / floor blending)
        clean_bg = img.copy()
        if objects:
            mask = np.zeros((h, w), dtype=np.uint8)
            for obj in objects:
                cx, cy, bw, bh = obj["box"]
                bx1, by1 = max(0, int((cx - bw/2)*w) - 10), max(0, int((cy - bh/2)*h) - 10)
                bx2, by2 = min(w, int((cx + bw/2)*w) + 10), min(h, int((cy + bh/2)*h) + 10)
                cv2.rectangle(mask, (bx1, by1), (bx2, by2), 255, -1)
            try:
                clean_bg = cv2.inpaint(clean_bg, mask, inpaintRadius=7, flags=cv2.INPAINT_TELEA)
            except Exception:
                continue

        # Add optional rails / shadows to empty barn
        if random.random() < 0.40:
            clean_bg = apply_harsh_roof_shadows(clean_bg)
        if random.random() < 0.70:
            clean_bg = apply_quality_degradation(clean_bg)

        neg_stem = f"neg_barn_straw_{neg_count:04d}_{neg_p.stem}"
        cv2.imwrite(str(dst_train_img / f"{neg_stem}.jpg"), clean_bg)
        # Empty label file for negative samples (standard YOLO format)
        (dst_train_lbl / f"{neg_stem}.txt").write_text("", encoding="utf-8")
        neg_count += 1

    print(f"✅ Generated {neg_count} Background Negative Samples (Empty Barn/Straw)!")

    # 5. Write data.yaml
    data_yaml_content = {
        "path": str(OUT_DATA_DIR.resolve()),
        "train": "images/train",
        "val": "images/val",
        "test": "images/test",
        "names": {0: "cow"},
        "kpt_shape": [16, 3],
        "flip_idx": [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]
    }
    with open(OUT_DATA_DIR / "data.yaml", "w", encoding="utf-8") as f:
        yaml.dump(data_yaml_content, f, sort_keys=False)

    total_train = len(list(dst_train_img.glob("*.jpg")))
    print("\n" + "✨" * 35)
    print(f"🎉 DATASET HOÀN THÀNH TẠI: {OUT_DATA_DIR}")
    print(f"📊 Tổng số ảnh train sau khi tổng hợp Full Farm Augmentations: {total_train} ảnh")
    print(f"🖼️ Xem ảnh mẫu preview tại: {PREVIEW_DIR}")
    print("✨" * 35 + "\n")


if __name__ == "__main__":
    main()

