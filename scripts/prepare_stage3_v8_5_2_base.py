"""Create a clean v8.5.2 base copy while removing unsupported label comments."""

from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path


WORKSPACE = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = WORKSPACE / "data/active/stage3_v8_5_pose"
DEFAULT_OUTPUT = WORKSPACE / "data/active/stage3_v8_5_2_pose"
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
EXPECTED_COLUMNS = 53


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    return parser.parse_args()


def clean_label(path: Path) -> tuple[str, int, int]:
    clean_lines: list[str] = []
    comments = 0
    for line_number, raw_line in enumerate(
        path.read_text(encoding="utf-8", errors="strict").splitlines(), start=1
    ):
        line = raw_line.strip()
        if not line:
            continue
        if line.startswith("#"):
            comments += 1
            continue
        parts = line.split()
        if len(parts) != EXPECTED_COLUMNS:
            raise ValueError(f"{path}:{line_number} has {len(parts)} columns, expected 53")
        try:
            values = [float(value) for value in parts]
        except ValueError as error:
            raise ValueError(f"{path}:{line_number} contains non-numeric data") from error
        for keypoint_index in range(16):
            visibility = values[7 + keypoint_index * 3]
            if visibility not in (0.0, 1.0, 2.0):
                raise ValueError(
                    f"{path}:{line_number} keypoint {keypoint_index} has visibility {visibility}"
                )
        clean_lines.append(" ".join(parts))
    text = "\n".join(clean_lines)
    if text:
        text += "\n"
    return text, comments, len(clean_lines)


def main() -> None:
    args = parse_args()
    source = args.source.resolve()
    output = args.output.resolve()
    if not source.is_dir():
        raise SystemExit(f"Source dataset does not exist: {source}")
    if output.exists():
        raise SystemExit(
            f"Output already exists: {output}\n"
            "This tool never overwrites a dataset. Choose a new --output path."
        )

    prepared: list[tuple[str, Path, Path, str]] = []
    removed_comments = 0
    object_rows = 0
    for split in ("train", "val", "test"):
        image_dir = source / "images" / split
        label_dir = source / "labels" / split
        if not image_dir.is_dir() or not label_dir.is_dir():
            raise SystemExit(f"Missing {split} image/label directory under {source}")
        for image_path in sorted(image_dir.iterdir()):
            if image_path.suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            label_path = label_dir / f"{image_path.stem}.txt"
            if not label_path.is_file():
                raise SystemExit(f"Missing label for {image_path}")
            try:
                clean_text, comments, rows = clean_label(label_path)
            except (OSError, UnicodeError, ValueError) as error:
                raise SystemExit(str(error)) from error
            removed_comments += comments
            object_rows += rows
            prepared.append((split, image_path, label_path, clean_text))

    for split in ("train", "val", "test"):
        (output / "images" / split).mkdir(parents=True, exist_ok=False)
        (output / "labels" / split).mkdir(parents=True, exist_ok=False)

    for split, image_path, label_path, clean_text in prepared:
        shutil.copy2(image_path, output / "images" / split / image_path.name)
        (output / "labels" / split / label_path.name).write_text(clean_text, encoding="utf-8")

    yaml_text = f"""path: {output.as_posix()}
train: images/train
val: images/val
test: images/test
names:
  0: cow
kpt_shape: [16, 3]
flip_idx: [0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 13, 14, 15, 10, 11, 12]
"""
    (output / "data.yaml").write_text(yaml_text, encoding="utf-8")
    manifest = {
        "source": str(source),
        "images": len(prepared),
        "object_rows": object_rows,
        "removed_comment_lines": removed_comments,
        "note": "Base copy only. Add reviewed hard cases before final training.",
    }
    (output / "prepare_manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"Created clean base: {output}")
    print(f"Images: {len(prepared)}")
    print(f"Object rows: {object_rows}")
    print(f"Removed unsupported comment lines: {removed_comments}")
    print("Next: add reviewed hard cases, then run validator and audit.")


if __name__ == "__main__":
    main()

