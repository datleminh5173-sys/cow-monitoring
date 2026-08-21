"""Create one deduplicated, provenance-tracked video library.

Files are hard-linked when source and destination share a filesystem. A copy
is used only when hard-linking is unavailable. Duplicate content is recorded
in the manifest but stored once in ``all/``.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import shutil
from pathlib import Path


VIDEO_EXTS = {".mp4", ".avi", ".mov", ".mkv", ".webm", ".m4v"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("data/sources/videos"))
    parser.add_argument("--archive", type=Path, default=Path(r"D:\archive (1)"))
    return parser.parse_args()


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(4 * 1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def safe_name(value: str) -> str:
    value = re.sub(r"[^A-Za-z0-9_.-]+", "_", value).strip("_.")
    return value[:100] or "video"


def link_or_copy(source: Path, destination: Path) -> str:
    try:
        os.link(source, destination)
        return "hardlink"
    except OSError:
        shutil.copy2(source, destination)
        return "copy"


def video_sources(archive: Path) -> list[tuple[str, Path]]:
    roots = [
        ("raw_cow", Path("data/sources/videos/general_cattle")),
        ("cattleface_rgbt", Path("data/sources/cattleface_rgbt/videos")),
        ("zenodo_barn", Path("data/sources/zenodo_barn_videos")),
        (
            "cbvd5_base",
            Path("data/sources/cbvd5_cow_behavior/extracted/videos/videos"),
        ),
        (
            "cbvd5_add",
            Path("data/sources/cbvd5_cow_behavior/extracted/videos_add/videos"),
        ),
        ("cbvd5_base", archive / "videos" / "videos"),
        ("cbvd5_add", archive / "videos_add" / "videos"),
        (
            "lameness_download",
            Path("data/sources/external_sources/downloads/cattle_lameness_video_binary"),
        ),
        (
            "lameness_prepared",
            Path("data/sources/videos/lameness_research/clips"),
        ),
    ]
    output: list[tuple[str, Path]] = []
    for category, root in roots:
        if not root.exists():
            continue
        output.extend(
            (category, path)
            for path in sorted(root.rglob("*"))
            if path.is_file() and path.suffix.lower() in VIDEO_EXTS
        )
    return output


def main() -> None:
    args = parse_args()
    out = args.out.resolve()
    library = out / "all"
    library.mkdir(parents=True, exist_ok=True)

    rows: list[dict[str, object]] = []
    by_hash: dict[str, Path] = {}
    for index, (category, source) in enumerate(video_sources(args.archive), start=1):
        digest = sha256(source)
        duplicate = digest in by_hash
        if duplicate:
            destination = by_hash[digest]
            storage = "duplicate"
        else:
            filename = f"{category}__{safe_name(source.stem)}__{digest[:12]}{source.suffix.lower()}"
            destination = library / filename
            storage = "existing" if destination.exists() else link_or_copy(source, destination)
            by_hash[digest] = destination
        rows.append(
            {
                "category": category,
                "source": str(source.resolve()),
                "library_path": destination.relative_to(out).as_posix(),
                "sha256": digest,
                "size_bytes": source.stat().st_size,
                "duplicate": duplicate,
                "storage": storage,
            }
        )
        if index % 100 == 0:
            print(f"Indexed {index} videos", flush=True)

    fieldnames = list(rows[0]) if rows else []
    with (out / "manifest.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    summary = {
        "source_files": len(rows),
        "unique_videos": len(by_hash),
        "duplicates": len(rows) - len(by_hash),
        "categories": {
            category: sum(row["category"] == category for row in rows)
            for category in sorted({str(row["category"]) for row in rows})
        },
    }
    (out / "manifest.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()

