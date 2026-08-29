"""Prepare CattleFace-RGBT thermal frames for temperature/fever training.

The downloaded archive is intentionally kept untouched.  This command extracts
it and creates a manifest joining each thermal TIFF sequence to the available
rectal-temperature ground truth.  It does not call a cow "heat-stressed" from
an arbitrary RGB image: the label is ``fever_risk`` only when a ground-truth
rectal temperature is present.

Example:
    python scripts/prepare_cattleface_thermal.py \
      --root data/sources/cattleface_rgbt \
      --extract
"""

from __future__ import annotations

import argparse
import csv
import re
import zipfile
from pathlib import Path


FRAME_RE = re.compile(r"(?P<sequence>\d+)_Video_Frame_(?P<frame>\d+)\.tiff$", re.IGNORECASE)


def load_ground_truth(path: Path) -> dict[tuple[str, str], dict[str, str]]:
    with path.open("r", encoding="utf-8", newline="") as stream:
        rows = csv.DictReader(stream)
        return {
            (row["date"].strip(), row["sequence_num"].strip().zfill(4)): row
            for row in rows
            if row.get("temperature_f", "").strip()
        }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path("data/sources/cattleface_rgbt"))
    parser.add_argument("--extract", action="store_true", help="Extract thermal_raw.zip if not extracted")
    parser.add_argument("--fever-threshold-c", type=float, default=39.5)
    args = parser.parse_args()

    archive = args.root / "thermal_raw.zip"
    extracted = args.root / "thermal_raw"
    if args.extract and not extracted.exists():
        if not archive.exists():
            raise SystemExit(f"Missing archive: {archive}")
        with zipfile.ZipFile(archive) as zf:
            zf.extractall(args.root)

    if not extracted.exists():
        raise SystemExit(f"Missing extracted thermal_raw directory: {extracted}. Run with --extract first.")

    truth = load_ground_truth(args.root / "annotations_metadata.csv")
    output = args.root / "thermal_manifest.csv"
    rows: list[dict[str, str]] = []
    for image_path in sorted(extracted.rglob("*.tiff")):
        match = FRAME_RE.match(image_path.name)
        if not match:
            continue
        date = image_path.parent.name
        sequence = match.group("sequence").zfill(4)
        label = truth.get((date, sequence))
        if label is None:
            continue
        temperature_f = float(label["temperature_f"])
        temperature_c = (temperature_f - 32.0) * 5.0 / 9.0
        rows.append({
            "image": image_path.relative_to(args.root).as_posix(),
            "date": date,
            "sequence_num": sequence,
            "cow_tag": label["cow_tag"],
            "temperature_f": f"{temperature_f:.2f}",
            "temperature_c": f"{temperature_c:.3f}",
            "fever_risk": "1" if temperature_c >= args.fever_threshold_c else "0",
        })

    with output.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]) if rows else ["image"])
        writer.writeheader()
        writer.writerows(rows)

    print(f"Manifest: {output}")
    print(f"Labeled thermal frames: {len(rows)}")
    print(f"Unique labeled cows: {len({row['cow_tag'] for row in rows}) if rows else 0}")


if __name__ == "__main__":
    main()

