"""Audit YOLO datasets for non-cow animals with an independent COCO model.

This script is deliberately read-only.  It writes a JSON report and never
changes images or labels, so every detection can be reviewed before curation.
"""

from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path

from ultralytics import YOLO


IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tif", ".tiff"}
NON_COW_ANIMALS = {
    "bird",
    "cat",
    "dog",
    "horse",
    "sheep",
    "elephant",
    "bear",
    "zebra",
    "giraffe",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("roots", nargs="+", type=Path, help="YOLO dataset roots")
    parser.add_argument("--model", type=Path, default=Path("models/pretrained/yolo26m.pt"))
    parser.add_argument("--output", type=Path, default=Path("data/non_cow_audit.json"))
    parser.add_argument("--conf", type=float, default=0.20)
    parser.add_argument("--imgsz", type=int, default=960)
    parser.add_argument("--device", default="0")
    return parser.parse_args()


def find_images(root: Path) -> list[Path]:
    return sorted(
        path
        for path in root.rglob("*")
        if path.is_file() and path.suffix.lower() in IMAGE_SUFFIXES and "images" in path.parts
    )


def main() -> None:
    args = parse_args()
    roots = [root.resolve() for root in args.roots]
    missing = [str(root) for root in roots if not root.is_dir()]
    if missing:
        raise SystemExit(f"Missing dataset roots: {missing}")

    images: list[tuple[Path, Path]] = []
    for root in roots:
        images.extend((root, path) for path in find_images(root))

    model = YOLO(str(args.model))
    names = model.names
    animal_ids = [class_id for class_id, name in names.items() if name in NON_COW_ANIMALS]
    flags: list[dict] = []
    species_counts: Counter[str] = Counter()
    cow_image_count = 0

    wanted_ids = animal_ids + [class_id for class_id, name in names.items() if name == "cow"]
    batch_size = 8
    for offset in range(0, len(images), batch_size):
        batch = images[offset : offset + batch_size]
        predictions = model.predict(
            source=[str(path) for _, path in batch],
            conf=args.conf,
            imgsz=args.imgsz,
            device=args.device,
            classes=wanted_ids,
            stream=False,
            verbose=False,
        )
        for (root, image_path), result in zip(batch, predictions, strict=True):
            detections: list[dict] = []
            has_cow = False
            if result.boxes is not None:
                for class_id, confidence, xyxy in zip(
                    result.boxes.cls.tolist(),
                    result.boxes.conf.tolist(),
                    result.boxes.xyxy.tolist(),
                    strict=True,
                ):
                    name = names[int(class_id)]
                    if name == "cow":
                        has_cow = True
                    elif name in NON_COW_ANIMALS:
                        species_counts[name] += 1
                        detections.append(
                            {
                                "class": name,
                                "confidence": round(float(confidence), 5),
                                "xyxy": [round(float(value), 2) for value in xyxy],
                            }
                        )
            if has_cow:
                cow_image_count += 1
            if detections:
                flags.append(
                    {
                        "dataset": str(root),
                        "image": str(image_path),
                        "relative_image": image_path.relative_to(root).as_posix(),
                        "detections": detections,
                    }
                )

    report = {
        "model": str(args.model),
        "confidence_threshold": args.conf,
        "image_size": args.imgsz,
        "dataset_roots": [str(root) for root in roots],
        "images_scanned": len(images),
        "images_with_cow_detection": cow_image_count,
        "flagged_images": len(flags),
        "non_cow_detection_counts": dict(sorted(species_counts.items())),
        "flags": flags,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({key: value for key, value in report.items() if key != "flags"}, indent=2))


if __name__ == "__main__":
    main()

