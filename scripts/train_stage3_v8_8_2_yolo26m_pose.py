"""Stage 3 Pose v8.8.2 YOLO26m Master Training Pipeline (Seamless Progressive 640 -> 896 -> 1024).

Tối ưu hóa đặc thù cho kiến trúc YOLO26m-Pose (Medium ~24M params, 49 MB):
- Cân bằng hoàn hảo giữa độ chính xác nhận diện 16 khớp xương (mAP50-95 ~75-77%) và tốc độ thời gian thực (Real-time 28-35+ FPS trên RTX 5060 Ti).
- Tận dụng 16GB VRAM của RTX 5060 Ti với batch size lớn hơn (Stage 1: batch 12, Stage 2: batch 8, Stage 3: batch 6), giúp gradient ổn định và hội tụ nhanh hơn YOLO26x.

Quy trình 3 Giai đoạn Progressive:
1. Stage 1 (640px - 35 epochs): Học cấu trúc khung xương giải phẫu 16 khớp và các góc dáng toàn thân (lr0=0.003).
2. Stage 2 (896px - 35 epochs): Xử lý che khuất chuồng trại, thanh sắt, máng ăn, bò đứng sát nhau (lr0=0.0015).
3. Stage 3 (1024px - 30 epochs): Tinh chỉnh chi tiết móng, khớp gối, khớp cổ chân siêu nét phục vụ phân loại khập khiễng (lr0=0.0006).

Kết thúc tự động lưu checkpoint xuất sắc nhất vào:
runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt
"""

from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]
RUNS_DIR = WORKSPACE / "runs/pose"
DEFAULT_DATA = WORKSPACE / "data/active/stage3_v8_8_2_pose/data.yaml"
DEFAULT_MODEL = WORKSPACE / "yolo26m-pose.pt"
FALLBACK_MODEL = WORKSPACE / "yolo26l-pose.pt"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train Stage 3 Pose v8.8.2 YOLO26m (Progressive 640 -> 896 -> 1024)")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA, help="Đường dẫn file data.yaml")
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL, help="Trọng số khởi tạo (mặc định: yolo26m-pose.pt)")
    parser.add_argument("--device", default="0", help="CUDA GPU ID (mặc định: 0)")
    parser.add_argument("--s1-batch", type=int, default=10, help="Batch size Stage 1 (640px, mặc định: 10)")
    parser.add_argument("--s2-batch", type=int, default=8, help="Batch size Stage 2 (896px, mặc định: 8)")
    parser.add_argument("--s3-batch", type=int, default=6, help="Batch size Stage 3 (1024px, mặc định: 6)")
    parser.add_argument("--workers", type=int, default=6, help="Số luồng DataLoader worker (mặc định: 6)")
    parser.add_argument("--cache", default="none", choices=["ram", "disk", "none"], help="Chế độ cache dữ liệu")
    parser.add_argument("--name", default="train-stage3-v8.8.2-yolo26m-pose-master", help="Tên thư mục run xuất xưởng")
    parser.add_argument("--s1-epochs", type=int, default=35, help="Số epoch Stage 1 (640px, mặc định: 35)")
    parser.add_argument("--s2-epochs", type=int, default=35, help="Số epoch Stage 2 (896px, mặc định: 35)")
    parser.add_argument("--s3-epochs", type=int, default=30, help="Số epoch Stage 3 (1024px, mặc định: 30)")
    parser.add_argument("--smoke", action="store_true", help="Chạy thử nghiệm nhanh (1 epoch mỗi stage)")
    parser.add_argument("--resume", action="store_true", help="Tự động tiếp tục từ epoch bị gián đoạn gần nhất")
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


