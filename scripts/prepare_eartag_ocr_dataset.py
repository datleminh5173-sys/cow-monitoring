import os
import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import glob
import json
import random
import cv2
import numpy as np
from pathlib import Path

def progress_iter(iterable, desc="Processing", step=500):
    total = len(iterable)
    print(f"🔄 {desc}: 0/{total}...")
    for i, x in enumerate(iterable):
        if (i + 1) % step == 0 or (i + 1) == total:
            print(f"   -> {desc}: {i + 1}/{total} ({(i + 1) / total * 100:.1f}%)")
        yield x


def order_quad_points(pts: np.ndarray) -> np.ndarray:
    """Orders 4 points as: top-left, top-right, bottom-right, bottom-left."""
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]      # Top-left has smallest sum
    rect[2] = pts[np.argmax(s)]      # Bottom-right has largest sum

    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]   # Top-right has smallest diff
    rect[3] = pts[np.argmax(diff)]   # Bottom-left has largest diff
    return rect


def crop_quad_perspective(img: np.ndarray, pts: np.ndarray) -> np.ndarray | None:
    """Straightens a quadrilateral text region using perspective warp."""
    try:
        rect = order_quad_points(pts)
        (tl, tr, br, bl) = rect

        width_a = np.linalg.norm(br - bl)
        width_b = np.linalg.norm(tr - tl)
        max_w = max(int(max(width_a, width_b)), 16)

        height_a = np.linalg.norm(tr - br)
        height_b = np.linalg.norm(tl - bl)
        max_h = max(int(max(height_a, height_b)), 16)

        dst = np.array([
            [0, 0],
            [max_w - 1, 0],
            [max_w - 1, max_h - 1],
            [0, max_h - 1]
        ], dtype="float32")

        M = cv2.getPerspectiveTransform(rect, dst)
        warped = cv2.warpPerspective(img, M, (max_w, max_h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return warped
    except Exception:
        # Fallback to standard bounding box crop
        try:
            x_min = max(0, int(np.min(pts[:, 0])))
            y_min = max(0, int(np.min(pts[:, 1])))
            x_max = min(img.shape[1], int(np.max(pts[:, 0])))
            y_max = min(img.shape[0], int(np.max(pts[:, 1])))
            if x_max > x_min + 4 and y_max > y_min + 4:
                return img[y_min:y_max, x_min:x_max]
        except Exception:
            pass
    return None


def main():
    root = Path(__file__).resolve().parent.parent
    img_dir = root / "data/sources/ear_tag/recognition_dataset/Cow eartag recognition dataset/Image"
    lbl_dir = root / "data/sources/ear_tag/recognition_dataset/Cow eartag recognition dataset/Labels"

    out_dir = root / "data/processed/eartag_ocr"
    train_img_dir = out_dir / "images/train"
    val_img_dir = out_dir / "images/val"

    train_img_dir.mkdir(parents=True, exist_ok=True)
    val_img_dir.mkdir(parents=True, exist_ok=True)

    lbl_files = sorted(glob.glob(str(lbl_dir / "*.txt")))
    print(f"📂 Found {len(lbl_files)} label files.")

    all_samples = []
    vocab = set()

    for p in progress_iter(lbl_files, desc="Parsing annotations", step=500):
        stem = Path(p).stem
        if stem.startswith("gt_"):
            img_name = stem[3:] + ".jpg"
        else:
            img_name = stem + ".jpg"

        img_path = img_dir / img_name
        if not img_path.exists():
            # Try png / other extensions
            matches = list(img_dir.glob(f"{Path(img_name).stem}.*"))
            if matches:
                img_path = matches[0]
            else:
                continue

        with open(p, "r", encoding="utf-8", errors="ignore") as f:
            lines = [l.strip() for l in f if l.strip()]

        if not lines:
            continue

        im = None  # Lazy load

        for box_idx, line in enumerate(lines):
            parts = line.split(",")
            if len(parts) < 9:
                continue
            try:
                pts = np.array([float(x) for x in parts[:8]], dtype="float32").reshape(4, 2)
            except Exception:
                continue

            text = ",".join(parts[8:]).strip()
            if not text:
                continue

            # Load image on demand
            if im is None:
                im = cv2.imread(str(img_path))
                if im is None:
                    break

            crop = crop_quad_perspective(im, pts)
            if crop is None or crop.shape[0] < 8 or crop.shape[1] < 8:
                continue

            for ch in text:
                vocab.add(ch)

            all_samples.append({
                "crop": crop,
                "text": text,
                "src_img": img_name,
                "box_idx": box_idx
            })

    print(f"\n📊 Total valid text crops: {len(all_samples)}")
    vocab_list = sorted(list(vocab))
    print(f"🔤 Vocabulary ({len(vocab_list)} chars): {vocab_list}")

    # Shuffle with deterministic seed
    random.seed(42)
    random.shuffle(all_samples)

    split_idx = int(len(all_samples) * 0.85)
    train_samples = all_samples[:split_idx]
    val_samples = all_samples[split_idx:]

    print(f"✂️ Train split: {len(train_samples)} | Val split: {len(val_samples)}")

    train_lines = []
    val_lines = []

    for idx, sample in enumerate(progress_iter(train_samples, desc="Writing train crops", step=1000)):
        filename = f"train_{idx:05d}.jpg"
        target_path = train_img_dir / filename
        cv2.imwrite(str(target_path), sample["crop"], [cv2.IMWRITE_JPEG_QUALITY, 95])
        train_lines.append(f"train/{filename}\t{sample['text']}\n")

    for idx, sample in enumerate(progress_iter(val_samples, desc="Writing val crops", step=250)):
        filename = f"val_{idx:05d}.jpg"
        target_path = val_img_dir / filename
        cv2.imwrite(str(target_path), sample["crop"], [cv2.IMWRITE_JPEG_QUALITY, 95])
        val_lines.append(f"val/{filename}\t{sample['text']}\n")

    with open(out_dir / "labels_train.txt", "w", encoding="utf-8") as f:
        f.writelines(train_lines)

    with open(out_dir / "labels_val.txt", "w", encoding="utf-8") as f:
        f.writelines(val_lines)

    # Save vocab dictionary (0 is reserved for CTC blank)
    char_to_idx = {ch: i + 1 for i, ch in enumerate(vocab_list)}
    idx_to_char = {i + 1: ch for i, ch in enumerate(vocab_list)}
    vocab_meta = {
        "blank_idx": 0,
        "vocab_size": len(vocab_list) + 1,  # +1 for CTC blank
        "characters": vocab_list,
        "char_to_idx": char_to_idx,
        "idx_to_char": idx_to_char
    }

    with open(out_dir / "vocab.json", "w", encoding="utf-8") as f:
        json.dump(vocab_meta, f, ensure_ascii=False, indent=2)

    print("\n✅ DATASET PREPARATION COMPLETE!")
    print(f"📁 Output folder: {out_dir}")
    print(f"📝 Labels: {out_dir / 'labels_train.txt'} ({len(train_lines)} lines)")
    print(f"📝 Labels: {out_dir / 'labels_val.txt'} ({len(val_lines)} lines)")
    print(f"🔤 Vocab: {out_dir / 'vocab.json'}")


if __name__ == "__main__":
    main()
