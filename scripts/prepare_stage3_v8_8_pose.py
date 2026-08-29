"""Build the Stage 3 Pose v8.8 Master Dataset with Full Multi-Source & Realistic Barn Augmentations.

Integrates:
- Hugging Face MOUNT-Cattle (4,284 instances, 16 keypoints)
- NWAFU-Cattle (2,134 instances, 16 keypoints)
- Verified active sets & reviewed hard cases
- Realistic Galvanized Pipe & Barn Trough Occlusions with auto keypoint visibility (v=1)
- 3D Homography Warps (Pitch/Yaw foreshortening, camera tilt, steep angle)
- Slatted Sunlight & Roof Shadows
"""

from __future__ import annotations

import argparse
import csv
import json
import random
import shutil
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple, Dict, Any

import cv2
import numpy as np
from PIL import Image

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)

WORKSPACE = Path(__file__).resolve().parents[1]
DEFAULT_OUT = WORKSPACE / "data/active/stage3_v8_8_pose"
DEFAULT_BASE = WORKSPACE / "data/active/stage3_v8_7_2_pose"
FALLBACK_BASE = WORKSPACE / "data/active/stage3_v8_6_pose"

IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
EXPECTED_COLUMNS = 5 + 16 * 3
FLIP_IDX = [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]


@dataclass
class PoseSample:
    image_path: Path
    objects: List[Dict[str, Any]]
    source: str
    digest: str
    width: int
    height: int
    is_hard_pose: bool = False
    is_crowded: bool = False
    is_high_res: bool = False


def fast_file_id(path: Path) -> str:
    st = path.stat()
    return f"{st.st_size}_{path.name}"


def parse_yolo_pose_label(path: Path) -> List[Dict[str, Any]]:
    """Parse standard YOLO pose text file into structured objects."""
    objects = []
    if not path.exists() or path.stat().st_size == 0:
        return objects

    try:
        lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
    except OSError:
        return objects

    for raw in lines:
        parts = raw.strip().split()
        if not parts or parts[0].startswith("#"):
            continue
        if len(parts) == 5 + 16 * 2:
            try:
                converted = []
                for x, y in zip(parts[5::2], parts[6::2]):
                    converted.extend([x, y, "2" if float(x) > 0 or float(y) > 0 else "0"])
                parts = parts[:5] + converted
            except ValueError:
                continue
        if len(parts) != EXPECTED_COLUMNS:
            continue
        try:
            values = [float(v) for v in parts]
        except ValueError:
            continue
        if int(values[0]) != 0:
            continue

        box = [float(np.clip(v, 0.0, 1.0)) for v in values[1:5]]
        keypoints = []
        for index in range(16):
            x, y, v = values[5 + index * 3 : 8 + index * 3]
            v = int(np.clip(round(v), 0, 2))
            if v == 0:
                x, y = 0.0, 0.0
            else:
                x = float(np.clip(x, 0.0, 1.0))
                y = float(np.clip(y, 0.0, 1.0))
            keypoints.append([x, y, v])

        if any(pt[2] > 0 for pt in keypoints):
            objects.append({"cls": 0, "box": box, "kpts": keypoints})

    return objects


def format_yolo_pose_label(objects: List[Dict[str, Any]]) -> str:
    rows = []
    for obj in objects:
        row = ["0", *(f"{v:.6f}" for v in obj["box"])]
        for x, y, v in obj["kpts"]:
            row.extend([f"{x:.6f}", f"{y:.6f}", str(int(v))])
        rows.append(" ".join(row))
    return "\n".join(rows) + ("\n" if rows else "")


# ---------------------------------------------------------------------------
# Ingestion
# ---------------------------------------------------------------------------

