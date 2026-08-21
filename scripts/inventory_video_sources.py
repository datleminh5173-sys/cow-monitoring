"""Inventory videos and render evenly spaced review contact sheets."""

from __future__ import annotations

import argparse
import csv
import json
import math
from pathlib import Path

import cv2
from PIL import Image, ImageDraw, ImageFont


VIDEO_SUFFIXES = {".mp4", ".avi", ".mov", ".mkv", ".webm", ".m4v"}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True, type=Path)
    parser.add_argument("--report", required=True, type=Path)
    parser.add_argument("--sheets", required=True, type=Path)
    parser.add_argument("--samples", type=int, default=5)
    args = parser.parse_args()

    videos = sorted(path for path in args.source.rglob("*") if path.suffix.lower() in VIDEO_SUFFIXES)
    rows: list[dict] = []
    thumbs: list[tuple[str, int, Image.Image]] = []
    for video in videos:
        cap = cv2.VideoCapture(str(video))
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        duration = frames / fps if frames > 0 else 0.0
        positions = [round((index + 0.5) * frames / args.samples) for index in range(args.samples)]
        read = 0
        for frame_no in positions:
            cap.set(cv2.CAP_PROP_POS_FRAMES, min(max(frame_no, 0), max(frames - 1, 0)))
            ok, frame = cap.read()
            if not ok:
                continue
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            thumbs.append((video.name, frame_no, Image.fromarray(rgb)))
            read += 1
        cap.release()
        rows.append(
            {
                "path": video.as_posix(),
                "name": video.name,
                "frames": frames,
                "fps": round(fps, 6),
                "duration_seconds": round(duration, 3),
                "width": width,
                "height": height,
                "review_samples": read,
            }
        )

    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    args.sheets.mkdir(parents=True, exist_ok=True)
    tile_w, tile_h, caption_h = 360, 240, 38
    columns, rows_per_sheet = 4, 4
    per_sheet = columns * rows_per_sheet
    font = ImageFont.load_default(size=14)
    for sheet_index in range(math.ceil(len(thumbs) / per_sheet)):
        subset = thumbs[sheet_index * per_sheet : (sheet_index + 1) * per_sheet]
        sheet = Image.new("RGB", (columns * tile_w, rows_per_sheet * (tile_h + caption_h)), "white")
        for index, (name, frame_no, image) in enumerate(subset):
            image.thumbnail((tile_w, tile_h))
            canvas = Image.new("RGB", (tile_w, tile_h), "#222222")
            x0, y0 = (tile_w - image.width) // 2, (tile_h - image.height) // 2
            canvas.paste(image, (x0, y0))
            row, column = divmod(index, columns)
            x, y = column * tile_w, row * (tile_h + caption_h)
            sheet.paste(canvas, (x, y))
            ImageDraw.Draw(sheet).text((x + 4, y + tile_h + 2), f"{name}\nframe {frame_no}", fill="black", font=font)
        sheet.save(args.sheets / f"video_review_{sheet_index + 1:02d}.jpg", quality=90)

    print(f"Videos: {len(videos)}")
    print(f"Duration hours: {sum(row['duration_seconds'] for row in rows) / 3600:.3f}")
    print(f"Review frames: {len(thumbs)}")


if __name__ == "__main__":
    main()

