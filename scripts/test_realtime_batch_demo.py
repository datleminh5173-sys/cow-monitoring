"""Run Realtime Pipeline (Detection + Tracking + 16-Keypoint Pose + One Euro Filter) on sample videos."""
import os
import sys
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.test_realtime_pipeline import run_realtime_pipeline

def main():
    detector_path = "runs/detect/cow-detection-v6-yolo26n/weights/best.pt"
    if not os.path.exists(detector_path):
        detector_path = "models/pretrained/yolo26s.pt"

    pose_path = "runs/pose/runs/pose/cow-pose-v7.0-yolo26m-max-acc/weights/best.pt"
    if not os.path.exists(pose_path):
        pose_path = "runs/pose/runs/pose/cow-pose-v8.0-tilt-rotate-2-2/weights/best.pt"
    if not os.path.exists(pose_path):
        pose_path = "models/pretrained/yolo26s-pose.pt"

    print(f"🔹 Detector: {detector_path}")
    print(f"🔹 Pose Model: {pose_path}")

    out_dir = Path("runs/realtime_demo_output")
    out_dir.mkdir(parents=True, exist_ok=True)

    test_jobs = [
        {
            "name": "Kịch bản 1: Chuồng đông bò góc cao (Top-down Pen)",
            "source": "data/sources/videos/all/cbvd5_add__711__841a520ea8e8.mp4",
            "out": str(out_dir / "realtime_demo_cbvd5_pen_711.mp4"),
            "max_frames": 150,  # 6s test
            "conf_det": 0.25,
            "conf_kpt": 0.20,
        },
        {
            "name": "Kịch bản 2: Ô chuồng nghỉ ngơi (Resting Pen)",
            "source": "data/sources/videos/all/cbvd5_add__700__63b1cd3d8e18.mp4",
            "out": str(out_dir / "realtime_demo_cbvd5_pen_700.mp4"),
            "max_frames": 150,  # 6s test
            "conf_det": 0.25,
            "conf_kpt": 0.20,
        },
        {
            "name": "Kịch bản 3: Bò di chuyển theo dõi bước đi (Gait Tracking)",
            "source": "data/sources/videos/lameness_research/clips/external_normal_001.mp4",
            "out": str(out_dir / "realtime_demo_normal_walk.mp4"),
            "max_frames": 140,  # Full clip
            "conf_det": 0.30,
            "conf_kpt": 0.20,
        }
    ]

    print("\n🚀 BẮT ĐẦU CHẠY REALTIME PIPELINE TRÊN CÁC VIDEO THỬ NGHIỆM...\n")

    for job in test_jobs:
        print(f"============================================================")
        print(f"🎬 {job['name']}")
        print(f"   Video nguồn: {job['source']}")
        print(f"   Video đích:  {job['out']}")
        print(f"============================================================")

        run_realtime_pipeline(
            detector_path=detector_path,
            pose_path=pose_path,
            source_path=job["source"],
            out_file_path=job["out"],
            imgsz_det=640,
            imgsz_crop=384,
            conf_det=job["conf_det"],
            conf_kpt=job["conf_kpt"],
            max_frames=job["max_frames"],
            show_window=False,
        )

    print("\n" + "="*60)
    print("🎉 TẤT CẢ VIDEO REALTIME PIPELINE ĐÃ ĐƯỢC XUẤT XONG!")
    print(f"📁 Thư mục kết quả: {out_dir.resolve()}")
    print("="*60)

if __name__ == "__main__":
    main()

