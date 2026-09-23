"""Stage 3 Pose v8.8.3 YOLO26m Master Training Pipeline (Seamless Progressive 640 -> 896 -> 1024).

Huấn luyện mô hình YOLO26m-Pose v8.8.3 tích hợp toàn bộ dữ liệu mới từ Web Annotator:
- Kế thừa nền tảng trọng số từ v8.8.2 Master (models/pose/yolo26m-pose-v8.8.2-master.pt).
- Progressive 3 Giai đoạn:
  1. Stage 1 (640px - 30 epochs, batch 10): Tích hợp phân phối tư thế mới từ đàn bò ngoài đồng cỏ (X-Gain Pasture) & góc khó.
  2. Stage 2 (896px - 30 epochs, batch 8): Tinh chỉnh xử lý rào chắn, máng ăn & che khuất chuồng trại.
  3. Stage 3 (1024px - 25 epochs, batch 6): Tinh chỉnh siêu nét 16 khớp, móng chân phục vụ giám sát khập khiễng & dáng đi.

Kết thúc tự động lưu checkpoint vào:
- runs/pose/train-stage3-v8.8.3-yolo26m-pose-master/weights/best.pt
- models/pose/yolo26m-pose-v8.8.3-master.pt
"""

from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path
import torch
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)

# Tối ưu Tensor Cores & CUDNN ổn định trên Windows PyTorch 2.13
if hasattr(torch, "set_float32_matmul_precision"):
    torch.set_float32_matmul_precision("high")

WORKSPACE = Path(__file__).resolve().parents[1]
RUNS_DIR = WORKSPACE / "runs/pose"
MODELS_DIR = WORKSPACE / "models/pose"
DEFAULT_DATA = WORKSPACE / "data/active/stage3_v8_8_3_pose/data.yaml"
V882_MODEL = WORKSPACE / "models/pose/yolo26m-pose-v8.8.2-master.pt"
FALLBACK_V882 = WORKSPACE / "runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt"
BASE_PRETRAINED = WORKSPACE / "models/pretrained/yolo26m-pose.pt"
RAW_PRETRAINED = WORKSPACE / "yolo26m-pose.pt"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train Stage 3 Pose v8.8.3 YOLO26m (Progressive 640 -> 896 -> 1024)")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA, help="Đường dẫn file data.yaml")
    parser.add_argument("--model", type=Path, default=None, help="Trọng số khởi tạo")
    parser.add_argument("--device", default="0", help="CUDA GPU ID (mặc định: 0)")
    parser.add_argument("--s1-batch", type=int, default=20, help="Batch size Stage 1 (640px, mặc định: 20 - tối đa công suất 16GB VRAM)")
    parser.add_argument("--s2-batch", type=int, default=12, help="Batch size Stage 2 (896px, mặc định: 12)")
    parser.add_argument("--s3-batch", type=int, default=8, help="Batch size Stage 3 (1024px, mặc định: 8)")
    parser.add_argument("--workers", type=int, default=8, help="Số luồng DataLoader worker (mặc định: 8)")
    parser.add_argument("--cache", default="none", choices=["ram", "disk", "none"], help="Chế độ cache dữ liệu")
    parser.add_argument("--name", default="train-stage3-v8.8.3-yolo26m-pose-master", help="Tên thư mục run xuất xưởng")
    parser.add_argument("--s1-epochs", type=int, default=30, help="Số epoch Stage 1 (640px, mặc định: 30)")
    parser.add_argument("--s2-epochs", type=int, default=30, help="Số epoch Stage 2 (896px, mặc định: 30)")
    parser.add_argument("--s3-epochs", type=int, default=25, help="Số epoch Stage 3 (1024px, mặc định: 25)")
    parser.add_argument("--smoke", action="store_true", help="Chạy thử nghiệm nhanh (1 epoch mỗi stage)")
    parser.add_argument("--resume", action="store_true", help="Tự động tiếp tục từ epoch bị gián đoạn")
    return parser.parse_args()


def is_stage_complete(stage_dir: Path, target_epochs: int) -> bool:
    results_file = stage_dir / "results.csv"
    best_file = stage_dir / "weights/best.pt"
    if not best_file.exists() or not results_file.exists():
        return False
    try:
        lines = results_file.read_text(encoding="utf-8").strip().splitlines()
        return (len(lines) - 1) >= target_epochs
    except Exception:
        return False


def get_initial_weights(custom_model: Path | None) -> Path:
    if custom_model and custom_model.exists():
        return custom_model
    if BASE_PRETRAINED.exists():
        return BASE_PRETRAINED
    if RAW_PRETRAINED.exists():
        return RAW_PRETRAINED
    if V882_MODEL.exists():
        return V882_MODEL
    if FALLBACK_V882.exists():
        return FALLBACK_V882
    return Path("yolo26m-pose.pt")