def load_mount_cattle_samples(root: Path, seen_ids: set[str]) -> List[PoseSample]:
    """Ingest HF MOUNT-Cattle JSONL dataset."""
    samples = []
    images_dir = root / "images"
    ann_dir = root / "annotations"
    if not images_dir.exists() or not ann_dir.exists():
        return samples

    for jsonl_name in ("train.jsonl", "validation.jsonl", "test.jsonl"):
        jsonl_path = ann_dir / jsonl_name
        if not jsonl_path.exists():
            continue

        for line in jsonl_path.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            try:
                record = json.loads(line)
            except Exception:
                continue

            file_name = record.get("file_name") or record.get("image")
            if not file_name:
                continue

            img_path = images_dir / Path(file_name).name
            if not img_path.exists():
                continue

            file_id = fast_file_id(img_path)
            if file_id in seen_ids:
                continue

            w = record.get("width", 1280)
            h = record.get("height", 720)
            raw_objects = record.get("objects", [])
            parsed_objects = []

            for obj in raw_objects:
                bbox = obj.get("bbox")
                kpts_raw = obj.get("keypoints", [])
                if not bbox or len(kpts_raw) != 16:
                    continue

                bx, by, bw, bh = bbox
                norm_box = [
                    float(np.clip((bx + bw / 2.0) / w, 0.0, 1.0)),
                    float(np.clip((by + bh / 2.0) / h, 0.0, 1.0)),
                    float(np.clip(bw / w, 0.0, 1.0)),
                    float(np.clip(bh / h, 0.0, 1.0)),
                ]

                kpts = []
                for pt in kpts_raw:
                    px, py, pv = pt[0], pt[1], int(pt[2])
                    if pv > 0:
                        kpts.append([
                            float(np.clip(px / w, 0.0, 1.0)),
                            float(np.clip(py / h, 0.0, 1.0)),
                            int(np.clip(pv, 0, 2))
                        ])
                    else:
                        kpts.append([0.0, 0.0, 0])

                if any(p[2] > 0 for p in kpts):
                    parsed_objects.append({"cls": 0, "box": norm_box, "kpts": kpts})

            if parsed_objects:
                seen_ids.add(file_id)
                samples.append(PoseSample(
                    image_path=img_path,
                    objects=parsed_objects,
                    source="mount_cattle",
                    digest=file_id,
                    width=w,
                    height=h,
                    is_hard_pose=True,
                    is_crowded=len(parsed_objects) >= 2,
                    is_high_res=max(w, h) >= 1280,
                ))

    return samples


def load_nwafu_cattle_samples(root: Path, seen_ids: set[str]) -> List[PoseSample]:
    """Ingest NWAFU Cattle 16-keypoint dataset."""
    samples = []
    ann_root = root / "raw/NWAFU_CattleDataset/annotations"
    img_root = root / "raw/NWAFU_CattleDataset/images"

    if not ann_root.exists() or not img_root.exists():
        return samples

    for ann_file in ann_root.glob("*.txt"):
        img_file = img_root / f"{ann_file.stem}.jpg"
        if not img_file.exists():
            continue

        file_id = fast_file_id(img_file)
        if file_id in seen_ids:
            continue

        try:
            lines = ann_file.read_text(encoding="utf-8").splitlines()
            if len(lines) < 18:
                continue

            with Image.open(img_file) as im:
                w, h = im.size

            # Line 1 & 2: bounding box coordinates [x1, y1] and [x2, y2]
            p1 = [float(v) for v in lines[0].split()]
            p2 = [float(v) for v in lines[1].split()]
            bx1, by1 = min(p1[0], p2[0]), min(p1[1], p2[1])
            bx2, by2 = max(p1[0], p2[0]), max(p1[1], p2[1])
            bw, bh = bx2 - bx1, by2 - by1

            norm_box = [
                float(np.clip((bx1 + bw / 2.0) / w, 0.0, 1.0)),
                float(np.clip((by1 + bh / 2.0) / h, 0.0, 1.0)),
                float(np.clip(bw / w, 0.0, 1.0)),
                float(np.clip(bh / h, 0.0, 1.0)),
            ]

            kpts = []
            for l_idx in range(2, 18):
                parts = [float(v) for v in lines[l_idx].split()]
                if len(parts) >= 3:
                    px, py, pv = parts[0], parts[1], int(parts[2])
                    if pv > 0 and px > 0 and py > 0:
                        kpts.append([
                            float(np.clip(px / w, 0.0, 1.0)),
                            float(np.clip(py / h, 0.0, 1.0)),
                            int(np.clip(pv, 0, 2))
                        ])
                    else:
                        kpts.append([0.0, 0.0, 0])
                else:
                    kpts.append([0.0, 0.0, 0])

            if any(p[2] > 0 for p in kpts):
                seen_ids.add(file_id)
                samples.append(PoseSample(
                    image_path=img_file,
                    objects=[{"cls": 0, "box": norm_box, "kpts": kpts}],
                    source="nwafu_cattle",
                    digest=file_id,
                    width=w,
                    height=h,
                    is_hard_pose=False,
                    is_crowded=False,
                    is_high_res=max(w, h) >= 1280,
                ))
        except Exception:
            continue

    return samples


