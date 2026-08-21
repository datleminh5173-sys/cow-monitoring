"""Run a non-training pipeline stage from data/training_sources.yaml."""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

import yaml


CONFIG_PATH = Path("data/training_sources.yaml")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stage", required=True, choices=["2"])
    parser.add_argument("--model", type=Path)
    parser.add_argument("--source", type=Path)
    parser.add_argument("--device", default="0")
    parser.add_argument("--max-frames", type=int, default=0)
    parser.add_argument("--dry-run", action="store_true")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    config = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8"))["stages"][int(args.stage)]
    model = args.model
    if model is None:
        model = next((Path(candidate) for candidate in config["model_candidates"] if Path(candidate).exists()), None)
    if model is None:
        candidates = ", ".join(config["model_candidates"])
        raise SystemExit(f"No detection model found. Checked: {candidates}")

    command = [
        sys.executable,
        "-m",
        config["run_module"],
        "--model",
        str(model),
        "--source",
        str(args.source or config["source"]),
        "--out",
        config["output"],
        "--tracker",
        config["tracker"],
        "--device",
        args.device,
        "--max-frames",
        str(args.max_frames),
    ]
    print(" ".join(command))
    if not args.dry_run:
        subprocess.run(command, check=True)


if __name__ == "__main__":
    main()

