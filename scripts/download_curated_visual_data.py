"""Download selected visual cattle datasets without cloning their source repositories.

The downloader keeps raw data under data/sources and writes a manifest of the
files selected. It intentionally excludes source code, notebooks, and model
weights.
"""

from __future__ import annotations

import concurrent.futures
import hashlib
import json
import shutil
import tarfile
import time
import urllib.request
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "data" / "sources"


def download(url: str, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    partial = destination.with_suffix(destination.suffix + ".part")
    start = partial.stat().st_size if partial.exists() else 0
    headers = {"User-Agent": "cow-monitoring-data-downloader/1.0"}
    if start:
        headers["Range"] = f"bytes={start}-"
    request = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(request, timeout=120) as response:
        mode = "ab" if start and response.status == 206 else "wb"
        with partial.open(mode) as output:
            shutil.copyfileobj(response, output, length=4 * 1024 * 1024)
    for attempt in range(8):
        try:
            partial.replace(destination)
            return
        except PermissionError:
            if attempt == 7:
                raise
            time.sleep(1.0)


def safe_extract_tar(archive: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    root = destination.resolve()
    with tarfile.open(archive) as tar:
        members = []
        for member in tar.getmembers():
            target = (destination / member.name).resolve()
            if target != root and root not in target.parents:
                raise RuntimeError(f"Unsafe tar member: {member.name}")
            members.append(member)
        tar.extractall(destination, members=members)


def safe_extract_zip(archive: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    root = destination.resolve()
    with zipfile.ZipFile(archive) as zf:
        for name in zf.namelist():
            target = (destination / name).resolve()
            if target != root and root not in target.parents:
                raise RuntimeError(f"Unsafe zip member: {name}")
        zf.extractall(destination)


def hf_files(repo: str) -> list[dict]:
    url = f"https://huggingface.co/api/datasets/{repo}/tree/main?recursive=true&expand=false&limit=1000"
    files: list[dict] = []
    while url:
        request = urllib.request.Request(url, headers={"User-Agent": "cow-monitoring-data-downloader/1.0"})
        with urllib.request.urlopen(request, timeout=120) as response:
            files.extend(json.load(response))
            next_link = response.headers.get("Link", "")
        url = ""
        for link in next_link.split(","):
            if 'rel="next"' in link:
                url = link.split("<", 1)[1].split(">", 1)[0]
                break
    return files


def download_mount() -> dict:
    repo = "eelianafang/MOUNT-Cattle"
    selected = [
        item for item in hf_files(repo)
        if item.get("type") == "file"
        and (
            item.get("path", "").startswith("images/")
            or item.get("path", "").startswith("annotations/")
            and item.get("path", "").endswith(".jsonl")
        )
    ]
    out = SOURCES / "mount_cattle"

    def fetch(item: dict) -> str:
        relative = Path(item["path"])
        destination = out / relative
        if destination.is_file() and destination.stat().st_size == item.get("size", -1):
            return "skipped"
        url = f"https://huggingface.co/datasets/{repo}/resolve/main/{urllib.parse.quote(item['path'])}?download=true"
        download(url, destination)
        return "downloaded"

    # Import locally so the rest of the script has no dependency on requests.
    import urllib.parse

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        statuses = list(pool.map(fetch, selected))
    return {"repo": repo, "files": len(selected), "downloaded": statuses.count("downloaded"), "skipped": statuses.count("skipped")}


def download_hf_archives() -> dict:
    repo = "tonyFang04/8-calves"
    selected_names = {"data/video.tar", "data/amfeed.tar", "data/pmfeed.tar"}
    selected = [item for item in hf_files(repo) if item.get("type") == "file" and item.get("path") in selected_names]
    out = SOURCES / "8_calves"
    downloaded = 0
    for item in selected:
        destination = out / Path(item["path"]).name
        valid_archive = False
        if destination.is_file() and destination.stat().st_size > 0:
            try:
                with tarfile.open(destination) as archive:
                    archive.next()
                valid_archive = True
            except (OSError, tarfile.TarError):
                valid_archive = False
        if not valid_archive:
            url = f"https://huggingface.co/datasets/{repo}/resolve/main/{item['path']}?download=true"
            download(url, destination)
            downloaded += 1
        extract_dir = out / destination.stem
        if not extract_dir.exists():
            safe_extract_tar(destination, extract_dir)
    return {"repo": repo, "archives": len(selected), "downloaded": downloaded}


def download_zenodo() -> dict:
    api_url = "https://zenodo.org/api/records/20426189"
    request = urllib.request.Request(api_url, headers={"User-Agent": "cow-monitoring-data-downloader/1.0"})
    with urllib.request.urlopen(request, timeout=120) as response:
        record = json.load(response)
    file_info = next(item for item in record["files"] if item["key"] == "CowAnalysis_Dataset.zip")
    out = SOURCES / "zenodo_dairy_behaviour"
    archive = out / file_info["key"]
    downloaded = False
    if not archive.is_file() or archive.stat().st_size != file_info["size"]:
        download(file_info["links"]["self"], archive)
        downloaded = True
    extracted = out / "extracted"
    if not extracted.exists():
        safe_extract_zip(archive, extracted)
    return {"record": 20426189, "file": file_info["key"], "downloaded": downloaded}


def download_mmcows_visual() -> dict:
    """Fetch only MmCows visual data; never clone its repository or code."""
    repo = "neis-lab/mmcows"
    out = SOURCES / "mmcows"
    archive = out / "visual_data.zip"
    url = f"https://huggingface.co/datasets/{repo}/resolve/main/visual_data.zip?download=true"
    downloaded = False
    if not archive.exists():
        download(url, archive)
        downloaded = True
    extracted = out / "visual_data"
    if not extracted.exists():
        safe_extract_zip(archive, extracted)
    return {"repo": repo, "file": "visual_data.zip", "downloaded": downloaded}


def main() -> None:
    SOURCES.mkdir(parents=True, exist_ok=True)
    manifest = {
        "mount_cattle": download_mount(),
        "8_calves": download_hf_archives(),
        "zenodo_dairy_behaviour": download_zenodo(),
        "mmcows_visual": download_mmcows_visual(),
    }
    (SOURCES / "curated_visual_download_manifest.json").write_text(
        json.dumps(manifest, indent=2), encoding="utf-8"
    )
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()