def load_generic_yolo_pose_dir(root: Path, source_name: str, seen_ids: set[str]) -> List[PoseSample]:
    """Recursively scan directory for YOLO pose images and label pairs."""
    samples = []
    if not root.exists():
        return samples

    for img_path in root.rglob("*"):
        if not img_path.is_file() or img_path.suffix.lower() not in IMAGE_SUFFIXES:
            continue

        stem = img_path.stem
        label_candidates = [
            img_path.with_suffix(".txt"),
            img_path.parent / f"{stem}.txt",
            img_path.parent.parent / "labels" / img_path.parent.name / f"{stem}.txt",
            img_path.parents[2] / "labels" / img_path.parent.name / f"{stem}.txt" if len(img_path.parents) > 2 else None,
            root / "labels" / "train" / f"{stem}.txt",
            root / "labels" / f"{stem}.txt",
            root / f"{stem}.txt",
        ]
        label_path = next((c for c in label_candidates if c is not None and c.exists() and c.stat().st_size > 0), None)
        if label_path is None:
            continue

        file_id = fast_file_id(img_path)
        if file_id in seen_ids:
            continue

        objects = parse_yolo_pose_label(label_path)
        if not objects:
            continue

        try:
            with Image.open(img_path) as im:
                w, h = im.size
        except Exception:
            w, h = 1280, 720

        seen_ids.add(file_id)
        marker = f"{root.name}/{img_path.name}".lower()
        hard_pose = any(k in marker for k in ("hard", "lying", "occl", "angle", "leg", "head", "kneel", "crouch", "mount"))

        samples.append(PoseSample(
            image_path=img_path,
            objects=objects,
            source=source_name,
            digest=file_id,
            width=w,
            height=h,
            is_hard_pose=hard_pose,
            is_crowded=len(objects) >= 3,
            is_high_res=max(w, h) >= 1280,
        ))

    return samples


# ---------------------------------------------------------------------------
# Realistic Barn & 3D Augmentation Engine
# ---------------------------------------------------------------------------

