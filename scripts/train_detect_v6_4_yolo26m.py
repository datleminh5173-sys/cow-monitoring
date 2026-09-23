"""Train Master Cow Detection Model v6.4 (YOLO26m).

Upgraded detection architecture tailored for extreme real-world challenges:
1. Heavy Occlusion 80-90% (behind steel rails, deep feeding troughs, wall pillars, stall dividers).
2. Extreme Lighting & Shadows (pitch-black cows in dark shed corners, blinding white sun glare, IR monochrome).
3. 360-Degree Rotation & 3D Perspective (steep ceiling top-down, side lean, front/back foreshortening).
4. Crowded Touching Cattle (dense herds, touching parallel backs at feed bunks).

Optimized for NVIDIA RTX 5060 Ti 16GB GPU:
- Direct transfer learning from SOTA v6.3.3 master weights
- High resolution 1024px (imgsz=1024) for fine boundary delineation between touching cattle
- Full rotation augmentation (degrees=180.0, flipud=0.5, fliplr=0.5)
- Copy-paste augmentation (copy_paste=0.35) for overlapping herd training
- Extreme HSV jitter (hsv_h=0.03, hsv_s=0.80, hsv_v=0.60)
- Random Erasing (erasing=0.50) & Mosaic (mosaic=1.0)
- Auto-sync to models/detect/yolo26m-detect-v6.4-master.pt on completion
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
import shutil
import site
import time
from pathlib import Path

user_site = site.getusersitepackages()
if user_site and user_site not in sys.path:
    sys.path.insert(0, user_site)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train YOLO26M Master Detection v6.4")
    parser.add_argument(
        "--model",
        default="models/detect/yolo26m-detect-v6.3.3.pt",
        help="Base checkpoint to fine-tune (defaults to v6.3.3 master weights)",
    )
    parser.add_argument(
        "--data",
        default="data/active/detect_v6_4_yolo26m/data.yaml",
        help="Path to dataset data.yaml",
    )
    parser.add_argument("--epochs", type=int, default=45, help="Training epochs (45 epochs for transfer learning)")
    parser.add_argument("--imgsz", type=int, default=1024, help="Input resolution (1024px for dense herd separation)")
    parser.add_argument("--batch", type=int, default=6, help="Batch size (batch=6 for RTX 5060 Ti 16GB at 1024px)")
    parser.add_argument("--device", default="0", help="CUDA device ID (e.g. 0 or cpu)")
    parser.add_argument("--workers", type=int, default=6, help="DataLoader workers")
    parser.add_argument("--project", default="runs/detect", help="Output project directory")
    parser.add_argument("--name", default="train-detect-v6.4-yolo26m", help="Run name")
    parser.add_argument("--cache", default="false", help="RAM cache: false or ram or disk")
    parser.add_argument("--resume", action="store_true", help="Resume from last checkpoint")
    parser.add_argument("--smoke", action="store_true", help="Smoke test mode (1 epoch, batch=2)")

    # Advanced Hyperparameters for 4 core challenges
    parser.add_argument("--lr0", type=float, default=0.003, help="Initial learning rate for smooth fine-tuning")
    parser.add_argument("--lrf", type=float, default=0.01, help="Final learning rate fraction")
    parser.add_argument("--degrees", type=float, default=180.0, help="Full 360-degree rotation (+/- 180 degrees)")
    parser.add_argument("--flipud", type=float, default=0.50, help="Vertical flip probability (ceiling/steep views)")
    parser.add_argument("--fliplr", type=float, default=0.50, help="Horizontal flip probability")
    parser.add_argument("--scale", type=float, default=0.45, help="Image scaling (+/- fraction)")
    parser.add_argument("--mosaic", type=float, default=1.00, help="Mosaic multi-scale probability")
    parser.add_argument("--mixup", type=float, default=0.25, help="Mixup augmentation probability")
    parser.add_argument("--copy_paste", type=float, default=0.35, help="Copy-paste touching cattle probability")
    parser.add_argument("--erasing", type=float, default=0.50, help="Random erasing heavy occlusion probability")
    parser.add_argument("--hsv_h", type=float, default=0.03, help="Hue jitter")
    parser.add_argument("--hsv_s", type=float, default=0.80, help="Saturation jitter (bò đen / bò trắng)")
    parser.add_argument("--hsv_v", type=float, default=0.60, help="Brightness jitter (bóng râm tối / nắng chói)")
    parser.add_argument("--close_mosaic", type=int, default=10, help="Disable mosaic for final N epochs")
    return parser.parse_args()


def resolve_model_path(model_arg: str) -> str:
    """Find the best local path for model weights."""
    candidates = [
        Path(model_arg),
        Path("models/detect/yolo26m-detect-v6.3.3.pt"),
        Path("runs/detect/train-detect-v6.3.3-yolo26m/weights/best.pt"),
        Path("models/detect/yolo26m-detect-v6.3.2.pt"),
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
        print("-> Vui lòng chạy: python scripts/build_detect_v6_4_dataset.py trước.")
        sys.exit(1)

    epochs = 1 if args.smoke else args.epochs
    batch = 2 if args.smoke else args.batch

    print("=" * 76)
    print(" 🐮 HUẤN LUYỆN MÔ HÌNH PHÁT HIỆN BÒ MASTER v6.4 (YOLO26m)")
    print(" 🌟 NÂNG CẤP: CHỐNG KHUẤT 90% | ÁNH SÁNG CỰC HẠN | XOAY 360° | ĐỨNG SÁT NHAU")
    print("=" * 76)
    print(f"-> Mô hình khởi tạo   : {model_path} (Kế thừa v6.3.3 Master)")
    print(f"-> File cấu hình      : {data_path}")
    print(f"-> Độ phân giải       : {args.imgsz}x{args.imgsz} (Siêu nét 1024px tách ranh giới lưng bò)")
    print(f"-> Kích thước batch   : {batch} (Tối ưu VRAM 16GB RTX 5060 Ti)")
    print(f"-> Số Epochs          : {epochs} {'[CHẾ ĐỘ SMOKE TEST]' if args.smoke else ''}")
    print(f"-> Tốc độ học (lr0)   : {args.lr0} (Cosine Annealing LR)")
    print(f"-> Góc xoay đa hướng  : ±{args.degrees}° (Full 360° rotation)")
    print(f"-> Lật ảnh            : Ngang {args.fliplr*100:.0f}% | Dọc {args.flipud*100:.0f}%")
    print(f"-> Che khuất (Erasing): {args.erasing*100:.0f}% xác suất")
    print(f"-> Ghép đàn (CopyPaste: {args.copy_paste*100:.0f}% | Mixup: {args.mixup*100:.0f}% | Mosaic: {args.mosaic*100:.0f}%)")
    print(f"-> Ánh sáng (HSV)     : H={args.hsv_h} | S={args.hsv_s} | V={args.hsv_v}")
    print(f"-> Thiết bị (GPU)     : {args.device}")
    print(f"-> Số worker          : {args.workers}")
    print(f"-> Thư mục lưu        : {args.project}/{args.name}")
    print("=" * 76 + "\n")

    # Handle Resume logic
    resume_checkpoint = None
    if args.resume:
        candidates = [
            Path(args.project) / args.name / "weights" / "last.pt",
            Path("runs/detect/runs/detect") / args.name / "weights" / "last.pt",
            Path(args.project) / "runs/detect" / args.name / "weights" / "last.pt",
            Path("runs/detect") / args.name / "weights" / "last.pt",
        ]
        for cp in candidates:
            if cp.exists():
                resume_checkpoint = cp.resolve()
                break

        if resume_checkpoint:
            print(f"🔄 Tìm thấy checkpoint dở dang để RESUME: {resume_checkpoint}")
            model = YOLO(str(resume_checkpoint))
        else:
            print(f"⚠️ Không tìm thấy checkpoint 'last.pt' trong {args.name}, khởi tạo mới từ: {model_path}")
            model = YOLO(model_path)
    else:
        model = YOLO(model_path)

    start_time = time.time()
    if resume_checkpoint:
        results = model.train(resume=True)
    else:
        results = model.train(
            data=str(data_path),
            epochs=epochs,
            imgsz=args.imgsz,
            batch=batch,
            device=args.device,
            workers=args.workers,
            project=args.project,
            name=args.name,
            lr0=args.lr0,
            lrf=args.lrf,
            cos_lr=True,
            cache=(args.cache.lower() != "false"),
            resume=False,
            degrees=args.degrees,
            flipud=args.flipud,
            fliplr=args.fliplr,
            scale=args.scale,
            mosaic=args.mosaic,
            mixup=args.mixup,
            copy_paste=args.copy_paste,
            erasing=args.erasing,
            hsv_h=args.hsv_h,
            hsv_s=args.hsv_s,
            hsv_v=args.hsv_v,
            close_mosaic=args.close_mosaic,
            box=7.5,
            cls=0.5,
            dfl=1.5,
            verbose=True,
        )

    elapsed = time.time() - start_time
    save_dir = getattr(results, "save_dir", Path(args.project) / args.name)
    best_weights = Path(save_dir) / "weights" / "best.pt"

    # Export master weights to models/detect/
    master_dest = Path("models/detect/yolo26m-detect-v6.4-master.pt")
    master_dest.parent.mkdir(parents=True, exist_ok=True)
    if best_weights.exists():
        shutil.copy2(best_weights, master_dest)
        print(f"-> 🎯 Đã xuất xưởng Master Checkpoint: {master_dest}")

    target_dest = Path("runs/detect") / args.name / "weights" / "best.pt"
    if best_weights.exists() and str(best_weights.resolve()) != str(target_dest.resolve()):
        target_dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(best_weights, target_dest)
        print(f"-> 🎯 Đã đồng bộ trọng số chuẩn về: {target_dest}")

    print("\n" + "=" * 76)
    print(" 🎉 HUẤN LUYỆN v6.4 HOÀN TẤT THÀNH CÔNG RỰC RỠ!")
    print("=" * 76)
    print(f"-> Thời gian huấn luyện: {elapsed / 60:.1f} phút")
    print(f"-> Thư mục kết quả     : {save_dir}")
    print(f"-> Model xuất xưởng    : {master_dest}")
    print("=" * 76 + "\n")


if __name__ == "__main__":
    main()
