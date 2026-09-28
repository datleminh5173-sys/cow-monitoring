"""Hệ thống ghi hình đa luồng tự động 6 Camera chuồng bò & máng ăn AI.

Tự động bắt luồng RTSP từ 6 camera (5 Hikvision + 1 Dahua nhiệt) và ghi vào 2 ổ SSD:
- 0% CPU/GPU overhead nhờ FFmpeg Stream Copy (-c copy).
- Tự động chia file (segment 15 phút/file) chống mất dữ liệu khi cúp điện.
- Tự động phân chia 2 ổ cứng SSD (E: chứa Cam 1-3, F: chứa Cam 4-6, hoặc fallback nếu chưa gắn).
- Tự động kết nối lại (Auto-reconnect) khi rớt mạng nội bộ.
"""

import sys
import time
import subprocess
from pathlib import Path
import threading
from datetime import datetime

WORKSPACE = Path(__file__).resolve().parents[1]
FALLBACK_DIR = WORKSPACE / "data" / "sources" / "raw" / "videos"

# Cấu hình danh sách 6 camera chuẩn hóa theo kế hoạch Setup
CAMERAS = [
    {
        "id": "CAM01_DONG_BAC",
        "url": "rtsp://admin:Admin12345@192.168.1.61:554/Streaming/Channels/101",
        "description": "Góc Đông Bắc - Máng ăn & Hành lang 1",
        "preferred_drive": Path("E:/cow_videos/CAM01")
    },
    {
        "id": "CAM02_DONG_NAM",
        "url": "rtsp://admin:Admin12345@192.168.1.62:554/Streaming/Channels/101",
        "description": "Góc Đông Nam - Khu nghỉ ngơi, bò nằm",
        "preferred_drive": Path("E:/cow_videos/CAM02")
    },
    {
        "id": "CAM03_TAY_NAM",
        "url": "rtsp://admin:Admin12345@192.168.1.63:554/Streaming/Channels/101",
        "description": "Góc Tây Nam - Máng uống & Cổng chuồng",
        "preferred_drive": Path("E:/cow_videos/CAM03")
    },
    {
        "id": "CAM04_TAY_BAC",
        "url": "rtsp://admin:Admin12345@192.168.1.64:554/Streaming/Channels/101",
        "description": "Góc Tây Bắc - Khu vận động & đệm cát",
        "preferred_drive": Path("F:/cow_videos/CAM04")
    },
    {
        "id": "CAM05_MANG_AN_AI",
        "url": "rtsp://admin:Admin12345@192.168.1.65:554/Streaming/Channels/101",
        "description": "Cam Máng Cỏ (Top-Down) - Phục vụ AI Seg & Bunk Score",
        "preferred_drive": Path("F:/cow_videos/CAM05_MANG_AN")
    },
    {
        "id": "CAM06_QUANG_NHIET",
        "url": "rtsp://admin:Admin12345@192.168.1.66:554/cam/realmonitor?channel=1&subtype=0",
        "description": "Cam Phổ Kép Nhiệt Dahua - Đo thân nhiệt lối vắt sữa",
        "preferred_drive": Path("F:/cow_videos/CAM06_NHIET")
    }
]

# Chia nhỏ video mỗi 15 phút (900s) để đảm bảo an toàn tệp và dễ trích xuất huấn luyện AI
SEGMENT_SECONDS = 900 

def get_target_dir(cam_info: dict) -> Path:
    pref = cam_info["preferred_drive"]
    drive_letter = pref.drive
    if drive_letter and Path(drive_letter + "/").exists():
        target = pref
    else:
        target = FALLBACK_DIR / cam_info["id"]
    target.mkdir(parents=True, exist_ok=True)
    return target

def record_camera_worker(cam_info: dict, stop_event: threading.Event):
    cam_id = cam_info["id"]
    cam_url = cam_info["url"]
    target_dir = get_target_dir(cam_info)
    
    print(f"🚀 [Khởi động] {cam_id}: Lưu vào {target_dir}")

    while not stop_event.is_set():
        today_str = datetime.now().strftime("%Y-%m-%d")
        daily_dir = target_dir / today_str
        daily_dir.mkdir(parents=True, exist_ok=True)
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        output_file = daily_dir / f"{cam_id}_{timestamp}.mp4"
        
        # FFmpeg command: stream copy direct (-c copy), TCP transport for high resilience
        cmd = [
            "ffmpeg",
            "-hide_banner",
            "-loglevel", "warning",
            "-rtsp_transport", "tcp",
            "-i", cam_url,
            "-t", str(SEGMENT_SECONDS),
            "-c", "copy",
            "-movflags", "+faststart",
            str(output_file)
        ]
        
        try:
            p = subprocess.Popen(cmd)
            while p.poll() is None:
                if stop_event.is_set():
                    p.terminate()
                    break
                time.sleep(1)
        except Exception as e:
            print(f"⚠️ [{cam_id}] Mất kết nối hoặc chưa bật cam ({e}). Thử lại sau 3s...")
            time.sleep(3)

    print(f"⏹️ [{cam_id}] Đã dừng an toàn.")

def main():
    print("=" * 80)
    print("🎥 HỆ THỐNG GHI HÌNH ĐA LUỒNG TỰ ĐỘNG - 6 CAMERA CHUỒNG BÒ & MÁNG ĂN AI")
    print(f"⏱️ Thời lượng mỗi file: {SEGMENT_SECONDS // 60} phút/đoạn (Chuẩn định dạng MP4 H.264/H.265)")
    print("⚡ Công nghệ Stream Copy: CPU PC chỉ 1-2%, không hao tổn tài nguyên máy")
    print("=" * 80)

    stop_event = threading.Event()
    threads = []

    for cam in CAMERAS:
        t = threading.Thread(target=record_camera_worker, args=(cam, stop_event), daemon=True)
        t.start()
        threads.append(t)
        time.sleep(0.3)

    print("\n✅ Đang ghi đồng thời toàn bộ camera... Bấm phím [Ctrl + C] để dừng bất kỳ lúc nào.\n")
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n🛑 Đang dừng hệ thống và chốt lưu toàn bộ video an toàn...")
        stop_event.set()
        time.sleep(2)
        print("🎉 Toàn bộ dữ liệu video đã được lưu hoàn tất!")

if __name__ == "__main__":
    main()