def apply_3d_homography_warp(image: np.ndarray, objects: List[Dict[str, Any]], rng: random.Random) -> Tuple[np.ndarray, List[Dict[str, Any]]]:
    """Applies realistic 3D perspective warp and transforms all 16 keypoints."""
    h, w = image.shape[:2]
    src_pts = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    warp_mode = rng.choice(['rear_facing', 'front_facing', 'tilt_left', 'tilt_right', 'steep_topdown'])

    if warp_mode == 'rear_facing':
        dst_pts = np.float32([
            [w * rng.uniform(0.10, 0.18), h * rng.uniform(0.08, 0.14)],
            [w * rng.uniform(0.82, 0.90), h * rng.uniform(0.08, 0.14)],
            [w * rng.uniform(0.95, 0.99), h * rng.uniform(0.92, 0.98)],
            [w * rng.uniform(0.01, 0.05), h * rng.uniform(0.92, 0.98)]
        ])
    elif warp_mode == 'front_facing':
        dst_pts = np.float32([
            [w * rng.uniform(0.01, 0.05), h * rng.uniform(0.02, 0.08)],
            [w * rng.uniform(0.95, 0.99), h * rng.uniform(0.02, 0.08)],
            [w * rng.uniform(0.82, 0.90), h * rng.uniform(0.88, 0.95)],
            [w * rng.uniform(0.10, 0.18), h * rng.uniform(0.88, 0.95)]
        ])
    elif warp_mode == 'tilt_left':
        dst_pts = np.float32([
            [w * 0.05, h * 0.15],
            [w * 0.90, h * 0.02],
            [w * 0.95, h * 0.85],
            [w * 0.10, h * 0.98]
        ])
    elif warp_mode == 'tilt_right':
        dst_pts = np.float32([
            [w * 0.10, h * 0.02],
            [w * 0.95, h * 0.15],
            [w * 0.90, h * 0.98],
            [w * 0.05, h * 0.85]
        ])
    else:
        dst_pts = np.float32([
            [w * 0.08, h * 0.08],
            [w * 0.92, h * 0.08],
            [w * 0.92, h * 0.92],
            [w * 0.08, h * 0.92]
        ])

    H = cv2.getPerspectiveTransform(src_pts, dst_pts)
    warped_img = cv2.warpPerspective(image, H, (w, h), borderValue=(114, 114, 114), flags=cv2.INTER_LINEAR)

    warped_objects = []
    for obj in objects:
        kpts = obj["kpts"]
        transformed_kpts = []
        valid_pts = []

        for kx_norm, ky_norm, kv in kpts:
            if kv > 0:
                kx, ky = kx_norm * w, ky_norm * h
                pt_arr = np.array([[[kx, ky]]], dtype=np.float32)
                t_pt = cv2.perspectiveTransform(pt_arr, H)[0][0]
                tx, ty = float(t_pt[0]), float(t_pt[1])
                if 0 <= tx < w and 0 <= ty < h:
                    transformed_kpts.append([tx / w, ty / h, kv])
                    valid_pts.append((tx, ty))
                else:
                    transformed_kpts.append([0.0, 0.0, 0])
            else:
                transformed_kpts.append([0.0, 0.0, 0])

        if len(valid_pts) >= 3:
            xs = [p[0] for p in valid_pts]
            ys = [p[1] for p in valid_pts]
            bx1, by1 = max(0, min(xs) - 10), max(0, min(ys) - 10)
            bx2, by2 = min(w - 1, max(xs) + 10), min(h - 1, max(ys) + 10)
            norm_box = [
                float(np.clip(((bx1 + bx2) / 2.0) / w, 0.0, 1.0)),
                float(np.clip(((by1 + by2) / 2.0) / h, 0.0, 1.0)),
                float(np.clip((bx2 - bx1) / w, 0.0, 1.0)),
                float(np.clip((by2 - by1) / h, 0.0, 1.0)),
            ]
            warped_objects.append({"cls": 0, "box": norm_box, "kpts": transformed_kpts})

    return warped_img, warped_objects


