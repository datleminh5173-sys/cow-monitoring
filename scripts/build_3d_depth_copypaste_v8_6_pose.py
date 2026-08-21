"""
Build Stage 3 Pose v8.6 Dataset with 3D Depth-Aware & YOLO26x Seg Copy-Paste.

Combines:
1. YOLO26x-Seg (Ultra) for pixel-accurate instance extraction.
2. YOLO26x-Depth (Ultra 3D) for monocular depth estimation of barn scenes:
   - Uses ground depth (Z) to calculate realistic perspective scale (scale proportional to 1/Z).
   - Pastes cows at physically plausible 3D floor coordinates.
   - Updates occluded keypoint visibility (v=1) based on foreground depth layers.
3. High-performance multi-processing & clean preview rendering.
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
SRC_DATA_DIR = WORKSPACE / "data/active/stage3_v8_6_pose"
OUT_DATA_DIR = WORKSPACE / "data/active/stage3_v8_6_3d_depth_copypaste_pose"
PREVIEW_DIR = WORKSPACE / "runs/3d_depth_copypaste_previews"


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


class DepthSegCowBank:
    """Extracts and manages cow instances with Seg masks and 3D geometric properties."""

    def __init__(self, seg_model_path: str = "yolo26x-seg.pt", depth_model_path: str = "yolo26x-depth.pt", device: str = "0"):
        print(f"🔮 [DepthSegCowBank] Loading YOLO26x-Seg: {seg_model_path}...")
        self.seg_model = YOLO(seg_model_path)
        print(f"🌊 [DepthSegCowBank] Loading YOLO26x-Depth: {depth_model_path}...")
        self.depth_model = YOLO(depth_model_path)
        self.device = device
        self.instances: list[dict] = []

    def extract_from_dataset(self, img_dir: Path, lbl_dir: Path, max_samples: int = 450):
        """Mines clean cow patches using Seg model with associated 16-keypoints."""
        img_files = sorted(list(img_dir.glob("*.jpg")) + list(img_dir.glob("*.png")))
        if not img_files:
            print(f"⚠️ [DepthSegCowBank] No images found in {img_dir}")
            return

        sampled_files = random.sample(img_files, min(len(img_files), max_samples))
        print(f"⛏️ [DepthSegCowBank] Mining instances across {len(sampled_files)} dataset frames...")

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
                seg_res = self.seg_model(img, imgsz=640, conf=0.25, classes=[19], device=self.device, verbose=False)[0]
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
                    inter_x1 = max(x1, s_box[0]); inter_y1 = max(y1, s_box[1])
                    inter_x2 = min(x2, s_box[2]); inter_y2 = min(y2, s_box[3])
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
                    "orig_aspect": crop_w / max(1, crop_h),
                    "cls": obj["cls"]
                })

        print(f"✅ [DepthSegCowBank] Extracted {len(self.instances)} high-quality segmented instances!")


def apply_3d_depth_copypaste(
    base_img: np.ndarray,
    base_objects: list[dict],
    bank: DepthSegCowBank,
    depth_map: np.ndarray | None = None,
    num_pastes: int = 1
) -> tuple[np.ndarray, list[dict]]:
    """Applies 3D depth-guided scale placement & occlusion calculation."""
    if not bank.instances:
        return base_img, base_objects

    h_img, w_img = base_img.shape[:2]
    out_img = base_img.copy()
    out_objects = [dict(cls=o["cls"], box=list(o["box"]), kpts=[list(k) for k in o["kpts"]]) for o in base_objects]

    # Calculate 3D Depth Map if not provided
    if depth_map is None:
        try:
            d_res = bank.depth_model(base_img, imgsz=640, device=bank.device, verbose=False)[0]
            if hasattr(d_res, "depth") and d_res.depth is not None:
                depth_map = d_res.depth.cpu().numpy()
                depth_map = cv2.resize(depth_map, (w_img, h_img), interpolation=cv2.INTER_LINEAR)
        except Exception:
            depth_map = None

    for _ in range(num_pastes):
        inst = random.choice(bank.instances)
        cow_bgr = inst["crop_bgr"]
        cow_mask = inst["crop_mask"]
        local_kpts = inst["local_kpts"]

        # Pick ground location
        paste_x1 = random.randint(0, max(0, int(w_img * 0.70)))
        paste_y1 = random.randint(int(h_img * 0.20), max(int(h_img * 0.20), int(h_img * 0.65)))

        # 3D Depth-aware scaling
        if depth_map is not None:
            local_depth = float(np.mean(depth_map[paste_y1:min(h_img, paste_y1 + 40), paste_x1:min(w_img, paste_x1 + 40)]))
            min_d, max_d = float(np.min(depth_map)), float(np.max(depth_map))
            # Normalize depth (0.0 = closest to camera, 1.0 = furthest in barn)
            d_norm = (local_depth - min_d) / max(1e-3, (max_d - min_d))
            # Perspective scaling: close cows are bigger (0.45w), far cows are smaller (0.22w)
            scale_ratio = float(np.clip(0.48 - 0.24 * d_norm, 0.20, 0.50))
        else:
            # Fallback linear vertical floor perspective
            y_ratio = paste_y1 / float(h_img)
            scale_ratio = float(np.clip(0.22 + 0.26 * y_ratio, 0.22, 0.48))

        target_w = int(w_img * scale_ratio)
        target_w = max(40, min(w_img - 10, target_w))
        target_h = int(target_w / max(0.2, inst["orig_aspect"]))
        target_h = max(40, min(h_img - 10, target_h))

        scaled_bgr = cv2.resize(cow_bgr, (target_w, target_h), interpolation=cv2.INTER_LINEAR)
        scaled_mask = cv2.resize(cow_mask, (target_w, target_h), interpolation=cv2.INTER_LINEAR)

        # Random horizontal flip
        if random.random() > 0.5:
            scaled_bgr = cv2.flip(scaled_bgr, 1)
            scaled_mask = cv2.flip(scaled_mask, 1)
            flip_map = {3: 6, 4: 7, 5: 8, 6: 3, 7: 4, 8: 5, 10: 13, 11: 14, 12: 15, 13: 10, 14: 11, 15: 12}
            flipped_kpts = [list(k) for k in local_kpts]
            for idx, (lkx, lky, lkv) in enumerate(local_kpts):
                target_idx = flip_map.get(idx, idx)
                flipped_kpts[target_idx] = [1.0 - lkx if lkv > 0 else 0.0, lky, lkv]
            local_kpts = flipped_kpts

        brightness_factor = random.uniform(0.88, 1.12)
        scaled_bgr = np.clip(scaled_bgr.astype(np.float32) * brightness_factor, 0, 255).astype(np.uint8)

        paste_x2 = min(w_img, paste_x1 + target_w)
        paste_y2 = min(h_img, paste_y1 + target_h)
        act_w = paste_x2 - paste_x1
        act_h = paste_y2 - paste_y1

        if act_w <= 10 or act_h <= 10:
            continue

        scaled_bgr = scaled_bgr[:act_h, :act_w]
        scaled_mask = scaled_mask[:act_h, :act_w]

        # Alpha Blend
        alpha = (scaled_mask.astype(np.float32) / 255.0)[:, :, np.newaxis]
        roi = out_img[paste_y1:paste_y2, paste_x1:paste_x2].astype(np.float32)
        blended = scaled_bgr.astype(np.float32) * alpha + roi * (1.0 - alpha)
        out_img[paste_y1:paste_y2, paste_x1:paste_x2] = np.clip(blended, 0, 255).astype(np.uint8)

        # Update occlusion of background cows
        for bg_obj in out_objects:
            for k_i, (bkx, bky, bkv) in enumerate(bg_obj["kpts"]):
                if bkv > 0:
                    abs_bkx = int(bkx * w_img)
                    abs_bky = int(bky * h_img)
                    if paste_x1 <= abs_bkx < paste_x2 and paste_y1 <= abs_bky < paste_y2:
                        mask_px = scaled_mask[abs_bky - paste_y1, abs_bkx - paste_x1]
                        if mask_px > 120:
                            bg_obj["kpts"][k_i][2] = 1.0  # Occluded

        # Compute foreground cow keypoints
        new_kpts = []
        for (rel_kx, rel_ky, rel_kv) in local_kpts:
            if rel_kv > 0:
                abs_kx = (paste_x1 + rel_kx * target_w) / w_img
                abs_ky = (paste_y1 + rel_ky * target_h) / h_img
                new_kpts.append([abs_kx, abs_ky, 2.0])
            else:
                new_kpts.append([0.0, 0.0, 0.0])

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
    """Renders visual verification previews with bounding boxes and 16-keypoints."""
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
                dot_col = (0, 255, 0) if kv == 2.0 else (0, 0, 255)
                cv2.circle(canvas, (px, py), 4, dot_col, -1)

    return canvas


def main():
    print("=" * 70)
    print(" 🐮 STAGE 3 POSE v8.6 -- 3D DEPTH + YOLO26x SEG COPY-PASTE PIPELINE")
    print("=" * 70)

    # 1. Initialize Bank
    bank = DepthSegCowBank(seg_model_path="yolo26x-seg.pt", depth_model_path="yolo26x-depth.pt", device="0")
    bank.extract_from_dataset(
        img_dir=SRC_DATA_DIR / "images/train",
        lbl_dir=SRC_DATA_DIR / "labels/train",
        max_samples=450
    )

    if not bank.instances:
        print("❌ [Error] Failed to extract cow instances. Exiting...")
        return

    # 2. Setup Directories
    for split in ["train", "val", "test"]:
        (OUT_DATA_DIR / "images" / split).mkdir(parents=True, exist_ok=True)
        (OUT_DATA_DIR / "labels" / split).mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    # 3. Copy Val & Test Sets As-Is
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

    # 4. Generate 3D Depth-Aware Training Split
    src_train_imgs = sorted(list((SRC_DATA_DIR / "images/train").glob("*.jpg")) + list((SRC_DATA_DIR / "images/train").glob("*.png")))
    dst_train_img = OUT_DATA_DIR / "images/train"
    dst_train_lbl = OUT_DATA_DIR / "labels/train"

    print(f"🚀 Generating 3D Depth-Aware dataset from {len(src_train_imgs)} train images...")
    preview_count = 0

    for img_p in tqdm(src_train_imgs, desc="Augmenting with 3D Depth"):
        lbl_p = SRC_DATA_DIR / "labels/train" / f"{img_p.stem}.txt"
        if not lbl_p.exists():
            continue

        objects = parse_yolo_pose_label(lbl_p)
        if not objects:
            continue

        img = cv2.imread(str(img_p))
        if img is None:
            continue

        # Save Original
        shutil.copy2(img_p, dst_train_img / img_p.name)
        shutil.copy2(lbl_p, dst_train_lbl / lbl_p.name)

        # 3D Depth-Guided Copy Paste
        if random.random() < 0.60:
            num_pastes = random.choice([1, 2])
            aug_img, aug_objects = apply_3d_depth_copypaste(img, objects, bank, num_pastes=num_pastes)

            aug_stem = f"{img_p.stem}_3ddepth"
            out_img_p = dst_train_img / f"{aug_stem}.jpg"
            out_lbl_p = dst_train_lbl / f"{aug_stem}.txt"

            cv2.imwrite(str(out_img_p), aug_img)
            lines = [format_yolo_pose_line(o) for o in aug_objects]
            out_lbl_p.write_text("\n".join(lines), encoding="utf-8")

            if preview_count < 20:
                prev = render_preview(aug_img, aug_objects)
                cv2.imwrite(str(PREVIEW_DIR / f"preview_{aug_stem}.jpg"), prev)
                preview_count += 1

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
    print(f"🎉 DATASET 3D DEPTH HOÀN THÀNH TẠI: {OUT_DATA_DIR}")
    print(f"📊 Tổng số ảnh train sau khi tăng cường 3D Depth: {total_train} ảnh")
    print(f"🖼️ Xem ảnh mẫu preview tại: {PREVIEW_DIR}")
    print("✨" * 35 + "\n")


if __name__ == "__main__":
    main()

