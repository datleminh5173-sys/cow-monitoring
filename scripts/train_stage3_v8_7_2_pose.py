"""Fresh YOLO26x-Pose v8.7.2 training with a high-resolution second phase.

This deliberately starts a new run from yolo26x-pose.pt.  It never resumes a
v8.x optimizer/checkpoint.  Phase 2 loads phase 1's best weights with a new
optimizer, so the whole v8.7.2 experiment remains reproducible and separate.
"""

from __future__ import annotations

import argparse
from pathlib import Path

from ultralytics import YOLO


WORKSPACE = Path(__file__).resolve().parents[1]
DEFAULT_DATA = WORKSPACE / "data/active/stage3_v8_7_2_pose/data.yaml"
DEFAULT_MODEL = WORKSPACE / "yolo26x-pose.pt"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train fresh YOLO26x-Pose v8.7.2")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA)
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL)
    parser.add_argument("--device", default="0")
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--batch", type=int, default=2, help="Safe default for X at 1024/1280 on 16GB")
    parser.add_argument("--epochs", type=int, default=100)
    parser.add_argument("--highres-epochs", type=int, default=30)
    parser.add_argument("--imgsz", type=int, default=1024)
    parser.add_argument("--highres-imgsz", type=int, default=1280)
    parser.add_argument("--name", default="train-stage3-v8.7.2-yolo26x-pose-fresh")
    parser.add_argument("--smoke", action="store_true", help="Run one epoch of each phase")
    return parser.parse_args()


def train(args: argparse.Namespace) -> None:
    if not args.data.exists():
        raise SystemExit(f"Missing data.yaml: {args.data}. Run prepare_stage3_v8_7_2_pose.py first.")
    if not args.model.exists():
        raise SystemExit(f"Missing YOLO26x pose weights: {args.model}")

    phase1_epochs = 1 if args.smoke else args.epochs
    phase2_epochs = 1 if args.smoke else args.highres_epochs
    print("Starting a fresh v8.7.2 run from yolo26x-pose.pt; resume is disabled.")

    phase1 = YOLO(str(args.model))
    phase1.train(
        data=str(args.data), project=str(WORKSPACE / "runs/pose"), name=args.name,
        exist_ok=False, device=args.device, workers=args.workers, cache=False,
        epochs=phase1_epochs, imgsz=args.imgsz, batch=args.batch,
        optimizer="AdamW", lr0=0.0015, lrf=0.03, cos_lr=True, warmup_epochs=3.0,
        pose=15.0, kobj=1.5, box=7.5, cls=0.5,
        degrees=15.0, translate=0.10, scale=0.40, perspective=0.0005,
        fliplr=0.5, flipud=0.0, hsv_h=0.015, hsv_s=0.45, hsv_v=0.40,
        mosaic=0.20, mixup=0.0, close_mosaic=15, multi_scale=True,
        amp=True, val=True, plots=True, save=True, save_period=5, patience=25,
    )

    best = WORKSPACE / "runs/pose" / args.name / "weights/best.pt"
    if not best.exists():
        raise SystemExit(f"Phase 1 did not produce best.pt: {best}")

    phase2 = YOLO(str(best))
    phase2.train(
        data=str(args.data), project=str(WORKSPACE / "runs/pose"),
        name=f"{args.name}-highres", exist_ok=False, device=args.device,
        workers=args.workers, cache=False, epochs=phase2_epochs,
        imgsz=args.highres_imgsz, batch=max(1, args.batch // 2),
        optimizer="AdamW", lr0=0.0005, lrf=0.05, cos_lr=True, warmup_epochs=1.0,
        pose=15.0, kobj=1.5, box=7.5, cls=0.5,
        degrees=8.0, translate=0.06, scale=0.20, perspective=0.0,
        fliplr=0.5, flipud=0.0, hsv_h=0.01, hsv_s=0.30, hsv_v=0.25,
        mosaic=0.0, mixup=0.0, multi_scale=False,
        amp=True, val=True, plots=True, save=True, save_period=5, patience=12,
    )
    print(f"Done. High-resolution checkpoint: {WORKSPACE / 'runs/pose' / (args.name + '-highres') / 'weights/best.pt'}")


if __name__ == "__main__":
    train(parse_args())