def draw_realistic_galvanized_rails(image: np.ndarray, objects: List[Dict[str, Any]], rng: random.Random) -> Tuple[np.ndarray, List[Dict[str, Any]]]:
    """Draws realistic metal pipe fence rails with highlights and updates occluded keypoints to v=1."""
    out = image.copy()
    cloned = [{"cls": o["cls"], "box": list(o["box"]), "kpts": [list(k) for k in o["kpts"]]} for o in objects]
    h, w = out.shape[:2]
    num_rails = rng.randint(2, 4)
    base_y = rng.randint(int(h * 0.35), int(h * 0.68))
    rail_gap = rng.randint(40, 80)
    rail_thick = rng.randint(max(10, int(w * 0.012)), max(22, int(w * 0.024)))

    occluded_zones = []
    for i in range(num_rails):
        y = int(base_y + i * rail_gap)
        if y >= h - 15:
            break
        color_base = rng.randint(110, 165)
        pipe_color = (color_base, color_base + rng.randint(-4, 4), color_base + rng.randint(-4, 4))
        highlight = (min(255, color_base + 55), min(255, color_base + 55), min(255, color_base + 55))
        shadow = (max(0, color_base - 50), max(0, color_base - 50), max(0, color_base - 50))
        tilt = rng.randint(-12, 12)
        pt1 = (0, max(0, y - tilt))
        pt2 = (w - 1, min(h - 1, y + tilt))

        cv2.line(out, pt1, pt2, pipe_color, rail_thick, cv2.LINE_AA)
        cv2.line(out, (pt1[0], pt1[1] - rail_thick // 4), (pt2[0], pt2[1] - rail_thick // 4), highlight, max(1, rail_thick // 4), cv2.LINE_AA)
        cv2.line(out, (pt1[0], pt1[1] + rail_thick // 4), (pt2[0], pt2[1] + rail_thick // 4), shadow, max(1, rail_thick // 4), cv2.LINE_AA)
        occluded_zones.append((pt1, pt2, rail_thick))

    for obj in cloned:
        for pt in obj["kpts"]:
            if pt[2] == 0:
                continue
            px, py = pt[0] * w, pt[1] * h
            for pt1, pt2, thick in occluded_zones:
                dx, dy = pt2[0] - pt1[0], pt2[1] - pt1[1]
                if dx == 0:
                    continue
                expected_y = pt1[1] + dy * (px - pt1[0]) / dx
                if abs(py - expected_y) <= thick / 2 + 3:
                    pt[2] = 1

    return out, cloned


def draw_feed_trough_barrier(image: np.ndarray, objects: List[Dict[str, Any]], rng: random.Random) -> Tuple[np.ndarray, List[Dict[str, Any]]]:
    """Draws solid feeding trough barrier blocking lower limbs and sets occluded hooves/knees to v=1."""
    out = image.copy()
    cloned = [{"cls": o["cls"], "box": list(o["box"]), "kpts": [list(k) for k in o["kpts"]]} for o in objects]
    h, w = out.shape[:2]
    trough_h = rng.randint(int(h * 0.15), int(h * 0.30))
    y_start = h - trough_h

    trough_color = (rng.randint(90, 140), rng.randint(95, 145), rng.randint(90, 140))
    cv2.rectangle(out, (0, y_start), (w, h), trough_color, -1)
    cv2.line(out, (0, y_start), (w, y_start), (min(255, trough_color[0] + 50), min(255, trough_color[1] + 50), min(255, trough_color[2] + 50)), 4, cv2.LINE_AA)

    for obj in cloned:
        for pt in obj["kpts"]:
            if pt[2] > 0 and (pt[1] * h) >= y_start:
                pt[2] = 1

    return out, cloned


def apply_slatted_sunlight_and_shadows(image: np.ndarray, rng: random.Random) -> np.ndarray:
    """Simulates harsh diagonal sunbeams penetrating barn slatted roof."""
    out = image.copy().astype(np.float32)
    h, w = image.shape[:2]
    mask = np.ones((h, w), dtype=np.float32)

    slit_w = rng.randint(max(20, int(w * 0.03)), max(50, int(w * 0.08)))
    gap = rng.randint(max(40, int(w * 0.06)), max(100, int(w * 0.15)))

    for i in range(-h, w + h, gap):
        poly = np.array([
            [i, 0],
            [i + slit_w, 0],
            [i + slit_w + int(h * 0.4), h],
            [i + int(h * 0.4), h]
        ], dtype=np.int32)
        cv2.fillPoly(mask, [poly], rng.uniform(1.35, 1.65))

    shadow_poly = np.array([
        [0, 0], [int(w * 0.45), 0], [int(w * 0.25), h], [0, h]
    ], dtype=np.int32)
    cv2.fillPoly(mask, [shadow_poly], rng.uniform(0.55, 0.75))

    out = np.clip(out * mask[..., None], 0, 255).astype(np.uint8)
    return out


# ---------------------------------------------------------------------------
# Master Builder
# ---------------------------------------------------------------------------

def build_dataset(args: argparse.Namespace) -> None:
    print("=" * 70)
    print("🚀 BUILDING STAGE 3 POSE v8.8 MASTER DATASET")
    print(f"📁 Output Target: {args.out}")
    print("=" * 70)

    if args.out.exists():
        if not args.force:
            raise SystemExit(f"Output exists. Pass --force to overwrite: {args.out}")
        shutil.rmtree(args.out)

    for split in ("train", "val", "test"):
        (args.out / "images" / split).mkdir(parents=True, exist_ok=True)
        (args.out / "labels" / split).mkdir(parents=True, exist_ok=True)

    seen_ids: set[str] = set()

    # 1. Benchmark Preservation: Keep pristine val/test from base
    print("[1/5] Freezing benchmark val & test sets...")
    base_root = args.base if args.base.exists() else FALLBACK_BASE

    for split in ("val", "test"):
        split_src_img = base_root / "images" / split
        split_src_lbl = base_root / "labels" / split
        if not split_src_img.exists():
            continue
        for img_path in sorted(split_src_img.glob("*")):
            if img_path.suffix.lower() in IMAGE_SUFFIXES:
                file_id = fast_file_id(img_path)
                seen_ids.add(file_id)
                lbl_path = split_src_lbl / f"{img_path.stem}.txt"
                if lbl_path.exists():
                    shutil.copy2(img_path, args.out / "images" / split / img_path.name)
                    shutil.copy2(lbl_path, args.out / "labels" / split / lbl_path.name)

    val_cnt = len(list((args.out / 'images/val').glob('*')))
    test_cnt = len(list((args.out / 'images/test').glob('*')))
    print(f"  -> Preserved benchmark: {val_cnt} val, {test_cnt} test images")

    # 2. Ingest multi-source training candidates
    print("[2/5] Ingesting multi-source datasets (Hugging Face MOUNT-Cattle, NWAFU, Base)...")
    train_samples: List[PoseSample] = []

    # Hugging Face MOUNT-Cattle
    hf_mount = WORKSPACE / "data/sources/mount_cattle"
    if hf_mount.exists():
        mount_samples = load_mount_cattle_samples(hf_mount, seen_ids)
        print(f"  [+] MOUNT-Cattle (Hugging Face): {len(mount_samples)} samples")
        train_samples.extend(mount_samples)

    # NWAFU-Cattle
    nwafu_dir = WORKSPACE / "data/sources/nwafu_cattle"
    if nwafu_dir.exists():
        nwafu_samples = load_nwafu_cattle_samples(nwafu_dir, seen_ids)
        print(f"  [+] NWAFU-Cattle: {len(nwafu_samples)} samples")
        train_samples.extend(nwafu_samples)

    # Base & Reviewed Hard Cases
    extra_dirs = [
        base_root / "images/train",
        WORKSPACE / "data/active/stage3_v8_6_pose/images/train",
        WORKSPACE / "data/active/v8_6_hard_cases_review",
        WORKSPACE / "data/active/hard_poses_review",
        WORKSPACE / "data/active/framcai_tien",
        WORKSPACE / "data/sources/8_calves",
        WORKSPACE / "data/sources/xgain_pasture_behaviour",
        WORKSPACE / "data/sources/zenodo_dairy_behaviour",
    ]
    for ed in extra_dirs:
        if ed.exists():
            ed_samples = load_generic_yolo_pose_dir(ed, ed.parent.name if ed.name == "train" else ed.name, seen_ids)
            print(f"  [+] {ed.parent.name if ed.name == 'train' else ed.name}: {len(ed_samples)} samples")
            train_samples.extend(ed_samples)

    print(f"[*] Total unique source training images: {len(train_samples)}")

    rng = random.Random(args.seed)
    rng.shuffle(train_samples)

    # 3. Write Train Set & Generate Barn Realistic Augmentations
    print("[3/5] Generating v8.8 Master Train Set with 3D Warps & Barn Shaders...")
    manifest = []
    train_img_dir = args.out / "images" / "train"
    train_lbl_dir = args.out / "labels" / "train"

    for idx, sample in enumerate(train_samples):
        stem = f"v88_{idx:06d}_{sample.source}"
        out_img = train_img_dir / f"{stem}.jpg"
        out_lbl = train_lbl_dir / f"{stem}.txt"

        if sample.image_path.suffix.lower() == ".jpg":
            shutil.copy2(sample.image_path, out_img)
        else:
            img = cv2.imread(str(sample.image_path))
            if img is not None:
                cv2.imwrite(str(out_img), img, [cv2.IMWRITE_JPEG_QUALITY, 95])
        out_lbl.write_text(format_yolo_pose_label(sample.objects), encoding="utf-8")

        manifest.append({
            "split": "train", "file": f"{stem}.jpg", "source": sample.source,
            "kind": "original", "hard_pose": sample.is_hard_pose,
            "width": sample.width, "height": sample.height
        })

        if args.dry_run:
            continue

        raw_img = cv2.imread(str(sample.image_path))
        if raw_img is None:
            continue

        # Augmentation 1: 3D Homography Warp (Pitch/Yaw Foreshortening)
        if rng.random() < (0.45 if sample.is_hard_pose else 0.25):
            warp_img, warp_objs = apply_3d_homography_warp(raw_img, sample.objects, rng)
            if warp_objs:
                w_stem = f"{stem}_3dwarp"
                cv2.imwrite(str(train_img_dir / f"{w_stem}.jpg"), warp_img, [cv2.IMWRITE_JPEG_QUALITY, 95])
                (train_lbl_dir / f"{w_stem}.txt").write_text(format_yolo_pose_label(warp_objs), encoding="utf-8")
                manifest.append({"split": "train", "file": f"{w_stem}.jpg", "source": sample.source, "kind": "3d_homography", "hard_pose": True, "width": sample.width, "height": sample.height})

        # Augmentation 2: Galvanized Fence Rails
        if rng.random() < 0.35:
            rail_img, rail_objs = draw_realistic_galvanized_rails(raw_img, sample.objects, rng)
            r_stem = f"{stem}_fence"
            cv2.imwrite(str(train_img_dir / f"{r_stem}.jpg"), rail_img, [cv2.IMWRITE_JPEG_QUALITY, 95])
            (train_lbl_dir / f"{r_stem}.txt").write_text(format_yolo_pose_label(rail_objs), encoding="utf-8")
            manifest.append({"split": "train", "file": f"{r_stem}.jpg", "source": sample.source, "kind": "galvanized_rails", "hard_pose": sample.is_hard_pose, "width": sample.width, "height": sample.height})

        # Augmentation 3: Feed Trough Barrier
        if sample.is_hard_pose and rng.random() < 0.40:
            trough_img, trough_objs = draw_feed_trough_barrier(raw_img, sample.objects, rng)
            t_stem = f"{stem}_trough"
            cv2.imwrite(str(train_img_dir / f"{t_stem}.jpg"), trough_img, [cv2.IMWRITE_JPEG_QUALITY, 95])
            (train_lbl_dir / f"{t_stem}.txt").write_text(format_yolo_pose_label(trough_objs), encoding="utf-8")
            manifest.append({"split": "train", "file": f"{t_stem}.jpg", "source": sample.source, "kind": "trough_barrier", "hard_pose": True, "width": sample.width, "height": sample.height})

        # Augmentation 4: Slatted Sunlight & Roof Shadow
        if rng.random() < 0.30:
            sun_img = apply_slatted_sunlight_and_shadows(raw_img, rng)
            s_stem = f"{stem}_sunlight"
            cv2.imwrite(str(train_img_dir / f"{s_stem}.jpg"), sun_img, [cv2.IMWRITE_JPEG_QUALITY, 95])
            (train_lbl_dir / f"{s_stem}.txt").write_text(format_yolo_pose_label(sample.objects), encoding="utf-8")
            manifest.append({"split": "train", "file": f"{s_stem}.jpg", "source": sample.source, "kind": "sunlight_shadow", "hard_pose": sample.is_hard_pose, "width": sample.width, "height": sample.height})

        if (idx + 1) % 1000 == 0 or (idx + 1) == len(train_samples):
            print(f"  Processed {idx + 1}/{len(train_samples)} images -> Current train pool: {len(manifest)}")

    # 4. Generate data.yaml and manifest.csv
    print("[4/5] Writing data.yaml and manifest...")
    data_yaml = "\n".join([
        f"path: {args.out.as_posix()}",
        "train: images/train",
        "val: images/val",
        "test: images/test",
        "",
        "names:",
        "  0: cow",
        "",
        "kpt_shape: [16, 3]",
        f"flip_idx: {FLIP_IDX}",
        "",
    ])
    (args.out / "data.yaml").write_text(data_yaml, encoding="utf-8")

    with (args.out / "manifest.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(manifest[0].keys()))
        writer.writeheader()
        writer.writerows(manifest)

    # 5. Summary statistics
    train_count = len(list((args.out / "images/train").glob("*.jpg")))
    val_count = len(list((args.out / "images/val").glob("*")))
    test_count = len(list((args.out / "images/test").glob("*")))

    stats = {
        "dataset_version": "v8.8_master",
        "train_images": train_count,
        "val_images": val_count,
        "test_images": test_count,
        "total_images": train_count + val_count + test_count,
        "manifest_rows": len(manifest),
    }
    (args.out / "build_stats.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")

    print("[5/5] Done!")
    print(json.dumps(stats, indent=2))
    print(f"🚀 v8.8 Master Dataset Ready at: {args.out}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Prepare Stage 3 Pose v8.8 Master Dataset")
    parser.add_argument("--base", type=Path, default=DEFAULT_BASE)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--seed", type=int, default=20260828)
    parser.add_argument("--force", action="store_true", help="Overwrite output folder")
    parser.add_argument("--dry-run", action="store_true", help="Test discovery and manifest without heavy writing")
    return parser.parse_args()


if __name__ == "__main__":
    build_dataset(parse_args())
