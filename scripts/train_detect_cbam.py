"""Train Master Cow Detection Model with CBAM (Convolutional Block Attention Module).

Combines YOLO26 multi-scale backbone with CBAM attention mechanisms:
1. Deep Bottleneck CBAM: Refines deep semantic representation after SPPF.
2. Multi-scale Head CBAM: Enhances feature pyramid levels (P3, P4, P5) to delineate
   touching cattle, heavy rail/feeder occlusions, and severe lighting variations.
"""

from __future__ import annotations

import argparse
import os
import shutil
import site
import sys
import time
from pathlib import Path

# Add site-packages & project root to sys.path
user_site = site.getusersitepackages()
if user_site and user_site not in sys.path:
    sys.path.insert(0, user_site)

project_root = Path(__file__).resolve().parent.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

from src.models.cbam import register_cbam


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train YOLO26-CBAM Cow Detection")
    parser.add_argument(
        "--cfg",
        default="configs/detection/yolo26-cbam.yaml",
        help="Path to model architecture YAML",
    )
    parser.add_argument(
        "--weights",
        default="models/detect/yolo26m-detect-v6.3.3.pt",
        help="Base checkpoint to transfer pretrained weights from",
    )
    parser.add_argument(
        "--data",
        default="data/active/detect_v6_4_yolo26m/data.yaml",
        help="Path to dataset data.yaml",
    )
    parser.add_argument("--epochs", type=int, default=45, help="Training epochs")
    parser.add_argument("--imgsz", type=int, default=1024, help="Input resolution (1024px)")
    parser.add_argument("--batch", type=int, default=6, help="Batch size (batch=6 for RTX 5060 Ti 16GB)")
    parser.add_argument("--device", default="0", help="CUDA device ID (e.g. 0 or cpu)")
    parser.add_argument("--workers", type=int, default=4, help="DataLoader workers")
    parser.add_argument("--project", default="runs/detect", help="Output project directory")
    parser.add_argument("--name", default="train-detect-yolo26m-cbam", help="Run name")
    parser.add_argument("--smoke", action="store_true", help="Smoke test mode (1 epoch, batch=2)")
    return parser.parse_args()


def resolve_weights(weights_arg: str) -> str | None:
    """Find local pretrained checkpoint if available."""
    candidates = [
        Path(weights_arg),
        Path("models/detect/yolo26m-detect-v6.3.3.pt"),
        Path("models/detect/yolo26m-detect-v6.3.2.pt"),
        Path("yolo26n.pt"),
    ]
    for c in candidates:
        if c.exists() and c.is_file():
            return str(c.resolve())
    return None


def main() -> None:
    args = parse_args()
    register_cbam()
    from ultralytics import YOLO

    cfg_path = Path(args.cfg).resolve()
    if not cfg_path.exists():
        print(f"[ERROR] Architecture config not found: {cfg_path}")
        sys.exit(1)

    data_path = Path(args.data).resolve()
    if not data_path.exists():
        fallback_data = Path("configs/detection/dataset.yaml").resolve()
        if fallback_data.exists():
            data_path = fallback_data
        else:
            print(f"[ERROR] Dataset config not found: {data_path}")
            sys.exit(1)

    epochs = 1 if args.smoke else args.epochs
    batch = 2 if args.smoke else args.batch
    weights_path = resolve_weights(args.weights)

    print("=" * 76)
    print(" HUẤN LUYỆN MÔ HÌNH PHÁT HIỆN BÒ YOLO26 + CBAM ATTENTION")
    print("=" * 76)
    print(f"-> Kiến trúc Model    : {cfg_path}")
    print(f"-> Pretrained Weights : {weights_path if weights_path else 'None (Train from scratch)'}")
    print(f"-> File dữ liệu       : {data_path}")
    print(f"-> Độ phân giải       : {args.imgsz}x{args.imgsz}")
    print(f"-> Kích thước batch   : {batch}")
    print(f"-> Số Epochs          : {epochs} {'[SMOKE TEST]' if args.smoke else ''}")
    print(f"-> Thiết bị (Device)  : {args.device}")
    print(f"-> Thư mục lưu        : {args.project}/{args.name}")
    print("=" * 76 + "\n")

    # Build YOLO model with CBAM architecture
    model = YOLO(str(cfg_path))

    # Transfer compatible weights if available
    if weights_path:
        print(f"[*] Đang nạp transfer learning weights từ: {weights_path}")
        try:
            model.load(weights_path)
            print("[+] Nạp pretrained weights thành công (các layer tương thích)!")
        except Exception as e:
            print(f"[!] Chú ý nạp weights: {e} -> Khởi tạo ngẫu nhiên cho layer CBAM mới.")

    # Execute training
    start_time = time.time()
    results = model.train(
        data=str(data_path),
        epochs=epochs,
        imgsz=args.imgsz,
        batch=batch,
        device=args.device,
        workers=args.workers,
        project=args.project,
        name=args.name,
        lr0=0.003,
        lrf=0.01,
        degrees=180.0,
        flipud=0.50,
        fliplr=0.50,
        scale=0.45,
        mosaic=1.00,
        mixup=0.25,
        copy_paste=0.35,
        erasing=0.50,
        hsv_h=0.03,
        hsv_s=0.80,
        hsv_v=0.60,
        plots=True,
        save=True,
        val=True,
    )

    elapsed_min = (time.time() - start_time) / 60.0
    print("\n" + "=" * 76)
    print(f"[HOÀN TẤT] Huấn luyện kết thúc sau {elapsed_min:.1f} phút!")
    save_dir = getattr(model.trainer, "save_dir", Path(args.project) / args.name)
    best_pt = Path(save_dir) / "weights" / "best.pt"
    if best_pt.exists():
        print(f"[*] Trọng số tốt nhất: {best_pt}")
    print("=" * 76)


if __name__ == "__main__":
    main()
