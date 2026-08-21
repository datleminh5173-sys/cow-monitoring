"""Render contact sheets for manual review of a non-cow audit report."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("report", type=Path)
    parser.add_argument("output_dir", type=Path)
    parser.add_argument("--min-conf", type=float, default=0.20)
    parser.add_argument("--columns", type=int, default=4)
    parser.add_argument("--rows", type=int, default=4)
    args = parser.parse_args()

    report = json.loads(args.report.read_text(encoding="utf-8"))
    flags = [
        flag
        for flag in report["flags"]
        if any(item["confidence"] >= args.min_conf for item in flag["detections"])
    ]
    flags.sort(
        key=lambda flag: max(item["confidence"] for item in flag["detections"]),
        reverse=True,
    )
    args.output_dir.mkdir(parents=True, exist_ok=True)
    tile_w, tile_h, caption_h = 400, 300, 42
    per_sheet = args.columns * args.rows
    font = ImageFont.load_default(size=15)

    for sheet_index in range(math.ceil(len(flags) / per_sheet)):
        subset = flags[sheet_index * per_sheet : (sheet_index + 1) * per_sheet]
        sheet = Image.new("RGB", (args.columns * tile_w, args.rows * (tile_h + caption_h)), "white")
        for tile_index, flag in enumerate(subset):
            image_path = Path(flag["image"])
            with Image.open(image_path) as original:
                original = original.convert("RGB")
                scale = min(tile_w / original.width, tile_h / original.height)
                resized = original.resize((round(original.width * scale), round(original.height * scale)))
                canvas = Image.new("RGB", (tile_w, tile_h), "#202020")
                left = (tile_w - resized.width) // 2
                top = (tile_h - resized.height) // 2
                canvas.paste(resized, (left, top))
                draw = ImageDraw.Draw(canvas)
                labels = []
                for detection in flag["detections"]:
                    if detection["confidence"] < args.min_conf:
                        continue
                    x1, y1, x2, y2 = detection["xyxy"]
                    box = (
                        left + round(x1 * scale),
                        top + round(y1 * scale),
                        left + round(x2 * scale),
                        top + round(y2 * scale),
                    )
                    draw.rectangle(box, outline="#ff3030", width=4)
                    labels.append(f'{detection["class"]} {detection["confidence"]:.2f}')

            row, column = divmod(tile_index, args.columns)
            x, y = column * tile_w, row * (tile_h + caption_h)
            sheet.paste(canvas, (x, y))
            caption = f'{sheet_index * per_sheet + tile_index + 1}: {image_path.name}\n{", ".join(labels)}'
            ImageDraw.Draw(sheet).text((x + 4, y + tile_h + 3), caption, fill="black", font=font)
        sheet.save(args.output_dir / f"non_cow_review_{sheet_index + 1:02d}.jpg", quality=92)

    print(f"Rendered {len(flags)} flagged images into {math.ceil(len(flags) / per_sheet)} sheets")


if __name__ == "__main__":
    main()

