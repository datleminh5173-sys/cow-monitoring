"""Create a conservative cow16 candidate set from downloaded cattle images."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path

import cv2
import imagehash
import numpy as np
from PIL import Image
from ultralytics import YOLO

from build_verified_cow16_video_source import is_near_duplicate, load_active_hashes


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--active-root", type=Path, default=Path("data/active/stage3_expanded/images"))
    parser.add_argument("--weights", type=Path, default=Path("runs/pose/runs/pose/train-cow16-full-rtx4050-v2/weights/best.pt"))
    parser.add_argument("--pattern", default="*.jpg", help="Recursive image filename pattern under --input")
    parser.add_argument("--source-name", default="local cattle image source", help="Source label recorded in manifest")
    args = parser.parse_args()

    if args.output.exists():
        resolved, workspace = args.output.resolve(), Path.cwd().resolve()
        if workspace not in resolved.parents:
            raise RuntimeError(f"Refusing to replace output outside workspace: {resolved}")
        shutil.rmtree(resolved)
    image_dir, label_dir = args.output / "images", args.output / "labels"
    image_dir.mkdir(parents=True)
    label_dir.mkdir(parents=True)

    active_hashes = load_active_hashes(args.active_root)
    output_hashes: list[imagehash.ImageHash] = []
    model = YOLO(str(args.weights))
    accepted: list[dict] = []
    rejected_duplicates = 0
    seen_content: set[str] = set()

    paths = sorted(args.input.rglob(args.pattern))
    for path in paths:
        content_sha = hashlib.sha256(path.read_bytes()).hexdigest()
        if content_sha in seen_content:
            rejected_duplicates += 1
            continue
        seen_content.add(content_sha)
        try:
            with Image.open(path) as pil:
                rgb = pil.convert("RGB")
                source_hash = imagehash.phash(rgb)
        except Exception:
            continue
        if is_near_duplicate(source_hash, active_hashes, 4) or is_near_duplicate(source_hash, output_hashes, 4):
            rejected_duplicates += 1
            continue
        frame = cv2.imread(str(path))
        if frame is None:
            continue
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        if sharpness < 55:
            continue
        result = model.predict(frame, imgsz=960, conf=0.55, iou=0.6, device=0, verbose=False)[0]
        if result.boxes is None or result.keypoints is None or len(result.boxes) != 1:
            continue
        box_conf = float(result.boxes.conf[0].cpu())
        box = result.boxes.xywhn[0].cpu().numpy()
        kxy = result.keypoints.xyn[0].cpu().numpy()
        kconf = result.keypoints.conf[0].cpu().numpy()
        visible = kconf >= 0.60
        if box_conf < 0.82 or float(box[2] * box[3]) < 0.12 or int(visible.sum()) < 14 or float(kconf[visible].mean()) < 0.80:
            continue
        if np.any(kxy < 0) or np.any(kxy > 1) or not np.isfinite(kxy).all():
            continue
        output_hashes.append(source_hash)
        digest = content_sha[:12]
        stem = f"cow16web_candidate_{path.parent.name}_{path.stem}_{digest}"
        out_image, out_label = image_dir / f"{stem}.jpg", label_dir / f"{stem}.txt"
        shutil.copy2(path, out_image)
        values = ["0", *(f"{float(v):.6f}" for v in box)]
        for (x, y), conf in zip(kxy, kconf):
            if conf < 0.35:
                values.extend(("0.000000", "0.000000", "0"))
            else:
                values.extend((f"{float(x):.6f}", f"{float(y):.6f}", "2"))
        out_label.write_text(" ".join(values) + "\n", encoding="utf-8")
        accepted.append(
            {
                "file": out_image.name,
                "source_file": str(path.relative_to(args.input)),
                "sha256": content_sha,
                "phash": str(source_hash),
                "sharpness": round(sharpness, 3),
                "box_conf": round(box_conf, 6),
                "visible_keypoints_ge_060": int(visible.sum()),
                "mean_visible_keypoint_conf": round(float(kconf[visible].mean()), 6),
                "review_status": "pending_visual_review",
            }
        )

    manifest = {
        "source": args.source_name,
        "schema": "cow16 [16,3] in project canonical order",
        "input_files_considered": len(paths),
        "unique_content_considered": len(seen_content),
        "rejected_duplicate_or_near_duplicate": rejected_duplicates,
        "accepted_before_visual_review": len(accepted),
        "items": accepted,
    }
    (args.output / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in manifest.items() if k != "items"}, indent=2))


if __name__ == "__main__":
    main()

