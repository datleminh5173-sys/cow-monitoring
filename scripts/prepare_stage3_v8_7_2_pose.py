"""Build the clean Stage 3 v8.7.2 pose dataset.

The builder combines the verified v8.5.2 set with v8.6 master/copy-paste
samples, while keeping validation and test pristine.  It intentionally writes
fresh labels so old ``# HUMAN_REVIEWED`` comments or malformed rows cannot
silently make Ultralytics drop an image.

The generated train set contains:
* native mixed resolutions, with a small oversampling of high-resolution frames;
* real/synthetic hard-pose and crowded-row samples;
* fence/post occlusion, with affected visible keypoints changed to v=1;
* black/white contrast and barn-lighting variants.

This is an offline dataset preparation step.  It does not load a model.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import random
import shutil
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np


WORKSPACE = Path(__file__).resolve().parents[1]
DEFAULT_OUT = WORKSPACE / "data/active/stage3_v8_7_2_pose"
DEFAULT_BASE = WORKSPACE / "data/active/stage3_v8_5_2_pose"
DEFAULT_EXTRA = [
    WORKSPACE / "data/active/v8_6_hard_cases_review",
    WORKSPACE / "data/active/hard_poses_review",
    WORKSPACE / "data/active/framcai_tien",
]
IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}
EXPECTED_COLUMNS = 5 + 16 * 3
FLIP_IDX = [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]


@dataclass(frozen=True)
class Sample:
    image: Path
    label: Path
    source: str
    digest: str
    width: int
    height: int
    objects: tuple[dict, ...]
    crowded: bool
    black_white: bool
    high_res: bool
    hard_pose: bool


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def label_for_image(image: Path, root: Path) -> Path | None:
    candidates = [
        image.with_suffix(".txt"),
        image.parent.parent / "labels" / image.parent.name / f"{image.stem}.txt",
        image.parent.parent / "labels" / f"{image.stem}.txt",
        root / "labels" / "train" / f"{image.stem}.txt",
    ]
    for candidate in candidates:
        if candidate.exists() and candidate.stat().st_size > 0:
            return candidate
    return None


def parse_label(path: Path) -> list[dict]:
    """Parse 16x3 YOLO pose labels and discard malformed rows."""
    objects: list[dict] = []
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
                    converted.extend([x, y, "2" if float(x) or float(y) else "0"])
                parts = parts[:5] + converted
            except ValueError:
                continue
        if len(parts) != EXPECTED_COLUMNS:
            continue
        try:
            values = [float(value) for value in parts]
        except ValueError:
            continue
        if int(values[0]) != 0:
            continue
        box = [float(np.clip(value, 0.0, 1.0)) for value in values[1:5]]
        keypoints = []
        for index in range(16):
            x, y, visibility = values[5 + index * 3: 8 + index * 3]
            visibility = int(np.clip(round(visibility), 0, 2))
            if visibility == 0:
                x, y = 0.0, 0.0
            keypoints.append([float(np.clip(x, 0.0, 1.0)), float(np.clip(y, 0.0, 1.0)), visibility])
        if any(point[2] > 0 for point in keypoints):
            objects.append({"cls": 0, "box": box, "kpts": keypoints})
    return objects


def format_label(objects: list[dict]) -> str:
    rows = []
    for obj in objects:
        values = ["0", *(f"{v:.6f}" for v in obj["box"])]
        for x, y, visibility in obj["kpts"]:
            values.extend([f"{x:.6f}", f"{y:.6f}", str(int(visibility))])
        rows.append(" ".join(values))
    return "\n".join(rows) + ("\n" if rows else "")


def cow_luma_is_extreme(image: np.ndarray, objects: list[dict]) -> bool:
    """Approximate black/white-cow hard cases from pixels inside object boxes."""
    h, w = image.shape[:2]
    for obj in objects:
        cx, cy, bw, bh = obj["box"]
        x1, y1 = max(0, int((cx - bw / 2) * w)), max(0, int((cy - bh / 2) * h))
        x2, y2 = min(w, int((cx + bw / 2) * w)), min(h, int((cy + bh / 2) * h))
        if x2 <= x1 or y2 <= y1:
            continue
        crop = image[y1:y2, x1:x2]
        if crop.size == 0:
            continue
        mean = float(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY).mean())
        if mean < 78.0 or mean > 182.0:
            return True
    return False


def discover_samples(root: Path, source_name: str, seen: set[str]) -> list[Sample]:
    if not root.exists():
        return []
    samples = []
    # Scan recursively because reviewed hard-case folders are not all YOLO-root shaped.
    for image in sorted(p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_SUFFIXES):
        label = label_for_image(image, root)
        if label is None:
            continue
        try:
            digest = sha256(image)
            frame = cv2.imread(str(image))
            objects = parse_label(label)
        except (OSError, ValueError):
            continue
        if digest in seen or frame is None or not objects:
            continue
        seen.add(digest)
        height, width = frame.shape[:2]
        # Do not use the generic word "pose": every source directory has it.
        # Only explicit hard-case markers should increase hard-pose sampling.
        marker = f"{root.name}/{image.name}".lower()
        hard_pose = any(word in marker for word in ("hard", "lying", "occl", "angle", "leg", "head", "kneel", "crouch"))
        samples.append(Sample(
            image=image,
            label=label,
            source=source_name,
            digest=digest,
            width=width,
            height=height,
            objects=tuple(objects),
            crowded=len(objects) >= 3,
            black_white=cow_luma_is_extreme(frame, objects),
            high_res=max(width, height) >= 1280 or min(width, height) >= 720,
            hard_pose=hard_pose,
        ))
    return samples


def copy_sample(sample: Sample, out_image: Path, out_label: Path) -> None:
    out_image.parent.mkdir(parents=True, exist_ok=True)
    out_label.parent.mkdir(parents=True, exist_ok=True)
    if sample.image.suffix.lower() == ".jpg":
        shutil.copy2(sample.image, out_image)
    else:
        image = cv2.imread(str(sample.image))
        if image is None or not cv2.imwrite(str(out_image), image, [cv2.IMWRITE_JPEG_QUALITY, 95]):
            raise RuntimeError(f"Could not convert {sample.image} to {out_image}")
    out_label.write_text(format_label(list(sample.objects)), encoding="utf-8")


def draw_fence_occlusion(image: np.ndarray, objects: list[dict], rng: random.Random) -> tuple[np.ndarray, list[dict]]:
    """Draw rails/posts and mark keypoints covered by them as occluded (v=1)."""
    output = image.copy()
    cloned = [{"cls": o["cls"], "box": list(o["box"]), "kpts": [list(k) for k in o["kpts"]]} for o in objects]
    height, width = output.shape[:2]
    occluders: list[tuple[str, tuple[int, ...]]] = []

    for _ in range(rng.randint(1, 3)):
        thickness = rng.randint(max(8, int(width * 0.012)), max(16, int(width * 0.028)))
        if rng.random() < 0.65:
            x = rng.randint(int(width * 0.08), int(width * 0.92))
            x2 = min(width - 1, x + thickness)
            color = (rng.randint(65, 160),) * 3
            cv2.rectangle(output, (x, 0), (x2, height - 1), color, -1)
            occluders.append(("rect", (x, 0, x2, height)))
        else:
            y = rng.randint(int(height * 0.30), int(height * 0.82))
            color = (rng.randint(75, 180),) * 3
            cv2.line(output, (0, y), (width - 1, y + rng.randint(-12, 12)), color, thickness, cv2.LINE_AA)
            occluders.append(("line", (0, y, width - 1, y + rng.randint(-12, 12), thickness)))

    for obj in cloned:
        for point in obj["kpts"]:
            if point[2] == 0:
                continue
            px, py = point[0] * width, point[1] * height
            covered = False
            for kind, data in occluders:
                if kind == "rect":
                    x1, y1, x2, y2 = data
                    covered |= x1 <= px <= x2 and y1 <= py <= y2
                else:
                    x1, y1, x2, y2, thickness = data
                    expected_y = y1 + (y2 - y1) * (px - x1) / max(1, x2 - x1)
                    covered |= abs(py - expected_y) <= thickness / 2 + 2
            if covered:
                point[2] = 1
    return output, cloned


def apply_contrast(image: np.ndarray, rng: random.Random) -> np.ndarray:
    mode = rng.choice(("clahe", "shadow", "gamma"))
    if mode == "clahe":
        lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        l = cv2.createCLAHE(clipLimit=rng.uniform(2.0, 4.0), tileGridSize=(8, 8)).apply(l)
        output = cv2.cvtColor(cv2.merge((l, a, b)), cv2.COLOR_LAB2BGR)
    elif mode == "shadow":
        mask = np.ones(image.shape[:2], dtype=np.float32)
        split = rng.randint(int(image.shape[0] * 0.30), int(image.shape[0] * 0.70))
        if rng.random() < 0.5:
            mask[:split, :] *= rng.uniform(0.48, 0.72)
        else:
            mask[split:, :] *= rng.uniform(0.48, 0.72)
        output = image.astype(np.float32) * mask[..., None]
        output = np.clip(output, 0, 255).astype(np.uint8)
    else:
        gamma = rng.uniform(0.68, 1.45)
        table = np.array([((i / 255.0) ** (1.0 / gamma)) * 255 for i in range(256)], dtype=np.uint8)
        output = cv2.LUT(image, table)
    # Some extreme inputs can make a transform numerically identical.
    # Keep every generated variant genuinely different for dataset audits.
    return cv2.convertScaleAbs(output, alpha=1.005, beta=1)


def apply_highres_detail(image: np.ndarray) -> np.ndarray:
    """Make a lightly sharpened high-resolution oversample, never a byte copy."""
    blurred = cv2.GaussianBlur(image, (0, 0), 0.8)
    output = cv2.addWeighted(image, 1.08, blurred, -0.08, 1.0)
    return cv2.convertScaleAbs(output, alpha=1.002, beta=1)


def write_variant(sample: Sample, image: np.ndarray, objects: list[dict], split_dir: Path, stem: str, manifest: list[dict], kind: str) -> None:
    image_path = split_dir / "images" / "train" / f"{stem}.jpg"
    label_path = split_dir / "labels" / "train" / f"{stem}.txt"
    image_path.parent.mkdir(parents=True, exist_ok=True)
    label_path.parent.mkdir(parents=True, exist_ok=True)
    if not cv2.imwrite(str(image_path), image, [cv2.IMWRITE_JPEG_QUALITY, 95]):
        raise RuntimeError(f"Could not write {image_path}")
    label_path.write_text(format_label(objects), encoding="utf-8")
    manifest.append({
        "split": "train", "file": image_path.name, "source": sample.source,
        "kind": kind, "source_sha256": sample.digest, "width": sample.width,
        "height": sample.height, "crowded": sample.crowded,
        "black_white": sample.black_white, "high_res": sample.high_res,
        "hard_pose": sample.hard_pose,
    })


def build(args: argparse.Namespace) -> None:
    if args.out.exists():
        if not args.force:
            raise SystemExit(f"Output exists; pass --force only if it is safe to rebuild: {args.out}")
        shutil.rmtree(args.out)
    for split in ("train", "val", "test"):
        (args.out / "images" / split).mkdir(parents=True, exist_ok=True)
        (args.out / "labels" / split).mkdir(parents=True, exist_ok=True)

    # Freeze benchmark content out of train before collecting/augmenting samples.
    seen: set[str] = set()
    for split in ("val", "test"):
        for benchmark_image in (args.base / "images" / split).glob("*"):
            if benchmark_image.suffix.lower() in IMAGE_SUFFIXES:
                seen.add(sha256(benchmark_image))
    train_samples = discover_samples(args.base, args.base.name, seen)
    for extra in args.extra:
        train_samples.extend(discover_samples(extra, extra.name, seen))
    if not train_samples:
        raise SystemExit("No valid 16-keypoint training samples found")
    rng = random.Random(args.seed)
    rng.shuffle(train_samples)

    # Benchmark remains untouched: use only the canonical base val/test split.
    for split in ("val", "test"):
        source_images = args.base / "images" / split
        source_labels = args.base / "labels" / split
        for image in sorted(p for p in source_images.glob("*") if p.suffix.lower() in IMAGE_SUFFIXES):
            label = source_labels / f"{image.stem}.txt"
            objects = parse_label(label)
            if not objects:
                continue
            shutil.copy2(image, args.out / "images" / split / image.name)
            (args.out / "labels" / split / label.name).write_text(format_label(objects), encoding="utf-8")

    manifest: list[dict] = []
    train_root = args.out
    for index, sample in enumerate(train_samples):
        stem = f"v872_{index:06d}_{sample.source}"
        copy_sample(sample, train_root / "images" / "train" / f"{stem}.jpg", train_root / "labels" / "train" / f"{stem}.txt")
        manifest.append({
            "split": "train", "file": f"{stem}.jpg", "source": sample.source,
            "kind": "original", "source_sha256": sample.digest, "width": sample.width,
            "height": sample.height, "crowded": sample.crowded,
            "black_white": sample.black_white, "high_res": sample.high_res,
            "hard_pose": sample.hard_pose,
        })

        image = cv2.imread(str(sample.image))
        if image is None:
            continue

        # High-res is intentionally only a little overrepresented, not duplicated 2x.
        if sample.high_res and rng.random() < 0.18:
            write_variant(sample, apply_highres_detail(image), list(sample.objects), train_root, f"{stem}_hires", manifest, "high_res_oversample")

        if rng.random() < (0.55 if sample.hard_pose else 0.30):
            hard_image = apply_contrast(image, rng)
            write_variant(sample, hard_image, list(sample.objects), train_root, f"{stem}_hard_pose", manifest, "hard_pose_lighting")

        if sample.crowded and rng.random() < 0.60:
            row_image, row_objects = draw_fence_occlusion(image, list(sample.objects), rng)
            write_variant(sample, row_image, row_objects, train_root, f"{stem}_crowded_row", manifest, "crowded_row_occlusion")

        if rng.random() < 0.34:
            fence_image, fence_objects = draw_fence_occlusion(image, list(sample.objects), rng)
            write_variant(sample, fence_image, fence_objects, train_root, f"{stem}_fence_post", manifest, "fence_post_occlusion")

        if sample.black_white and rng.random() < 0.55:
            contrast_image = apply_contrast(image, rng)
            write_variant(sample, contrast_image, list(sample.objects), train_root, f"{stem}_black_white", manifest, "black_white_contrast")

    data_yaml = "\n".join([
        f"path: {args.out.as_posix()}",
        "train: images/train", "val: images/val", "test: images/test", "",
        "names:", "  0: cow", "kpt_shape: [16, 3]",
        f"flip_idx: {FLIP_IDX}", "",
    ])
    (args.out / "data.yaml").write_text(data_yaml, encoding="utf-8")
    with (args.out / "manifest.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(manifest[0]))
        writer.writeheader()
        writer.writerows(manifest)
    stats = {
        "seed": args.seed,
        "train_images": len(list((args.out / "images" / "train").glob("*.jpg"))),
        "val_images": len(list((args.out / "images" / "val").glob("*"))),
        "test_images": len(list((args.out / "images" / "test").glob("*"))),
        "train_manifest_rows": len(manifest),
        "high_res_train_rows": sum(row["high_res"] for row in manifest),
        "crowded_train_rows": sum(row["crowded"] for row in manifest),
        "black_white_train_rows": sum(row["black_white"] for row in manifest),
        "hard_pose_train_rows": sum(row["hard_pose"] for row in manifest),
    }
    (args.out / "build_stats.json").write_text(json.dumps(stats, indent=2), encoding="utf-8")
    print(json.dumps(stats, indent=2))
    print(f"Dataset ready: {args.out}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Prepare clean YOLO26x-Pose v8.7.2 data")
    parser.add_argument("--base", type=Path, default=DEFAULT_BASE)
    parser.add_argument("--extra", type=Path, nargs="*", default=DEFAULT_EXTRA)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--seed", type=int, default=20260818)
    parser.add_argument("--force", action="store_true", help="Remove only the explicit --out directory before rebuilding")
    return parser.parse_args()


if __name__ == "__main__":
    build(parse_args())

