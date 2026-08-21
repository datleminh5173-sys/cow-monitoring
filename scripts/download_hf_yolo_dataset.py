"""Download only image and label files from a Hugging Face YOLO dataset."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", required=True, help="Dataset repository, e.g. org/name")
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--revision", default="main")
    return parser.parse_args()


def read_json(url: str) -> list[dict]:
    with urlopen(url) as response:
        return json.load(response)


def main() -> None:
    args = parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    api = f"https://huggingface.co/api/datasets/{args.repo}/tree/{args.revision}?recursive=true&expand=false"
    files = read_json(api)
    allowed_prefixes = ("train/images/", "train/labels/", "valid/images/", "valid/labels/", "test/images/", "test/labels/")
    selected = [item["path"] for item in files if item.get("type") == "file" and item["path"].startswith(allowed_prefixes)]
    if not selected:
        raise SystemExit("No YOLO image or label files found.")

    downloaded = 0
    for index, relative_path in enumerate(selected, start=1):
        destination = args.out / relative_path
        if destination.exists() and destination.stat().st_size > 0:
            continue
        destination.parent.mkdir(parents=True, exist_ok=True)
        url = f"https://huggingface.co/datasets/{args.repo}/resolve/{args.revision}/{quote(relative_path)}?download=true"
        with urlopen(url) as response:
            destination.write_bytes(response.read())
        downloaded += 1
        if index % 100 == 0 or index == len(selected):
            print(f"Checked {index}/{len(selected)} files, downloaded {downloaded}", flush=True)

    print(f"Saved {len(selected)} files to {args.out}; downloaded {downloaded} this run")


if __name__ == "__main__":
    main()

