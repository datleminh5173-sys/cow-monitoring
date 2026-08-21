"""Download a compact, labelled CVB Stage-4 behaviour dataset from CSIRO.

The upstream CVB collection is 15 GB (225,829 frames).  This downloader keeps
evenly spaced annotated frames from every source clip, while keeping complete
source-video groups in a single split.  It does *not* create lameness labels.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import time
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path

import yaml
from PIL import Image


BASE = "https://data.csiro.au/dap/ws/v2/collections/58916"
HEADERS = {"User-Agent": "cow-monitoring/1.0", "Accept": "application/json"}


def get_json(url: str) -> dict:
    request = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=90) as response:
        return json.load(response)


def download(url: str, destination: Path) -> None:
    request = urllib.request.Request(url, headers={"User-Agent": HEADERS["User-Agent"]})
    with urllib.request.urlopen(request, timeout=90) as response, destination.open("wb") as handle:
        shutil.copyfileobj(response, handle)


def listing(folder: str, size: int = 500) -> list[dict]:
    query = urllib.parse.urlencode({"folder": folder, "size": size, "page": 1, "q": "", "sb": "filename", "so": "ASC"})
    return get_json(f"{BASE}/files?{query}")["file"]


def split_for(video: str) -> str:
    bucket = int(hashlib.sha256(video.encode("utf-8")).hexdigest(), 16) % 10
    return "test" if bucket == 0 else "val" if bucket == 1 else "train"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("data/active/stage4/cvb11_actions"))
    parser.add_argument("--frames-per-video", type=int, default=10)
    parser.add_argument("--max-videos", type=int, default=None, help="For a small smoke test only.")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    if args.out.exists():
        raise SystemExit(f"Output already exists: {args.out}")
    if args.frames_per_video < 1:
        raise SystemExit("--frames-per-video must be positive")

    folders = get_json(f"{BASE}/folders")["folders"][0]["folders"]
    raw = next(folder for folder in folders if folder["name"] == "raw_frames")
    videos = sorted(folder["name"] for folder in raw["folders"])
    if args.max_videos:
        videos = videos[: args.max_videos]

    for split in ("train", "val", "test"):
        (args.out / "images" / split).mkdir(parents=True)
        (args.out / "labels" / split).mkdir(parents=True)

    class_ids: dict[str, int] = {}
    class_counts: Counter[str] = Counter()
    split_counts: Counter[str] = Counter()
    kept = 0
    skipped_invalid = 0
    manifest: list[dict] = []

    for number, video in enumerate(videos, start=1):
        annotation_folder = f"annotations/{video}/annotations"
        annotation_files = listing(annotation_folder, size=5)
        if len(annotation_files) != 1:
            raise RuntimeError(f"Expected one annotation JSON for {video}, got {len(annotation_files)}")
        coco = get_json(annotation_files[0]["link"]["href"])
        image_by_id = {image["id"]: image for image in coco["images"]}
        anns_by_image: dict[int, list[dict]] = defaultdict(list)
        for annotation in coco["annotations"]:
            behavior = str(annotation.get("attributes", {}).get("behavior", "")).strip().lower()
            if behavior and annotation.get("image_id") in image_by_id:
                annotation["_behavior"] = behavior
                anns_by_image[annotation["image_id"]].append(annotation)

        eligible = sorted(anns_by_image)
        if not eligible:
            continue
        positions = sorted({round(index * (len(eligible) - 1) / max(args.frames_per_video - 1, 1)) for index in range(args.frames_per_video)})
        selected_ids = [eligible[position] for position in positions]
        source_files = {Path(item["filename"]).name: item for item in listing(f"raw_frames/{video}")}
        split = split_for(video)

        for image_id in selected_ids:
            image_meta = image_by_id[image_id]
            source_name = Path(image_meta["file_name"]).name
            source = source_files.get(source_name)
            if not source:
                raise RuntimeError(f"Missing source frame {source_name} for {video}")
            output_stem = f"cvb_{video}_{Path(source_name).stem}"
            image_path = args.out / "images" / split / f"{output_stem}.jpg"
            download(source["link"]["href"], image_path)
            try:
                with Image.open(image_path) as opened:
                    width, height = opened.size
                    opened.verify()
            except Exception:
                image_path.unlink(missing_ok=True)
                skipped_invalid += 1
                continue
            if (width, height) != (image_meta["width"], image_meta["height"]):
                image_path.unlink(missing_ok=True)
                skipped_invalid += 1
                continue

            lines: list[str] = []
            for annotation in anns_by_image[image_id]:
                behavior = annotation["_behavior"]
                if behavior not in class_ids:
                    class_ids[behavior] = len(class_ids)
                x, y, box_width, box_height = (float(value) for value in annotation["bbox"])
                x1, y1 = max(0.0, x), max(0.0, y)
                x2, y2 = min(width, x + box_width), min(height, y + box_height)
                if x2 <= x1 or y2 <= y1:
                    skipped_invalid += 1
                    continue
                values = ((x1 + x2) / 2 / width, (y1 + y2) / 2 / height, (x2 - x1) / width, (y2 - y1) / height)
                lines.append(f"{class_ids[behavior]} " + " ".join(f"{value:.6f}" for value in values))
                class_counts[behavior] += 1
            if not lines:
                image_path.unlink(missing_ok=True)
                continue
            (args.out / "labels" / split / f"{output_stem}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
            split_counts[split] += 1
            kept += 1
            manifest.append({"video": video, "split": split, "source_frame": source_name, "image": image_path.as_posix(), "annotations": len(lines)})
        print(f"[{number}/{len(videos)}] {video}: kept {len(selected_ids)} candidate frames", flush=True)
        time.sleep(0.05)

    config = {"path": args.out.as_posix(), "train": "images/train", "val": "images/val", "test": "images/test", "names": {index: name for name, index in class_ids.items()}}
    (args.out / "data.yaml").write_text(yaml.safe_dump(config, sort_keys=False), encoding="utf-8")
    source = {
        "name": "CVB_cattle_visual_behaviors_compact",
        "source_url": "https://doi.org/10.25919/3g3t-p068",
        "license": "CC-BY-NC-SA-4.0",
        "purpose": "Stage 4 visible behavior detection only; not lameness diagnosis.",
        "selection": f"{args.frames_per_video} evenly spaced annotated frames per source video",
        "split_policy": "all selected frames from one source video stay in one split",
        "videos": len(videos), "images": kept, "classes": class_ids,
        "class_instances": dict(class_counts), "split_images": dict(split_counts), "invalid_items_skipped": skipped_invalid,
    }
    (args.out / "source.json").write_text(json.dumps(source, indent=2) + "\n", encoding="utf-8")
    (args.out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(source, indent=2))


if __name__ == "__main__":
    main()

