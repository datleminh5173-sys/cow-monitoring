"""Extract evenly spaced video frames for manual detection / pose annotation."""
import argparse
import sys
from pathlib import Path
import cv2

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

def extract_single_video(source_path: Path, out_dir: Path, every_seconds: float = None, num_samples: int = 12):
    out_dir.mkdir(parents=True, exist_ok=True)
    cap = cv2.VideoCapture(str(source_path))
    if not cap.isOpened():
        print(f"[ERROR] Cannot open video: {source_path}")
        return 0

    fps = cap.get(cv2.CAP_PROP_FPS) or 20.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    if every_seconds is not None and every_seconds > 0:
        step = max(1, int(fps * every_seconds))
        sample_indices = list(range(0, total_frames, step))
    else:
        # Divide total duration evenly into num_samples
        step = max(1, total_frames // max(1, num_samples))
        sample_indices = [i * step for i in range(num_samples) if i * step < total_frames]

    saved = 0
    for idx, frame_no in enumerate(sample_indices):
        minute_mark = int(frame_no / fps / 60.0)
        second_mark = int((frame_no / fps) % 60.0)

        cap.set(cv2.CAP_PROP_POS_FRAMES, frame_no)
        ok, frame = cap.read()
        if not ok or frame is None:
            continue

        out_name = f"{source_path.stem}_{minute_mark:02d}m{second_mark:02d}s_frame{frame_no:06d}.jpg"
        path = out_dir / out_name
        cv2.imwrite(str(path), frame, [cv2.IMWRITE_JPEG_QUALITY, 95])
        saved += 1

    cap.release()
    print(f" -> {source_path.name}: duration={total_frames/fps/60:.1f}m, extracted={saved} frames to {out_dir}")
    return saved

def main():
    p = argparse.ArgumentParser(description="Extract evenly spaced video frames.")
    p.add_argument("--source", type=Path, required=True, help="Path to video file or directory of videos")
    p.add_argument("--out", type=Path, required=True, help="Output directory")
    p.add_argument("--every-seconds", type=float, default=None, help="Extract 1 frame every N seconds")
    p.add_argument("--every-minutes", type=float, default=None, help="Extract 1 frame every N minutes (e.g., 5.0)")
    p.add_argument("--num-samples", type=int, default=12, help="Number of evenly spaced samples per video (default: 12)")
    a = p.parse_args()

    every_sec = a.every_seconds
    if a.every_minutes is not None:
        every_sec = a.every_minutes * 60.0

    if a.source.is_dir():
        videos = sorted(list(a.source.glob("*.mp4")) + list(a.source.glob("*.avi")))
        print(f"Found {len(videos)} videos in {a.source}")
        total = 0
        for v in videos:
            total += extract_single_video(v, a.out, every_seconds=every_sec, num_samples=a.num_samples)
        print(f"\n[DONE] Total extracted: {total} frames")
    else:
        extract_single_video(a.source, a.out, every_seconds=every_sec, num_samples=a.num_samples)

if __name__ == "__main__":
    main()

