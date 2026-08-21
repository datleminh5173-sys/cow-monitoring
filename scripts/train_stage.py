"""Train a roadmap stage using the registered dataset source."""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

import yaml


CONFIG_PATH = Path("data/training_sources.yaml")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stage", required=True, choices=["1", "3", "4"])
    parser.add_argument("--epochs", type=int, default=150, help="YOLO training epochs.")
    parser.add_argument("--device", default="0", help="YOLO training device.")
    parser.add_argument("--batch", type=int, default=None, help="Optional YOLO batch size.")
    parser.add_argument(
        "--workers",
        type=int,
        default=4,
        help="Data-loader workers; 4 is validated for the current Windows/GPU setup.",
    )
    parser.add_argument("--model", default=None, help="Optional YOLO model path.")
    parser.add_argument("--dry-run", action="store_true", help="Validate and print commands without training.")
    return parser.parse_args()


def run(command: list[str], dry_run: bool = False) -> None:
    print(" ".join(command))
    if not dry_run:
        subprocess.run(command, check=True)


def load_stage(stage: str) -> dict:
    with CONFIG_PATH.open("r", encoding="utf-8") as f:
        config = yaml.safe_load(f)
    return config["stages"][int(stage)]


def main() -> None:
    args = parse_args()
    stage = load_stage(args.stage)

    if args.stage == "1":
        if not Path(stage["root"]).exists():
            if "build_args" in stage:
                run(
                    [sys.executable, stage["build_script"], *stage["build_args"]],
                    args.dry_run,
                )
            elif "source_roots" in stage:
                run(
                    [
                        sys.executable,
                        stage["build_script"],
                        "--sources",
                        *stage["source_roots"],
                        "--out",
                        stage["root"],
                        "--max-per-group",
                        str(stage.get("max_per_group", 60)),
                    ],
                    args.dry_run,
                )
            else:
                run(
                    [
                        sys.executable,
                        stage["build_script"],
                        "--base",
                        stage["base_root"],
                        "--external",
                        *stage["external_roots"],
                        "--out",
                        stage["root"],
                    ],
                    args.dry_run,
                )
        run([sys.executable, "scripts/validate_yolo_dataset.py", "--data-root", stage["root"]], args.dry_run)
        command = [
            sys.executable,
            "-m",
            stage["train_module"],
            "--model",
            args.model or stage["model"],
            "--data",
            stage["data"],
            "--epochs",
            str(args.epochs),
            "--device",
            args.device,
            "--name",
            stage["output_name"],
        ]
        if args.batch is not None:
            command.extend(["--batch", str(args.batch)])
        command.extend(["--workers", str(args.workers)])
        run(command, args.dry_run)
        return

    if args.stage == "3":
        if not Path(stage["root"]).exists():
            if stage.get("prebuilt"):
                raise SystemExit(f"Prebuilt Stage 3 dataset is missing: {stage['root']}")
            run(
                [
                    sys.executable,
                    stage["prepare_script"],
                    "--source",
                    stage["source_root"],
                    "--out",
                    stage["root"],
                ],
                args.dry_run,
            )
        run(
            [
                sys.executable,
                "scripts/validate_yolo_dataset.py",
                "--data-root",
                stage["root"],
                "--pose-kpts",
                str(stage["pose_kpts"]),
            ],
            args.dry_run,
        )
        command = [
            sys.executable,
            "-m",
            stage["train_module"],
            "--data",
            stage["data"],
            "--epochs",
            str(args.epochs),
            "--device",
            args.device,
        ]
        if args.model:
            command.extend(["--model", args.model])
        if args.batch is not None:
            command.extend(["--batch", str(args.batch)])
        command.extend(["--workers", str(args.workers)])
        run(command, args.dry_run)
        return

    if args.stage == "4":
        run([sys.executable, "scripts/validate_lameness_dataset.py", "--root", stage["root"]], args.dry_run)
        run([
            sys.executable, "-m", stage["train_module"], "--root", stage["root"],
            "--task", stage.get("task", "binary"), "--out", stage["output"],
        ], args.dry_run)
        return

    raise SystemExit(f"Unsupported stage: {args.stage}")


if __name__ == "__main__":
    main()

