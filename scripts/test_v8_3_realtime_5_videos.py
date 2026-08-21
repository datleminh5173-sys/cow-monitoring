"""Test YOLO26 Pose Model v8.3 (1024x1024) using Realtime Pipeline across 5 distinct video types."""

import os
import sys
import time
from pathlib import Path
import json

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from scripts.test_realtime_pipeline import run_realtime_pipeline


def main():
    # Model v8.3 path
    pose_model_path = "runs/pose/runs/pose/train-stage3-v8.3-yolo26l-pose-imgsz1024/weights/best.pt"
    detector_model_path = "runs/detect/runs/detect/detect-v6-1-yolo26m-max/weights/best.pt"
    
    if not os.path.exists(detector_model_path):
        detector_model_path = "models/pretrained/yolo26s.pt"

    if not os.path.exists(pose_model_path):
        raise FileNotFoundError(f"Model v8.3 not found at: {pose_model_path}")

    print("=" * 80)
    print("🚀 BẮT ĐẦU KIỂM THỬ MODEL POSE v8.3 BẰNG REALTIME PIPELINE TOOLKIT")
    print(f"📌 Model Pose v8.3:     {pose_model_path}")
    print(f"📌 Model Detector v6.1: {detector_model_path}")
    print("=" * 80)

    out_dir = PROJECT_ROOT / "runs" / "pipeline_test" / "v8.3_realtime_5_videos"
    out_dir.mkdir(parents=True, exist_ok=True)

    test_scenarios = [
        {
            "id": 1,
            "category": "Top-Down Dense Pen (Chuồng đông góc cao)",
            "source": "data/sources/videos/all/cbvd5_add__711__841a520ea8e8.mp4",
            "out": str(out_dir / "1_topdown_dense_pen_v8_3.mp4"),
            "max_frames": 80,
            "conf_det": 0.25,
            "conf_kpt": 0.20,
            "imgsz_crop": 512,
        },
        {
            "id": 2,
            "category": "Resting Cubicle Pen (Chuồng nằm nghỉ ngơi)",
            "source": "data/sources/videos/all/cbvd5_add__700__63b1cd3d8e18.mp4",
            "out": str(out_dir / "2_resting_cubicle_v8_3.mp4"),
            "max_frames": 80,
            "conf_det": 0.25,
            "conf_kpt": 0.20,
            "imgsz_crop": 512,
        },
        {
            "id": 3,
            "category": "Standard Pen & Gait (Chuồng chuẩn & di chuyển)",
            "source": "data/sources/videos/all/cbvd5_base__100__6e76f410110c.mp4",
            "out": str(out_dir / "3_standard_gait_v8_3.mp4"),
            "max_frames": 80,
            "conf_det": 0.25,
            "conf_kpt": 0.20,
            "imgsz_crop": 512,
        },
        {
            "id": 4,
            "category": "Young Calf Pen (Chuồng bê con nuôi dưỡng)",
            "source": "data/sources/8_calves/video/pmfeed_4_3_16.mp4",
            "out": str(out_dir / "4_young_calves_v8_3.mp4"),
            "max_frames": 80,
            "conf_det": 0.25,
            "conf_kpt": 0.20,
            "imgsz_crop": 512,
        },
        {
            "id": 5,
            "category": "Barn Wide Surveillance (Góc rộng toàn cảnh chuồng trại)",
            "source": "data/sources/videos/all/zenodo_barn__Maa10.20210304_000000__1c9e90e97afb.mp4",
            "out": str(out_dir / "5_barn_wide_surveillance_v8_3.mp4"),
            "max_frames": 80,
            "conf_det": 0.25,
            "conf_kpt": 0.20,
            "imgsz_crop": 512,
        },
    ]

    results = []

    for item in test_scenarios:
        print(f"\n🎬 [Video {item['id']}/5] {item['category']}")
        print(f"   Nguồn: {item['source']}")
        print(f"   Đích:  {item['out']}")
        
        t0 = time.time()
        res = run_realtime_pipeline(
            detector_path=detector_model_path,
            pose_path=pose_model_path,
            source_path=item["source"],
            out_file_path=item["out"],
            imgsz_det=640,
            imgsz_crop=item["imgsz_crop"],
            conf_det=item["conf_det"],
            conf_kpt=item["conf_kpt"],
            max_frames=item["max_frames"],
            show_window=False,
            device="0",
        )
        elapsed = time.time() - t0
        res["scenario_id"] = item["id"]
        res["category"] = item["category"]
        res["elapsed_sec"] = elapsed
        results.append(res)

    print("\n" + "=" * 90)
    print("📊 BẢNG TỔNG HỢP KẾT QUẢ TEST MODEL V8.3 TRÊN 5 LOẠI VIDEO REALTIME PIPELINE")
    print("=" * 90)
    header = f"{'STT':<4} | {'Loại Video':<40} | {'Frames':<7} | {'FPS':<7} | {'Track IDs':<10} | {'Pose Updates':<12}"
    print(header)
    print("-" * 90)

    for r in results:
        det_tr = r.get("detected_tracks", 0)
        tracks_cnt = len(det_tr) if isinstance(det_tr, (list, set, dict)) else det_tr
        print(f"{r['scenario_id']:<4} | {r['category']:<40} | {r['frames']:<7} | {r['fps']:<7.1f} | {tracks_cnt:<10} | {r['pose_updates']:<12}")

    print("=" * 90)
    print(f"🎉 Đã lưu tất cả 5 video output tại: {out_dir.resolve()}")
    
    # Save benchmark json report
    report_json_path = out_dir / "v8_3_benchmark_results.json"
    with open(report_json_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    print(f"📝 Báo cáo chi tiết JSON lưu tại: {report_json_path}")


if __name__ == "__main__":
    main()

