"""Extract evenly spaced video frames (every 5 minutes = 12 frames per 1-hour video)
for the zenodo_barn videos.
"""
import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import argparse
import time
from pathlib import Path
import cv2

def extract_frames_from_video(video_path: Path, output_dir: Path, interval_minutes: float = 5.0, max_samples: int = 12):
    output_dir.mkdir(parents=True, exist_ok=True)
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        print(f"[ERROR] Could not open video: {video_path}")
        return 0

    fps = cap.get(cv2.CAP_PROP_FPS) or 20.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration_sec = total_frames / fps
    duration_min = duration_sec / 60.0

    interval_sec = interval_minutes * 60.0
    interval_frames = max(1, int(fps * interval_sec))

    print(f"\nProcessing video: {video_path.name}")
    print(f" - Duration: {duration_min:.2f} min ({total_frames} frames @ {fps:.2f} FPS)")
    print(f" - Sampling interval: Every {interval_minutes} minutes ({interval_sec:.0f}s / {interval_frames} frames)")

    saved_count = 0
    for idx in range(max_samples):
        frame_no = idx * interval_frames
        if frame_no >= total_frames:
            break

        minute_mark = int(frame_no / fps / 60.0)
        second_mark = int((frame_no / fps) % 60.0)

        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
        ok, frame = cap.read()
        if not ok or frame is None:
            print(f"   [WARNING] Could not read frame at index {frame_no}")
            break

        out_name = f"{video_path.stem}_{minute_mark:02d}m{second_mark:02d}s_frame{frame_no:06d}.jpg"
        out_path = output_dir / out_name
        cv2.imwrite(str(out_path), frame, [cv2.IMWRITE_JPEG_QUALITY, 95])
        saved_count += 1
        print(f"   Saved [{saved_count:02d}/{max_samples}]: {out_name} ({frame.shape[1]}x{frame.shape[0]})")

    cap.release()
    return saved_count

def main():
    parser = argparse.ArgumentParser(description="Extract 5-minute interval frames from zenodo_barn videos.")
    parser.add_argument("--videos-dir", type=Path, default=Path(r"D:\cow-monitoring\data\sources\videos\all"),
                        help="Directory containing the video files")
    parser.add_argument("--out-dir", type=Path, default=Path(r"D:\cow-monitoring\data\sources\zenodo_extracted_5min_frames"),
                        help="Output directory for extracted frame images")
    parser.add_argument("--interval-min", type=float, default=5.0, help="Sampling interval in minutes (default: 5.0)")
    parser.add_argument("--max-samples", type=int, default=12, help="Max frames to extract per video (default: 12)")
    args = parser.parse_args()

    zenodo_videos = sorted(list(args.videos_dir.glob("zenodo_barn*.mp4")))
    if not zenodo_videos:
        print(f"[ERROR] No zenodo_barn*.mp4 videos found in {args.videos_dir}")
        return

    print("=========================================================")
    print(" EXTRACTING EVENLY SPACED FRAMES (5-MIN INTERVAL)")
    print(f" Source Directory: {args.videos_dir.resolve()}")
    print(f" Output Directory: {args.out_dir.resolve()}")
    print(f" Found {len(zenodo_videos)} videos matching zenodo_barn*.mp4")
    print("=========================================================")

    t0 = time.time()
    total_saved = 0
    for video_path in zenodo_videos:
        count = extract_frames_from_video(
            video_path,
            args.out_dir,
            interval_minutes=args.interval_min,
            max_samples=args.max_samples
        )
        total_saved += count

    elapsed = time.time() - t0
    print("\n=========================================================")
    print(f" FINISHED FRAME EXTRACTION")
    print(f" Total Extracted Frames: {total_saved}")
    print(f" Time Taken: {elapsed:.2f} seconds")
    print(f" Saved to: {args.out_dir.resolve()}")
    print("=========================================================")

if __name__ == "__main__":
    main()