def train_v8_8_3(args: argparse.Namespace) -> None:
    RUNS_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    master_dir = RUNS_DIR / args.name
    master_weights = master_dir / "weights"
    master_weights.mkdir(parents=True, exist_ok=True)

    s1_epochs = 1 if args.smoke else args.s1_epochs
    s2_epochs = 1 if args.smoke else args.s2_epochs
    s3_epochs = 1 if args.smoke else args.s3_epochs
    total_epochs = s1_epochs + s2_epochs + s3_epochs

    init_weight = get_initial_weights(args.model)

    print("=" * 88)
    print("🐮 TIẾN TRÌNH HUẤN LUYỆN STAGE 3 POSE v8.8.3 (YOLO26m-Pose)")
    print("🎯 KIẾN TRÚC: YOLO26m-Pose (Medium Model ~24M params, tối ưu FPS RTX 5060 Ti 16GB)")
    print(f"📊 Dataset Config : {args.data}")
    print(f"🎯 Khởi đầu từ    : {init_weight}")
    print(f"📁 Thư mục xuất   : {master_dir}")
    print(f"📈 Tổng Epochs    : {total_epochs} (S1: {s1_epochs}ep @640, S2: {s2_epochs}ep @896, S3: {s3_epochs}ep @1024)")
    print(f"⚡ Batch Sizes    : S1={args.s1_batch}, S2={args.s2_batch}, S3={args.s3_batch} | Workers: {args.workers}")
    print("=" * 88)

    if not args.data.exists():
        raise SystemExit(f"❌ Không tìm thấy dataset config: {args.data}. Vui lòng chạy build dataset trước.")

    cache_val = "ram" if args.cache == "ram" else (True if args.cache == "disk" else False)

    # -------------------------------------------------------------------------
    # GIAI ĐOẠN 1: 640px
    # -------------------------------------------------------------------------
    s1_name = f"{args.name}-s1-640"
    s1_dir = RUNS_DIR / s1_name
    s1_best = s1_dir / "weights/best.pt"
    s1_last = s1_dir / "weights/last.pt"

    print(f"\n🚀 [GIAI ĐOẠN 1/3 - 640px] Hấp thụ phân phối dáng mới ({s1_epochs} Epochs, Batch: {args.s1_batch})...")
    if is_stage_complete(s1_dir, s1_epochs):
        print(f"✅ Giai đoạn 1 đã hoàn tất trước đó. Sử dụng: {s1_best}")
    elif s1_last.exists() and args.resume:
        print(f"🔄 Tiếp tục resume Stage 1 từ: {s1_last}...")
        stage1 = YOLO(str(s1_last))
        stage1.train(resume=True)
    else:
        stage1 = YOLO(str(init_weight))
        stage1.train(
            data=str(args.data),
            project=str(RUNS_DIR),
            name=s1_name,
            exist_ok=True,
            device=args.device,
            workers=args.workers,
            cache=cache_val,
            epochs=s1_epochs,
            imgsz=640,
            batch=args.s1_batch,
            optimizer="AdamW",
            lr0=0.002,
            lrf=0.02,
            cos_lr=True,
            warmup_epochs=2.0,
            pose=4.5,
            kobj=1.5,
            box=7.5,
            cls=0.5,
            degrees=15.0,
            translate=0.10,
            scale=0.40,
            perspective=0.0005,
            fliplr=0.5,
            erasing=0.30,
            hsv_h=0.015,
            hsv_s=0.40,
            hsv_v=0.35,
            mosaic=0.35,
            close_mosaic=8,
            amp=True,
            val=True,
            plots=True,
            save=True,
            save_period=5,
            patience=20,
        )
        print(f"✅ Hoàn tất Giai đoạn 1! Best weight: {s1_best}")

    if not s1_best.exists():
        s1_best = s1_last
    if s1_best.exists():
        shutil.copy2(s1_best, MODELS_DIR / "yolo26m-pose-v8.8.3-s1-640.pt")

    # -------------------------------------------------------------------------
    # GIAI ĐOẠN 2: 896px
    # -------------------------------------------------------------------------
    s2_name = f"{args.name}-s2-896"
    s2_dir = RUNS_DIR / s2_name
    s2_best = s2_dir / "weights/best.pt"
    s2_last = s2_dir / "weights/last.pt"

    print(f"\n🚀 [GIAI ĐOẠN 2/3 - 896px] Xử lý rào chắn & che khuất chuồng trại ({s2_epochs} Epochs, Batch: {args.s2_batch})...")
    if is_stage_complete(s2_dir, s2_epochs):
        print(f"✅ Giai đoạn 2 đã hoàn tất trước đó. Sử dụng: {s2_best}")
    elif s2_last.exists() and args.resume:
        print(f"🔄 Tiếp tục resume Stage 2 từ: {s2_last}...")
        stage2 = YOLO(str(s2_last))
        stage2.train(resume=True)
    else:
        s2_input_weights = s1_best if s1_best.exists() else init_weight
        print(f"📦 Khởi đầu Giai đoạn 2 từ trọng số: {s2_input_weights}")
        stage2 = YOLO(str(s2_input_weights))
        stage2.train(
            data=str(args.data),
            project=str(RUNS_DIR),
            name=s2_name,
            exist_ok=True,
            device=args.device,
            workers=args.workers,
            cache=cache_val,
            epochs=s2_epochs,
            imgsz=896,
            batch=args.s2_batch,
            optimizer="AdamW",
            lr0=0.001,
            lrf=0.015,
            cos_lr=True,
            warmup_epochs=1.5,
            pose=4.5,
            kobj=1.5,
            box=7.5,
            cls=0.5,
            degrees=15.0,
            translate=0.10,
            scale=0.35,
            perspective=0.0008,
            fliplr=0.5,
            erasing=0.35,
            hsv_h=0.015,
            hsv_s=0.40,
            hsv_v=0.35,
            mosaic=0.30,
            close_mosaic=8,
            amp=True,
            val=True,
            plots=True,
            save=True,
            save_period=5,
            patience=20,
        )
        print(f"✅ Hoàn tất Giai đoạn 2! Best weight: {s2_best}")

    if not s2_best.exists():
        s2_best = s2_last
    if s2_best.exists():
        shutil.copy2(s2_best, MODELS_DIR / "yolo26m-pose-v8.8.3-s2-896.pt")

    # -------------------------------------------------------------------------
    # GIAI ĐOẠN 3: 1024px
    # -------------------------------------------------------------------------
    s3_name = f"{args.name}-s3-1024"
    s3_dir = RUNS_DIR / s3_name
    s3_best = s3_dir / "weights/best.pt"
    s3_last = s3_dir / "weights/last.pt"

    print(f"\n🚀 [GIAI ĐOẠN 3/3 - 1024px] Tinh chỉnh siêu nét móng & khớp chân ({s3_epochs} Epochs, Batch: {args.s3_batch})...")
    if is_stage_complete(s3_dir, s3_epochs):
        print(f"✅ Giai đoạn 3 đã hoàn tất trước đó. Sử dụng: {s3_best}")
    elif s3_last.exists() and args.resume:
        print(f"🔄 Tiếp tục resume Stage 3 từ: {s3_last}...")
        stage3 = YOLO(str(s3_last))
        stage3.train(resume=True)
    else:
        s3_input_weights = s2_best if s2_best.exists() else (s1_best if s1_best.exists() else init_weight)
        print(f"📦 Khởi đầu Giai đoạn 3 từ trọng số: {s3_input_weights}")
        stage3 = YOLO(str(s3_input_weights))
        stage3.train(
            data=str(args.data),
            project=str(RUNS_DIR),
            name=s3_name,
            exist_ok=True,
            device=args.device,
            workers=args.workers,
            cache=cache_val,
            epochs=s3_epochs,
            imgsz=1024,
            batch=args.s3_batch,
            optimizer="AdamW",
            lr0=0.0005,
            lrf=0.01,
            cos_lr=True,
            warmup_epochs=1.0,
            pose=5.0,
            kobj=1.5,
            box=8.0,
            cls=0.5,
            degrees=10.0,
            translate=0.08,
            scale=0.25,
            perspective=0.0003,
            fliplr=0.5,
            erasing=0.25,
            hsv_h=0.01,
            hsv_s=0.35,
            hsv_v=0.30,
            mosaic=0.15,
            close_mosaic=8,
            amp=True,
            val=True,
            plots=True,
            save=True,
            save_period=5,
            patience=20,
        )
        print(f"✅ Hoàn tất Giai đoạn 3! Best weight: {s3_best}")

    if not s3_best.exists():
        s3_best = s3_last
    if s3_best.exists():
        shutil.copy2(s3_best, MODELS_DIR / "yolo26m-pose-v8.8.3-s3-1024.pt")

    # -------------------------------------------------------------------------
    # XUẤT XƯỞNG MASTER CHECKPOINT v8.8.3
    # -------------------------------------------------------------------------
    final_best = s3_best if s3_best.exists() else (s2_best if s2_best.exists() else s1_best)
    if final_best.exists():
        shutil.copy2(final_best, master_weights / "best.pt")
        shutil.copy2(final_best, MODELS_DIR / "yolo26m-pose-v8.8.3-master.pt")
        print(f"\n🏆 ĐÃ XUẤT XƯỞNG MASTER CHECKPOINT v8.8.3:")
        print(f"  👉 {master_weights / 'best.pt'}")
        print(f"  👉 {MODELS_DIR / 'yolo26m-pose-v8.8.3-master.pt'}")

    print("\n" + "=" * 88)
    print("✨ TOÀN BỘ TIẾN TRÌNH HUẤN LUYỆN v8.8.3 ĐÃ HOÀN TẤT THÀNH CÔNG!")
    print("=" * 88)


if __name__ == "__main__":
    args = parse_args()
    train_v8_8_3(args)
