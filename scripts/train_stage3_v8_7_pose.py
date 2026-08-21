"""Stage 3 v8.7 Training Script:
Ultra X-Large YOLO26x Pose Master Engine (1024px High-Res Multi-Scale).
Configured for NVIDIA RTX 5060 Ti 16GB with zero RAM leakage (cache=False).
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parent.parent
DEFAULT_DATA = WORKSPACE / "data" / "active" / "stage3_v8_7_pose" / "data.yaml"
DEFAULT_MODEL = WORKSPACE / "yolo26x-pose.pt"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train YOLO26x Pose Stage 3 v8.7 Master Engine")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA, help="Path to data.yaml")
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL, help="Base model weights (yolo26x-pose.pt)")
    parser.add_argument("--device", default="0", help="CUDA device index")
    parser.add_argument("--workers", type=int, default=6, help="DataLoader workers")
    parser.add_argument("--batch", type=int, default=4, help="Batch size (4 an toàn cho dải 600-1024px trên 16GB VRAM)")
    parser.add_argument("--epochs", type=int, default=100, help="Total training epochs")
    parser.add_argument("--imgsz", type=int, default=800, help="Base training resolution (dao động 600px - 1024px)")
    parser.add_argument("--name", default="train-stage3-v8.7-yolo26x-pose-master", help="Run name")
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    if not args.data.exists():
        raise SystemExit(f"❌ Missing dataset configuration file: {args.data}")

    model_target = args.model
    if not model_target.exists():
        # Fallback to local or default yolo26x-pose.pt
        model_target = WORKSPACE / "yolo26x-pose.pt"
        if not model_target.exists():
            model_target = Path("yolo26x-pose.pt")

    print("=" * 75)
    print("🚀 [STAGE 3 v8.7] KHỞI ĐỘNG HUẤN LUYỆN YOLO26x POSE (MULTI-SCALE 600px - 1024px)")
    print("=" * 75)
    print(f"📦 Mô hình khởi đầu:  {model_target}")
    print(f"📊 Tập dữ liệu:        {args.data}")
    print(f"🖼️ Dải độ phân giải:   608px ➔ 1024px (Tự động biến thiên)")
    print(f"⚡ Batch size:          {args.batch}")
    print(f"⏱️ Tổng Epochs:        {args.epochs}")
    print(f"💻 Thiết bị:           GPU cuda:{args.device}")
    print(f"🛡️ Cơ chế RAM:         cache=False (An toàn chống tràn RAM)")
    print("=" * 75)

    model = YOLO(str(model_target))
    model.train(
        data=str(args.data),
        device=args.device,
        workers=args.workers,
        project=str(WORKSPACE / "runs/pose"),
        name=args.name,
        exist_ok=True,
        cache=False,           # Đọc thẳng từ SSD NVMe chống tràn 32GB RAM
        epochs=args.epochs,
        imgsz=args.imgsz,      # Base 800px
        batch=args.batch,
        optimizer="AdamW",
        lr0=0.0015,
        lrf=0.03,
        cos_lr=True,
        warmup_epochs=3.0,
        pose=15.0,             # Trọng số ưu tiên khớp xương cực cao
        kobj=1.5,              # Trọng số tin cậy từng khớp
        box=7.5,               # Trọng số hộp thân
        cls=0.5,
        degrees=12.0,          # Xoay tự nhiên ±12°
        translate=0.10,
        scale=0.35,
        perspective=0.0,       # Tắt méo 3D nhân tạo để giữ nguyên dáng giải phẫu
        fliplr=0.5,
        flipud=0.0,
        hsv_h=0.015,
        hsv_s=0.4,
        hsv_v=0.4,
        mosaic=0.20,
        mixup=0.0,             # Tắt mixup ghép ảnh ảo
        close_mosaic=15,       # Tắt mosaic ở 15 epochs cuối để làm mịn các khớp
        multi_scale=0.28,      # Dải biến thiên chuẩn xác: 800 * (1 ± 0.28) = 576px đến 1024px Max!
        amp=True,              # Tăng tốc FP16 Tensor Cores
        val=True,
        plots=True,
        save=True,
        save_period=5,
        patience=35,
    )


if __name__ == "__main__":
    main()

