"""Batch test script for running v8.2 Realtime Pose Pipeline on videos_add folder."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import time
from scripts.test_realtime_pipeline import run_realtime_pipeline

def main():
    videos_dir = Path(r"D:\cow-monitoring\data\sources\cbvd5_cow_behavior\extracted\videos_add\videos")
    output_dir = Path(r"D:\cow-monitoring\runs\pipeline_test\videos_add_test")
    output_dir.mkdir(parents=True, exist_ok=True)

    pose_model = "runs/pose/runs/pose/train-stage3-v8.2-yolo26l-pose-rtx5060ti16gb-max/weights/best.pt"
    detector_model = "runs/detect/runs/detect/cow-detection-v6-yolo26n/weights/best.pt"

    video_files = sorted(list(videos_dir.glob("*.mp4")))[:3]  # Test 3 representative videos
    print(f"=======================================================")
    print(f"🎬 BATCH TESTING V8.2 POSE PIPELINE ON VIDEOS_ADD")
    print(f"📁 Source Folder: {videos_dir}")
    print(f"🎥 Found {len(video_files)} videos to test: {[v.name for v in video_files]}")
    print(f"=======================================================")

    for v in video_files:
        out_file = output_dir / f"v8_2_{v.stem}.mp4"
        print(f"\n▶️ Running Pipeline on: {v.name} -> {out_file.name}")
        run_realtime_pipeline(
            detector_path=detector_model,
            pose_path=pose_model,
            source_path=str(v),
            out_file_path=str(out_file),
            imgsz_det=800,
            imgsz_crop=384,
            conf_det=0.25,
            conf_kpt=0.15,
            max_frames=150,  # 150 frames per video (~6s) for quick batch evaluation
            show_window=False,
        )

    print("\n=======================================================")
    print(f"✅ ALL BATCH VIDEOS RENDERED SUCCESSFULLY!")
    print(f"📂 Output Directory: {output_dir.resolve()}")
    print("=======================================================")

if __name__ == "__main__":
    main()

