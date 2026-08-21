"""Fine-tune YOLO26L-Pose v8.5.2 in hard-case and detail phases."""

from __future__ import annotations

import argparse
from pathlib import Path

from ultralytics import YOLO


WORKSPACE = Path(__file__).resolve().parents[1]
DEFAULT_DATA = WORKSPACE / "data/active/stage3_v8_5_2_pose/data.yaml"
V8_5_BEST = (
    WORKSPACE
    / "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt"
)
HARD_BEST = (
    WORKSPACE
    / "runs/pose/train-stage3-v8.5.2-yolo26l-pose-hard/weights/best.pt"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--phase", choices=("hard", "detail"), required=True)
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA)
    parser.add_argument("--model", type=Path, default=None)
    parser.add_argument("--device", default="0")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--batch", type=int, default=None)
    parser.add_argument("--epochs", type=int, default=None)
    parser.add_argument("--name", default=None)
    return parser.parse_args()


def require_file(path: Path, description: str) -> Path:
    resolved = path.resolve()
    if not resolved.is_file():
        raise SystemExit(f"Missing {description}: {resolved}")
    return resolved


def main() -> None:
    args = parse_args()
    data = require_file(args.data, "v8.5.2 data.yaml")

    if args.phase == "hard":
        default_model = V8_5_BEST
        settings = {
            "epochs": args.epochs or 80,
            "imgsz": 1024,
            "batch": args.batch or 8,
            "name": args.name or "train-stage3-v8.5.2-yolo26l-pose-hard",
            "lr0": 0.0015,
            "lrf": 0.05,
            "degrees": 15.0,
            "translate": 0.10,
            "scale": 0.35,
            "perspective": 0.0005,
            "mosaic": 0.25,
            "mixup": 0.0,
            "close_mosaic": 20,
        }
    else:
        default_model = HARD_BEST
        settings = {
            "epochs": args.epochs or 35,
            "imgsz": 1280,
            "batch": args.batch or 4,
            "name": args.name or "train-stage3-v8.5.2-yolo26l-pose-detail-1280",
            "lr0": 0.0005,
            "lrf": 0.10,
            "degrees": 8.0,
            "translate": 0.05,
            "scale": 0.20,
            "perspective": 0.0002,
            "mosaic": 0.0,
            "mixup": 0.0,
            "close_mosaic": 0,
        }

    model_path = require_file(args.model or default_model, "starting checkpoint")
    print(f"Phase: {args.phase}")
    print(f"Data: {data}")
    print(f"Starting checkpoint: {model_path}")

    model = YOLO(str(model_path))
    model.train(
        data=str(data),
        device=args.device,
        workers=args.workers,
        project=str(WORKSPACE / "runs/pose"),
        exist_ok=True,
        cache=False,  # Tắt cache RAM/disk để tránh tràn 32GB RAM hệ thống
        patience=30,
        seed=42,
        deterministic=True,
        single_cls=True,
        optimizer="AdamW",
        cos_lr=True,
        warmup_epochs=3.0,
        pose=15.0,
        kobj=1.5,
        box=7.5,
        cls=0.5,
        fliplr=0.5,
        flipud=0.0,
        hsv_h=0.015,
        hsv_s=0.5,
        hsv_v=0.4,
        multi_scale=False,
        amp=True,
        val=True,
        plots=True,
        save=True,
        save_period=5,
        **settings,
    )


if __name__ == "__main__":
    main()

