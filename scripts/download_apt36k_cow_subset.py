"""Download only the cow images from the official APT-36K ZIP share.

The upstream archive is over 21 GiB and contains 30 species.  Its server
supports HTTP byte ranges, so RemoteZip can fetch the 1,200 cow JPEGs without
downloading unrelated species.  Existing files with the expected ZIP size are
left untouched, which makes the operation resumable.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import threading
import time
from pathlib import Path, PurePosixPath

import requests
from remotezip import RemoteZip


BADGER_URL = "https://api-badgerp.svc.ms/v1.0/token"
BADGER_APP_ID = "1141147648"
BADGER_APP_UUID = "5cbed6ac-a083-4e14-b191-b4ba07653de2"
PERSONAL_API = "https://my.microsoftpersonalcontent.com/_api/v2.0/shares"
APT36K_ARCHIVE_REDEEM = (
    "aHR0cHM6Ly8xZHJ2Lm1zL3UvcyFBaW1CZ1lWN0pqVGxnY1o5ekx5bDVLbk0zZEtNZ2c_ZT11YWFMejU"
)
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0"


def get_archive_metadata() -> dict:
    token_response = requests.post(
        BADGER_URL,
        headers={"AppId": BADGER_APP_ID, "User-Agent": USER_AGENT},
        json={"appId": BADGER_APP_UUID},
        timeout=60,
    )
    token_response.raise_for_status()
    token = token_response.json()["token"]
    response = requests.get(
        f"{PERSONAL_API}/u!{APT36K_ARCHIVE_REDEEM}/driveitem",
        headers={
            "Authorization": f"Badger {token}",
            "Prefer": "autoredeem",
            "User-Agent": USER_AGENT,
        },
        timeout=60,
    )
    response.raise_for_status()
    return response.json()


def cow_relative_path(zip_name: str) -> Path | None:
    normalized = PurePosixPath(zip_name.replace("\\", "/"))
    parts = normalized.parts
    try:
        cow_index = parts.index("28cow")
    except ValueError:
        return None
    relative = parts[cow_index + 1 :]
    if not relative or normalized.suffix.lower() != ".jpg":
        return None
    return Path(*relative)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("data/sources/stage3_pose_external/apt36k_cow_hybrid/raw_images"),
    )
    parser.add_argument("--retries", type=int, default=5)
    parser.add_argument("--workers", type=int, default=6)
    args = parser.parse_args()

    args.output.mkdir(parents=True, exist_ok=True)
    metadata = get_archive_metadata()
    archive_url = metadata["@content.downloadUrl"]
    downloaded = skipped = failed = 0
    failures: list[dict] = []
    started = time.time()

    with RemoteZip(archive_url) as archive:
        selected = []
        for info in archive.infolist():
            relative = cow_relative_path(info.filename)
            if relative is not None:
                selected.append(
                    {
                        "zip_name": info.filename,
                        "relative": relative,
                        "file_size": info.file_size,
                    }
                )
    selected.sort(key=lambda item: item["zip_name"])
    print(f"APT-36K cow JPEGs selected: {len(selected)}", flush=True)

    thread_state = threading.local()
    opened_archives: list[RemoteZip] = []
    archives_lock = threading.Lock()

    def thread_archive() -> RemoteZip:
        archive = getattr(thread_state, "archive", None)
        if archive is None:
            archive = RemoteZip(archive_url)
            thread_state.archive = archive
            with archives_lock:
                opened_archives.append(archive)
        return archive

    def fetch_one(item: dict) -> tuple[str, dict | None]:
        destination = args.output / item["relative"]
        expected_size = item["file_size"]
        if destination.is_file() and destination.stat().st_size == expected_size:
            return "skipped", None
        destination.parent.mkdir(parents=True, exist_ok=True)
        error = None
        for attempt in range(1, args.retries + 1):
            try:
                payload = thread_archive().read(item["zip_name"])
                if len(payload) != expected_size:
                    raise OSError(
                        f"size mismatch for {item['zip_name']}: {len(payload)} != {expected_size}"
                    )
                temporary = destination.with_suffix(destination.suffix + ".part")
                temporary.write_bytes(payload)
                temporary.replace(destination)
                return "downloaded", None
            except Exception as exc:  # network failures are retried and recorded
                error = exc
                if attempt < args.retries:
                    time.sleep(min(2**attempt, 15))
        return "failed", {"zip_name": item["zip_name"], "error": repr(error)}

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as executor:
            futures = [executor.submit(fetch_one, item) for item in selected]
            for index, future in enumerate(concurrent.futures.as_completed(futures), start=1):
                status, failure = future.result()
                if status == "downloaded":
                    downloaded += 1
                elif status == "skipped":
                    skipped += 1
                else:
                    failed += 1
                    if failure is not None:
                        failures.append(failure)
                if index % 50 == 0 or index == len(selected):
                    elapsed = max(time.time() - started, 0.001)
                    print(
                        f"{index}/{len(selected)} downloaded={downloaded} skipped={skipped} "
                        f"failed={failed} elapsed={elapsed:.1f}s",
                        flush=True,
                    )
    finally:
        for archive in opened_archives:
            archive.close()

    summary = {
        "source": "APT-36K official OneDrive archive",
        "archive_name": metadata.get("name"),
        "archive_size": metadata.get("size"),
        "cow_jpegs_expected": downloaded + skipped + failed,
        "downloaded": downloaded,
        "skipped_existing": skipped,
        "failed": failed,
        "failures": failures,
        "output": str(args.output.resolve()),
    }
    summary_path = args.output.parent / "download_summary.json"
    summary_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2), flush=True)
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()

