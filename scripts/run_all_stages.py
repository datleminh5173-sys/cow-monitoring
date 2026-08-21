"""Run stages 1-4 in order with a validation gate between stages."""

from __future__ import annotations

import subprocess
import sys
from datetime import datetime
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
LOG_DIR = ROOT / "runs" / "pipeline"


def newest_model(since: float, root: Path) -> Path:
    candidates = [
        path
        for path in root.rglob("best.pt")
        if path.parent.name == "weights" and path.stat().st_mtime >= since
    ]
    if not candidates:
        raise RuntimeError(f"No new best.pt found under {root}")
    return max(candidates, key=lambda path: path.stat().st_mtime)


def run_stage(number: str, command: list[str]) -> None:
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    log_path = LOG_DIR / f"stage{number}.log"
    started = datetime.now().isoformat(timespec="seconds")
    with log_path.open("a", encoding="utf-8") as log:
        log.write(f"\n[{started}] START {' '.join(command)}\n")
        log.flush()
        result = subprocess.run(command, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
        finished = datetime.now().isoformat(timespec="seconds")
        log.write(f"[{finished}] EXIT {result.returncode}\n")
    if result.returncode:
        raise RuntimeError(f"Stage {number} failed. Read {log_path}")


def main() -> None:
    python = sys.executable
    stage1_start = datetime.now().timestamp()
    run_stage("1", [python, "scripts/train_stage.py", "--stage", "1", "--epochs", "150", "--batch", "8", "--workers", "0", "--device", "0"])
    detector = newest_model(stage1_start, ROOT / "runs" / "detect")

    run_stage("2", [python, "scripts/run_stage.py", "--stage", "2", "--model", str(detector), "--device", "0"])
    tracked = list((ROOT / "runs" / "track").glob("*/tracks.csv"))
    if not tracked:
        raise RuntimeError("Stage 2 finished without tracks.csv")

    stage3_start = datetime.now().timestamp()
    run_stage("3", [python, "scripts/train_stage.py", "--stage", "3", "--epochs", "150", "--batch", "4", "--workers", "0", "--device", "0"])
    newest_model(stage3_start, ROOT / "runs" / "pose")

    run_stage("4", [python, "scripts/train_stage.py", "--stage", "4"])
    behavior_model = ROOT / "models" / "stage4" / "lameness_baseline.json"
    if not behavior_model.exists():
        raise RuntimeError(f"Stage 4 output missing: {behavior_model}")

    print(f"All stages completed. Detector: {detector}")
    print(f"Tracking outputs: {len(tracked)} CSV file(s)")
    print("Pose and behavior outputs validated.")


if __name__ == "__main__":
    main()

