"""Download and extract the CEID-D (Cow Ear Tag Detection) dataset from Kaggle."""

from __future__ import annotations

import os
import sys
import time
import urllib.request
import zipfile
from pathlib import Path

URL = "https://www.kaggle.com/api/v1/datasets/download/fandaoerji/cow-eartag-detection-dataset"
DEST_DIR = Path("d:/cow-monitoring/data/sources/ear_tag")
ZIP_PATH = DEST_DIR / "cow_eartag_detection_dataset.zip"
EXTRACT_DIR = DEST_DIR / "detection_dataset"


def download_dataset() -> None:
    DEST_DIR.mkdir(parents=True, exist_ok=True)
    
    if EXTRACT_DIR.exists() and any(EXTRACT_DIR.iterdir()):
        print(f"Extraction directory already exists and not empty: {EXTRACT_DIR}")
        return

    # Check if complete zip already exists
    if ZIP_PATH.exists():
        print(f"Zip file already exists ({ZIP_PATH.stat().st_size} bytes). Testing integrity...")
        try:
            with zipfile.ZipFile(ZIP_PATH, 'r') as zf:
                bad_file = zf.testzip()
                if bad_file is None:
                    print("Zip file is valid! Proceeding to extract...")
                    extract_dataset()
                    return
                else:
                    print(f"Zip corrupted at file: {bad_file}. Re-downloading...")
        except Exception as e:
            print(f"Zip invalid ({e}). Re-downloading...")

    print(f"Starting download from: {URL}")
    print(f"Destination: {ZIP_PATH}")
    
    req = urllib.request.Request(URL, headers={"User-Agent": "cow-monitoring/1.0"})
    t0 = time.time()
    
    with urllib.request.urlopen(req, timeout=60) as resp, open(ZIP_PATH, "wb") as f:
        total_size = int(resp.headers.get("Content-Length", 0))
        print(f"Total file size: {total_size / (1024**3):.2f} GB ({total_size:,} bytes)")
        
        chunk_size = 4 * 1024 * 1024  # 4 MB chunks
        downloaded = 0
        last_log_time = time.time()
        last_downloaded = 0

        while True:
            chunk = resp.read(chunk_size)
            if not chunk:
                break
            f.write(chunk)
            downloaded += len(chunk)
            
            now = time.time()
            if now - last_log_time >= 10.0 or downloaded == total_size:  # log every 10s
                elapsed = now - t0
                speed = (downloaded - last_downloaded) / (now - last_log_time) / (1024 * 1024) if (now - last_log_time) > 0 else 0
                pct = (downloaded / total_size * 100) if total_size > 0 else 0
                remaining = (total_size - downloaded) / (speed * 1024 * 1024) if speed > 0 else 0
                print(
                    f"[{pct:5.1f}%] {downloaded / (1024**3):.2f}/{total_size / (1024**3):.2f} GB "
                    f"| Speed: {speed:5.2f} MB/s | ETA: {remaining/60:4.1f} min",
                    flush=True
                )
                last_log_time = now
                last_downloaded = downloaded

    print(f"Download completed in {(time.time() - t0)/60:.1f} minutes! File size: {ZIP_PATH.stat().st_size:,} bytes")
    extract_dataset()


def extract_dataset() -> None:
    print(f"Extracting {ZIP_PATH} -> {EXTRACT_DIR} ...")
    t0 = time.time()
    EXTRACT_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(ZIP_PATH, 'r') as zf:
        zf.extractall(EXTRACT_DIR)
    print(f"Extracted successfully in {(time.time() - t0):.1f} seconds to {EXTRACT_DIR}")
    
    # Quick sanity check
    items = list(EXTRACT_DIR.iterdir())
    print(f"Extracted items ({len(items)}): {[item.name for item in items[:5]]}")


if __name__ == "__main__":
    download_dataset()
