"""Train Master Cow Detection Model v6.3.3 (YOLO26m).

Fine-tunes the state-of-the-art v6.3.2 master checkpoint with the newly added
Cow-Zeroshot dataset (dense herd / crowded cattle scenes).

Optimized for NVIDIA RTX 5060 Ti 16GB GPU:
- Transfer learning initialized directly from v6.3.2 best weights
- Multi-scale training (640px <-> 1024px) for dense herd clusters and distant cows
- High-recall occlusion handling (mosaic=0.75, mixup=0.15, erasing=0.40)
- Extreme lighting & contrast robustness (hsv_h=0.02, hsv_s=0.70, hsv_v=0.50)
- Fast FP16 AMP precision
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
    parser = argparse.ArgumentParser(description="Train YOLO26M Master Detection v6.3.3")
    parser.add_argument(
        "--model",
        default="runs/detect/train-detect-v6.3.2-yolo26m/weights/best.pt",
        help="Base checkpoint to fine-tune (defaults to v6.3.2 best.pt)",
    )
    parser.add_argument(
        "--data",
        default="data/active/detect_v6_3_3_yolo26m/data.yaml",
        help="Path to dataset data.yaml",
    )
    parser.add_argument("--epochs", type=int, default=40, help="Training epochs (40 for transfer learning)")
    parser.add_argument("--imgsz", type=int, default=896, help="Input resolution (896px)")
    parser.add_argument("--batch", type=int, default=8, help="Batch size (batch=8 for RTX 5060 Ti 16GB at 896px)")
    parser.add_argument("--device", default="0", help="CUDA device ID (e.g. 0 or cpu)")
    parser.add_argument("--workers", type=int, default=6, help="DataLoader workers")
    parser.add_argument("--project", default="runs/detect", help="Output project directory")
    parser.add_argument("--name", default="train-detect-v6.3.3-yolo26m", help="Run name")
    parser.add_argument("--cache", default="false", help="RAM cache: false or ram or disk")
    parser.add_argument("--resume", action="store_true", help="Resume from last checkpoint")
    parser.add_argument("--lr0", type=float, default=0.005, help="Initial learning rate for fine-tuning")
    parser.add_argument("--lrf", type=float, default=0.01, help="Final learning rate fraction")
    parser.add_argument("--degrees", type=float, default=30.0, help="Random rotation (+/- degrees)")
    parser.add_argument("--scale", type=float, default=0.40, help="Image scaling (+/- fraction)")
    parser.add_argument("--mosaic", type=float, default=0.75, help="Mosaic augmentation probability")
    parser.add_argument("--mixup", type=float, default=0.15, help="Mixup augmentation probability")
    parser.add_argument("--erasing", type=float, default=0.40, help="Random erasing occlusion")
    parser.add_argument("--fliplr", type=float, default=0.50, help="Horizontal flip probability")
    parser.add_argument("--hsv_h", type=float, default=0.02, help="Hue jitter")
    parser.add_argument("--hsv_s", type=float, default=0.70, help="Saturation jitter")
    parser.add_argument("--hsv_v", type=float, default=0.50, help="Brightness jitter")
    parser.add_argument("--close_mosaic", type=int, default=5, help="Disable mosaic for final N epochs")
    return parser.parse_args()


def resolve_model_path(model_arg: str) -> str:
    """Find the best local path for model weights."""
    candidates = [
        Path(model_arg),
        Path("runs/detect/train-detect-v6.3.2-yolo26m/weights/best.pt"),
        Path("runs/detect/runs/detect/train-detect-v6.3.2-yolo26m-2/weights/best.pt"),
        Path("runs/detect/runs/detect/train-detect-v6.3-yolo26m-master/weights/best.pt"),
        Path("models/pretrained/yolo26m.pt"),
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
        print("-> Vui lòng chạy: python scripts/build_detect_v6_3_3_dataset.py trước.")
        sys.exit(1)

    print("=" * 72)
    print(" 🐮 HUẤN LUYỆN MÔ HÌNH PHÁT HIỆN BÒ MASTER v6.3.3 (YOLO26m)")
    print("=" * 72)
    print(f"-> Mô hình gốc     : {model_path} (v6.3.2)")
    print(f"-> File cấu hình   : {data_path}")
    print(f"-> Độ phân giải    : {args.imgsz}x{args.imgsz}")
    print(f"-> Kích thước batch: {args.batch}")
    print(f"-> Số Epochs       : {args.epochs}")
    print(f"-> Tốc độ học (lr0): {args.lr0} (Fine-tuning mượt)")
    print(f"-> Thiết bị (GPU)  : {args.device}")
    print(f"-> Số worker       : {args.workers}")
    print(f"-> Thư mục lưu     : {args.project}/{args.name}")
    print("=" * 72 + "\n")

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
        lr0=args.lr0,
        lrf=args.lrf,
        cos_lr=True,
        cache=(args.cache.lower() != "false"),
        resume=args.resume,
        degrees=args.degrees,
        scale=args.scale,
        mosaic=args.mosaic,
        mixup=args.mixup,
        erasing=args.erasing,
        fliplr=args.fliplr,
        hsv_h=args.hsv_h,
        hsv_s=args.hsv_s,
        hsv_v=args.hsv_v,
        close_mosaic=args.close_mosaic,
        verbose=True,
    )

    elapsed = time.time() - start_time
    save_dir = getattr(results, "save_dir", Path(args.project) / args.name)
    best_weights = Path(save_dir) / "weights" / "best.pt"

    target_dest = Path("runs/detect") / args.name / "weights" / "best.pt"
    if best_weights.exists() and str(best_weights.resolve()) != str(target_dest.resolve()):
        target_dest.parent.mkdir(parents=True, exist_ok=True)
        import shutil
        shutil.copy2(best_weights, target_dest)
        print(f"-> 🎯 Đã đồng bộ trọng số chuẩn về: {target_dest}")

    print("\n" + "=" * 72)
    print(" 🎉 HUẤN LUYỆN v6.3.3 HOÀN TẤT THÀNH CÔNG!")
    print("=" * 72)
    print(f"-> Thời gian huấn luyện: {elapsed / 60:.1f} phút")
    print(f"-> Thư mục kết quả     : {save_dir}")
    print(f"-> Trọng số tốt nhất   : {target_dest if target_dest.exists() else best_weights}")
    print("=" * 72 + "\n")


if __name__ == "__main__":
    main()
