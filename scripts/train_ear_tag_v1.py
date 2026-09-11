"""Train YOLO Cow Ear Tag Detection Model v1.

Engineered specifically for detecting small ear tags on cattle:
- High input resolution (imgsz=896 or 1024) to resolve small tags on distant cows
- Multi-scale training for scale invariance across different camera distances
- Color & contrast augmentations to handle dirty, faded, or shadowed ear tags
- Clean integration with Ultralytics YOLO26 / YOLOv8 architecture
"""

from __future__ import annotations

import argparse
import os
import site
import sys
from pathlib import Path

user_site = site.getusersitepackages()
if user_site and user_site not in sys.path:
    sys.path.insert(0, user_site)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train Ear Tag Detection Model v1")
    parser.add_argument(
        "--model",
        default="yolo26s.pt",
        help="Pretrained weights (e.g. yolo26s.pt, yolo26n.pt, yolo26m.pt, models/pretrained/yolo26s.pt)",
    )
    parser.add_argument(
        "--data",
        default="data/active/ear_tag_v1/data.yaml",
        help="Path to dataset data.yaml",
    )
    parser.add_argument("--epochs", type=int, default=100, help="Total training epochs")
    parser.add_argument("--imgsz", type=int, default=896, help="Input image size (896 or 1024 recommended for small tags)")
    parser.add_argument("--batch", type=int, default=8, help="Batch size (batch=8 for RTX 5060 Ti 16GB)")
    parser.add_argument("--device", default="0", help="CUDA device ID (e.g. 0 or cpu)")
    parser.add_argument("--workers", type=int, default=4, help="DataLoader workers")
    parser.add_argument("--project", default="runs/detect", help="Output project directory")
    parser.add_argument("--name", default="train-ear-tag-v1-yolo26s", help="Run name")
    parser.add_argument("--cache", default="false", help="RAM cache: false or ram or disk")
    parser.add_argument("--resume", action="store_true", help="Resume from last checkpoint")
    parser.add_argument("--degrees", type=float, default=15.0, help="Random rotation (+/- degrees)")
    parser.add_argument("--scale", type=float, default=0.40, help="Image scaling (+/- fraction)")
    parser.add_argument("--mosaic", type=float, default=0.80, help="Mosaic augmentation probability")
    parser.add_argument("--mixup", type=float, default=0.15, help="Mixup augmentation probability")
    parser.add_argument("--fliplr", type=float, default=0.50, help="Horizontal flip probability")
    parser.add_argument("--hsv_h", type=float, default=0.015, help="Hue jitter")
    parser.add_argument("--hsv_s", type=float, default=0.70, help="Saturation jitter")
    parser.add_argument("--hsv_v", type=float, default=0.50, help="Brightness jitter")
    return parser.parse_args()


def resolve_model_path(model_arg: str) -> str:
    """Find the best local path for model weights."""
    candidates = [
        model_arg,
        f"models/pretrained/{model_arg}",
        Path(model_arg).name,
    ]
    for c in candidates:
        if Path(c).exists():
            print(f"Found local model weights: {c}")
            return str(c)
    print(f"Using default model specification: {model_arg}")
    return model_arg


def main() -> None:
    args = parse_args()
    from ultralytics import YOLO

    model_path = resolve_model_path(args.model)
    data_path = Path(args.data).resolve().as_posix()

    if not Path(data_path).exists():
        raise SystemExit(f"Dataset config not found at: {data_path}")

    print("=" * 60)
    print(f"🚀 Training Ear Tag Detection v1")
    print(f"   Model:     {model_path}")
    print(f"   Data:      {data_path}")
    print(f"   Resolution: {args.imgsz}x{args.imgsz}")
    print(f"   Batch:     {args.batch}")
    print(f"   Epochs:    {args.epochs}")
    print(f"   Device:    {args.device}")
    print(f"   Workers:   {args.workers}")
    print(f"   Project:   {args.project}/{args.name}")
    print("=" * 60)

    model = YOLO(model_path)
    model.train(
        data=data_path,
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        device=args.device,
        workers=args.workers,
        project=args.project,
        name=args.name,
        cache=False if args.cache.lower() in ("false", "none", "0") else args.cache,
        resume=args.resume,
        degrees=args.degrees,
        scale=args.scale,
        mosaic=args.mosaic,
        mixup=args.mixup,
        fliplr=args.fliplr,
        hsv_h=args.hsv_h,
        hsv_s=args.hsv_s,
        hsv_v=args.hsv_v,
        cos_lr=True,
        close_mosaic=10,
        exist_ok=True,
        plots=True,
    )
    print("\n✅ Ear Tag Detection v1 training completed successfully!")


if __name__ == "__main__":
    main()
