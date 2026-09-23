"""Train YOLO Cow Behavior Detection Model v1 (Stage 4).

Engineered specifically for detecting and classifying 3 core cattle behaviors:
  0: grazing (Bò ăn cỏ / cúi ăn máng)
  1: standing (Bò đang đứng)
  2: lying (Bò đang nằm nghỉ / nhai lại)

Optimized for NVIDIA RTX 5060 Ti 16GB GPU with FP16 training, multi-scale augmentations,
and clean Ultralytics YOLO26 architecture.
"""

from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import argparse
import os
import site
import time
from pathlib import Path

user_site = site.getusersitepackages()
if user_site and user_site not in sys.path:
    sys.path.insert(0, user_site)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train Cow Behavior Detection Model v1")
    parser.add_argument(
        "--model",
        default="yolo26s.pt",
        help="Pretrained weights (e.g. yolo26s.pt, yolo26m.pt, runs/detect/.../best.pt)",
    )
    parser.add_argument(
        "--data",
        default="data/active/stage4_behavior_v1/data.yaml",
        help="Path to behavior dataset data.yaml",
    )
    parser.add_argument("--epochs", type=int, default=100, help="Total training epochs")
    parser.add_argument("--imgsz", type=int, default=896, help="Input resolution (896 or 1024)")
    parser.add_argument("--batch", type=int, default=16, help="Batch size (batch=16 for RTX 5060 Ti 16GB)")
    parser.add_argument("--device", default="0", help="CUDA device ID (e.g. 0 or cpu)")
    parser.add_argument("--workers", type=int, default=6, help="DataLoader workers")
    parser.add_argument("--project", default="runs/behavior", help="Output project directory")
    parser.add_argument("--name", default="train-cow-behavior-v1-yolo26s", help="Run name")
    parser.add_argument("--cache", default="false", help="RAM cache: false or ram or disk")
    parser.add_argument("--resume", action="store_true", help="Resume from last checkpoint")
    parser.add_argument("--degrees", type=float, default=10.0, help="Random rotation (+/- degrees)")
    parser.add_argument("--scale", type=float, default=0.35, help="Image scaling (+/- fraction)")
    parser.add_argument("--mosaic", type=float, default=0.70, help="Mosaic augmentation probability")
    parser.add_argument("--mixup", type=float, default=0.15, help="Mixup augmentation probability")
    parser.add_argument("--fliplr", type=float, default=0.50, help="Horizontal flip probability")
    parser.add_argument("--hsv_h", type=float, default=0.015, help="Hue jitter")
    parser.add_argument("--hsv_s", type=float, default=0.60, help="Saturation jitter")
    parser.add_argument("--hsv_v", type=float, default=0.40, help="Brightness jitter")
    return parser.parse_args()


def resolve_model_path(model_arg: str) -> str:
    """Find the best local path for model weights."""
    candidates = [
        Path(model_arg),
        Path("models/pretrained") / model_arg,
        Path("runs/detect/runs/detect/train-detect-v6.3-yolo26m-master/weights/best.pt"),
        Path("yolo26s.pt"),
        Path("yolo26m.pt"),
    ]
    for c in candidates:
        if c.exists():
            return str(c.resolve())
    return model_arg


def main() -> None:
    args = parse_args()
    from ultralytics import YOLO

    model_path = resolve_model_path(args.model)
    data_path = Path(args.data).resolve()

    if not data_path.exists():
        print(f"❌ [LỖI] File data.yaml không tồn tại: {data_path}")
        print("-> Vui lòng chạy: python scripts/build_behavior_v1_dataset.py trước.")
        sys.exit(1)

    print("=======================================================================")
    print(" 🐮 HUẤN LUYỆN MÔ HÌNH NHẬN DIỆN HÀNH VI BÒ (STAGE 4 BEHAVIOR v1)")
    print("=======================================================================")
    print(f"-> Mô hình gốc : {model_path}")
    print(f"-> File cấu hình : {data_path}")
    print(f"-> Độ phân giải : {args.imgsz}x{args.imgsz}")
    print(f"-> Kích thước batch: {args.batch}")
    print(f"-> Số Epochs    : {args.epochs}")
    print(f"-> Thiết bị (GPU): {args.device}")
    print(f"-> Số luồng worker: {args.workers}")
    print(f"-> Thư mục lưu  : {args.project}/{args.name}")
    print("=======================================================================\n")

    model = YOLO(model_path)

    start_time = time.time()
    results = model.train(
        data=str(data_path),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        device=args.device,
        workers=args.workers,
        project=args.project,
        name=args.name,
        cache=(args.cache.lower() != "false"),
        resume=args.resume,
        degrees=args.degrees,
        scale=args.scale,
        mosaic=args.mosaic,
        mixup=args.mixup,
        fliplr=args.fliplr,
        hsv_h=args.hsv_h,
        hsv_s=args.hsv_s,
        hsv_v=args.hsv_v,
        patience=15,
        save=True,
        plots=True,
        verbose=True,
    )

    elapsed = time.time() - start_time
    save_dir = getattr(results, "save_dir", Path(args.project) / args.name)
    best_weights = Path(save_dir) / "weights" / "best.pt"

    target_dest = Path("runs/behavior") / args.name / "weights" / "best.pt"
    if best_weights.exists() and str(best_weights.resolve()) != str(target_dest.resolve()):
        target_dest.parent.mkdir(parents=True, exist_ok=True)
        import shutil
        shutil.copy2(best_weights, target_dest)
        print(f"-> 🎯 Đã đồng bộ trọng số chuẩn về: {target_dest}")

    stage4_dest = Path("models/stage4/behavior_best.pt")
    if best_weights.exists():
        stage4_dest.parent.mkdir(parents=True, exist_ok=True)
        import shutil
        shutil.copy2(best_weights, stage4_dest)
        print(f"-> 🎯 Đã đồng bộ vào ModelManager: {stage4_dest}")

    print("\n" + "=" * 71)
    print(" 🎉 HUẤN LUYỆN HOÀN TẤT THÀNH CÔNG!")
    print("=" * 71)
    print(f"-> Thời gian huấn luyện: {elapsed / 60:.1f} phút")
    print(f"-> Thư mục kết quả     : {save_dir}")
    print(f"-> Trọng số tốt nhất   : {target_dest if target_dest.exists() else best_weights}")
    print("=======================================================================\n")


if __name__ == "__main__":
    main()
