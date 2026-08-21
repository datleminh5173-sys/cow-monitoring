"""Download the public Kaggle cow-pose archive for staged validation."""

from __future__ import annotations

import shutil
import urllib.request
from pathlib import Path


URL = "https://www.kaggle.com/api/v1/datasets/download/zaidworks0508/cow-pose-estimation-dataset"
OUT = Path("data/sources/stage3_pose_external/cow12_kaggle/cow_pose_estimation_dataset.zip")


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    if OUT.exists():
        raise SystemExit(f"Refusing to overwrite {OUT}")
    request = urllib.request.Request(URL, headers={"User-Agent": "cow-monitoring/1.0"})
    with urllib.request.urlopen(request, timeout=120) as response, OUT.open("wb") as destination:
        shutil.copyfileobj(response, destination, length=4 * 1024 * 1024)
    print(f"Downloaded {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