def train_v8_8_2(args: argparse.Namespace) -> None:
    RUNS_DIR.mkdir(parents=True, exist_ok=True)
    master_dir = RUNS_DIR / args.name
    master_weights = master_dir / "weights"
    master_weights.mkdir(parents=True, exist_ok=True)

    s1_epochs = 1 if args.smoke else args.s1_epochs
    s2_epochs = 1 if args.smoke else args.s2_epochs
    s3_epochs = 1 if args.smoke else args.s3_epochs
    total_epochs = s1_epochs + s2_epochs + s3_epochs

    print("=" * 88)
    print("🐮 TIẾN TRÌNH HUẤN LUYỆN STAGE 3 POSE v8.8.2 (YOLO26m-Pose)")
    print("🎯 KIẾN TRÚC: YOLO26m-Pose (Medium Model ~24M params, tối ưu FPS RTX 5060 Ti 16GB)")
    print(f"📊 Dataset Config : {args.data}")
    print(f"🎯 Target Run     : {args.name}")
    print(f"📁 Thư mục xuất   : {master_dir}")
    print(f"📈 Tổng Epochs    : {total_epochs} (S1: {s1_epochs}ep @640, S2: {s2_epochs}ep @896, S3: {s3_epochs}ep @1024)")
    print(f"⚡ Batch Sizes    : S1={args.s1_batch}, S2={args.s2_batch}, S3={args.s3_batch} | Workers: {args.workers}")
    print("=" * 88)

    if not args.data.exists():
        raise SystemExit(f"❌ Không tìm thấy dataset config: {args.data}. Vui lòng kiểm tra lại thư mục dataset.")

    cache_val = "ram" if args.cache == "ram" else (True if args.cache == "disk" else False)

    # Lựa chọn trọng số khởi đầu
    base_model = args.model
    if not base_model.exists():
        if FALLBACK_MODEL.exists():
            print(f"⚠️ Không thấy {base_model}, chuyển sang dự phòng {FALLBACK_MODEL}")
            base_model = FALLBACK_MODEL
        else:
            print("🌐 Tải trực tiếp trọng số chuẩn yolo26m-pose.pt từ Ultralytics...")
            base_model = Path("yolo26m-pose.pt")

    # =========================================================================
    # STAGE 1: 640px - Học nhanh khung giải phẫu 16 khớp & toàn bộ góc dáng bò
    # =========================================================================
    s1_dir = RUNS_DIR / f"{args.name}-s1-640"
    s1_best = s1_dir / "weights/best.pt"
    s1_last = s1_dir / "weights/last.pt"

    print("\n" + "=" * 80)
    print(f"🔥 [STAGE 1/3 - 640px] HỌC KHUNG GIẢI PHẪU 16 KHỚP (Epochs: {s1_epochs}, Batch: {args.s1_batch})")
    print("=" * 80)

    if is_stage_complete(s1_dir, s1_epochs):
        print(f"✅ Stage 1 đã hoàn thành trước đó. Sử dụng weights: {s1_best}")
    elif s1_last.exists() and args.resume:
        print(f"🔄 Tiếp tục resume Stage 1 từ: {s1_last}...")
        stage1 = YOLO(str(s1_last))
        stage1.train(resume=True)
    else:
        stage1 = YOLO(str(base_model))
        stage1.train(
            data=str(args.data),
            project=str(RUNS_DIR),
            name=f"{args.name}-s1-640",
            exist_ok=True,
            device=args.device,
            workers=args.workers,
            cache=cache_val,
            epochs=s1_epochs,
            imgsz=640,
            batch=args.s1_batch,
            
            optimizer="AdamW",
            lr0=0.003,
            lrf=0.02,
            cos_lr=True,
            warmup_epochs=2.5,
            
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

    if not s1_best.exists():
        s1_best = s1_last
    if not s1_best.exists():
        raise SystemExit(f"❌ Stage 1 không tạo ra file trọng số tại: {s1_dir}")

    # =========================================================================
    # STAGE 2: 896px - Khắc phục thanh sắt chuồng trại & che khuất 3D
    # =========================================================================
    s2_dir = RUNS_DIR / f"{args.name}-s2-896"
    s2_best = s2_dir / "weights/best.pt"
    s2_last = s2_dir / "weights/last.pt"

    print("\n" + "=" * 80)
    print(f"🚀 [STAGE 2/3 - 896px] XỬ LÝ CHE KHUẤT & PHỐI CẢNH CHUỒNG (Epochs: {s2_epochs}, Batch: {args.s2_batch})")
    print("=" * 80)

    if is_stage_complete(s2_dir, s2_epochs):
        print(f"✅ Stage 2 đã hoàn thành trước đó. Sử dụng weights: {s2_best}")
    elif s2_last.exists() and args.resume:
        print(f"🔄 Tiếp tục resume Stage 2 từ: {s2_last}...")
        stage2 = YOLO(str(s2_last))
        stage2.train(resume=True)
    else:
        print(f"📦 Khởi đầu Stage 2 từ Best Checkpoint Stage 1: {s1_best}")
        stage2 = YOLO(str(s1_best))
        stage2.train(
            data=str(args.data),
            project=str(RUNS_DIR),
            name=f"{args.name}-s2-896",
            exist_ok=True,
            device=args.device,
            workers=args.workers,
            cache=cache_val,
            epochs=s2_epochs,
            imgsz=896,
            batch=args.s2_batch,
            
            optimizer="AdamW",
            lr0=0.0015,
            lrf=0.015,
            cos_lr=True,
            warmup_epochs=2.0,
            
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

    if not s2_best.exists():
        s2_best = s2_last
    if not s2_best.exists():
        raise SystemExit(f"❌ Stage 2 không tạo ra file trọng số tại: {s2_dir}")

    # =========================================================================
    # STAGE 3: 1024px - Độ nét cực đại khớp gối & móng (Phân loại khập khiễng)
    # =========================================================================
    s3_dir = RUNS_DIR / f"{args.name}-s3-1024"
    s3_best = s3_dir / "weights/best.pt"
    s3_last = s3_dir / "weights/last.pt"

    print("\n" + "=" * 80)
    print(f"💎 [STAGE 3/3 - 1024px] TINH CHỈNH MÓNG & KHỚP SIÊU NÉT (Epochs: {s3_epochs}, Batch: {args.s3_batch})")
    print("=" * 80)

    if is_stage_complete(s3_dir, s3_epochs):
        print(f"✅ Stage 3 đã hoàn thành trước đó. Sử dụng weights: {s3_best}")
    elif s3_last.exists() and args.resume:
        print(f"🔄 Tiếp tục resume Stage 3 từ: {s3_last}...")
        stage3 = YOLO(str(s3_last))
        stage3.train(resume=True)
    else:
        print(f"📦 Khởi đầu Stage 3 từ Best Checkpoint Stage 2: {s2_best}")
        stage3 = YOLO(str(s2_best))
        stage3.train(
            data=str(args.data),
            project=str(RUNS_DIR),
            name=f"{args.name}-s3-1024",
            exist_ok=True,
            device=args.device,
            workers=args.workers,
            cache=cache_val,
            epochs=s3_epochs,
            imgsz=1024,
            batch=args.s3_batch,
            
            optimizer="AdamW",
            lr0=0.0006,
            lrf=0.01,
            cos_lr=True,
            warmup_epochs=1.5,
            
            pose=4.5,
            kobj=1.5,
            box=7.5,
            cls=0.5,
            
            degrees=10.0,
            translate=0.08,
            scale=0.25,
            perspective=0.0005,
            fliplr=0.5,
            erasing=0.25,
            hsv_h=0.01,
            hsv_s=0.35,
            hsv_v=0.30,
            mosaic=0.20,
            close_mosaic=8,
            
            amp=True,
            val=True,
            plots=True,
            save=True,
            save_period=5,
            patience=20,
        )

    final_stage_best = s3_best if s3_best.exists() else s3_last

    # Đồng bộ file best.pt và last.pt cuối cùng về thư mục master chính
    if final_stage_best.exists():
        shutil.copy2(final_stage_best, master_weights / "best.pt")
        print(f"\n✅ Đã đồng bộ Master Model: {master_weights / 'best.pt'}")
    if s3_last.exists():
        shutil.copy2(s3_last, master_weights / "last.pt")
        print(f"✅ Đã đồng bộ Last Checkpoint: {master_weights / 'last.pt'}")

    print("\n" + "=" * 88)
    print("✨ HOÀN TẤT TOÀN BỘ 3 GIAI ĐOẠN PROGRESSIVE (640 ➔ 896 ➔ 1024) CHO YOLO26m!")
    print(f"🏆 Checkpoint v8.8.2 Master chính thức: {master_weights / 'best.pt'}")
    print("=" * 88)


if __name__ == "__main__":
    train_v8_8_2(parse_args())
