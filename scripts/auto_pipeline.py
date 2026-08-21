"""
Auto Pipeline Script - Chạy tự động sau khi Giai đoạn 3 (Pose) hoàn tất.

Thứ tự:
  1. Chờ Giai đoạn 3 (Pose) chạy xong
  2. Fine-tune Giai đoạn 1 (Detection) với dữ liệu mới
  3. Chạy lại Giai đoạn 3 (Pose) với mô hình Detection tốt hơn
  4. Train Giai đoạn 4 (Hành vi / Chẩn đoán bệnh)

Cách dùng (mở terminal mới, chạy song song với Giai đoạn 3 đang chạy):
  python scripts/auto_pipeline.py
"""

from __future__ import annotations

import subprocess
import sys
import time
from pathlib import Path

# ============================================================
# CẤU HÌNH
# ============================================================

# Đường dẫn weights Giai đoạn 3 - khi file này xuất hiện là train xong
STAGE3_WEIGHTS = Path("runs/pose/train-clean/weights/best.pt")

# Đường dẫn weights Giai đoạn 1 hiện tại (dùng để fine-tune)
STAGE1_WEIGHTS = Path("runs/detect/train/weights/best.pt")

# Dataset đầy đủ nhất cho Giai đoạn 1 (bao gồm cả dữ liệu mới từ Codex)
# detection_expanded_v2 = detection_clean + indoor_barn + outdoor_aerial + occlusion_calves
STAGE1_DATA = Path("data/active/stage1_full/data.yaml")

# Dataset sạch cho Giai đoạn 3 (đã loại bỏ trùng lặp)
STAGE3_DATA = Path("data/active/stage3_expanded/data.yaml")

# Khoảng thời gian kiểm tra (giây)
POLL_INTERVAL = 60  # kiểm tra mỗi 1 phút

PYTHON = sys.executable


def log(msg: str) -> None:
    timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
    print(f"[{timestamp}] {msg}", flush=True)


def run(cmd: list[str], step: str) -> None:
    log(f"▶ Bắt đầu: {step}")
    log(f"  Lệnh: {' '.join(cmd)}")
    result = subprocess.run(cmd, check=False)
    if result.returncode != 0:
        log(f"❌ LỖI: {step} thoát với mã lỗi {result.returncode}. Dừng pipeline.")
        sys.exit(result.returncode)
    log(f"✅ Hoàn thành: {step}")


def wait_for_file(path: Path, label: str) -> None:
    log(f"⏳ Đang chờ {label} xuất hiện tại: {path}")
    while not path.exists():
        time.sleep(POLL_INTERVAL)
    log(f"✅ Phát hiện: {label} đã sẵn sàng!")


def main() -> None:
    log("=" * 60)
    log("  AUTO PIPELINE - He thong Giam sat Suc khoe Dan Bo")
    log("=" * 60)
    log(f"  Stage1 data : {STAGE1_DATA}")
    log(f"  Stage3 data : {STAGE3_DATA}")
    log("=" * 60)

    # ─── BƯỚC 1: Chờ Giai đoạn 3 (Pose) lần đầu hoàn tất ────
    wait_for_file(STAGE3_WEIGHTS, "Giai doan 3 (Pose) best.pt")
    log("Cho them 2 phut de YOLO ghi xong ket qua...")
    time.sleep(120)

    # ─── BƯỚC 2: Fine-tune Giai đoạn 1 với toàn bộ dữ liệu mới
    # detection_expanded_v2 = 3029 anh (cu + indoor_barn + occlusion + aerial)
    run(
        [
            PYTHON, "-m", "src.detection.train_detector",
            "--model", str(STAGE1_WEIGHTS),
            "--data", str(STAGE1_DATA),
            "--epochs", "50",
            "--device", "0",
            "--name", "train-finetune",
        ],
        "Fine-tune Giai doan 1 (Detection) voi 3029 anh (them occlusion + barn + aerial)",
    )
    new_stage1_weights = Path("runs/detect/train-finetune/weights/best.pt")

    # ─── BƯỚC 3: Train lại Giai đoạn 3 (Pose) với pose_clean ─
    run(
        [
            PYTHON, "-m", "src.pose.train_pose",
            "--data", str(STAGE3_DATA),
            "--epochs", "150",
            "--device", "0",
            "--name", "train-v2",
        ],
        "Train lai Giai doan 3 (Pose) voi pose_clean (888 anh sach)",
    )

    # ─── BƯỚC 4: Train Giai đoạn 4 (Chẩn đoán bệnh) ──────────
    run(
        [
            PYTHON, "-m", "src.behavior.train_lameness",
            "--out", "models/stage4/lameness_baseline.json",
        ],
        "Train Giai đoạn 4 (Hành vi / Chẩn đoán bệnh)",
    )

    log("=" * 60)
    log("🎉 HOÀN THÀNH TOÀN BỘ PIPELINE! 🎉")
    log("=" * 60)


if __name__ == "__main__":
    main()

