"""Auto-trigger Stage 4 training as soon as Stage 3 Pose training reaches epoch 150 or completes."""

from __future__ import annotations

import csv
import os
import subprocess
import sys
import time
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]
RESULTS_CSV = WORKSPACE / "runs/pose/runs/pose/cow-pose-v7-yolo26s/results.csv"
BEST_WEIGHTS = WORKSPACE / "runs/pose/runs/pose/cow-pose-v7-yolo26s/weights/best.pt"
TARGET_EPOCHS = 150


def get_current_epoch() -> int:
    if not RESULTS_CSV.exists():
        return 0
    try:
        lines = [line.strip() for line in RESULTS_CSV.read_text(encoding="utf-8").splitlines() if line.strip()]
        if len(lines) <= 1:
            return 0
        last_line = lines[-1]
        epoch_str = last_line.split(",")[0].strip()
        return int(epoch_str)
    except Exception:
        return 0


def main():
    print("=======================================================================")
    print("      TỰ ĐỘNG THEO DÕI STAGE 3 POSE & KÍCH HOẠT TRAIN STAGE 4")
    print("=======================================================================")
    print(f"-> Đang theo dõi tệp tiến độ: {RESULTS_CSV}")
    print(f"-> Mục tiêu: {TARGET_EPOCHS} Epochs")

    while True:
        current_epoch = get_current_epoch()
        print(f"[{time.strftime('%H:%M:%S')}] Tiến độ Stage 3: Epoch {current_epoch}/{TARGET_EPOCHS}...")

        # If training reached 150 epochs or best.pt exists and progress stopped
        if current_epoch >= TARGET_EPOCHS:
            print("\n🎉 STAGE 3 POSE ĐÃ THÀNH CÔNG ĐẠT 150 EPOCHS!")
            break

        time.sleep(30)

    print("🚀 ĐANG TỰ ĐỘNG KÍCH HOẠT HUẤN LUYỆN GIAI ĐOẠN 4 (STAGE 4)...\n")
    stage4_command = [sys.executable, "scripts/train_stage.py", "--stage", "4"]
    print("Lệnh chạy:", " ".join(stage4_command))
    subprocess.run(stage4_command, check=True)
    print("\n✅ HOÀN THÀNH TOÀN BỘ TIẾN TRÌNH TRAIN STAGE 3 VÀ STAGE 4!")


if __name__ == "__main__":
    main()

