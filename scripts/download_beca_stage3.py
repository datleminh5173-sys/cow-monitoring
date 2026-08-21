"""Download the original CC-BY BECA archive with resumable HTTP range requests."""

from __future__ import annotations

import argparse
import shutil
import time
import urllib.request
from pathlib import Path


URL = "https://ndownloader.figshare.com/files/63928608"
EXPECTED_BYTES = 20_309_712_996


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", default="data/sources/stage3_pose_external/beca/BECA.zip", type=Path)
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    partial = args.out.with_suffix(args.out.suffix + ".part")
    attempts = 0
    while True:
        existing = partial.stat().st_size if partial.exists() else 0
        if existing > EXPECTED_BYTES:
            raise SystemExit(f"Partial archive is larger than expected: {existing}")
        if existing == EXPECTED_BYTES:
            partial.replace(args.out)
            print(f"Downloaded {args.out} ({existing} bytes)")
            return
        headers = {"User-Agent": "cow-monitoring/1.0"}
        mode = "wb"
        if existing:
            headers["Range"] = f"bytes={existing}-"
            mode = "ab"
        try:
            request = urllib.request.Request(URL, headers=headers)
            with urllib.request.urlopen(request, timeout=120) as response, partial.open(mode) as destination:
                shutil.copyfileobj(response, destination, length=4 * 1024 * 1024)
        except OSError as error:
            attempts += 1
            if attempts >= 20:
                raise SystemExit(f"Download stopped after {attempts} retries: {error}")
            print(f"Download interrupted at {existing} bytes; resuming ({attempts}/20)", flush=True)
            time.sleep(min(attempts * 5, 60))


if __name__ == "__main__":
    main()

