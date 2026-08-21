"""Predict a lameness score from one stage 4 keypoint CSV."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from .train_lameness import predict, summarize_csv


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", default="models/stage4/lameness_baseline.json", type=Path)
    parser.add_argument("--keypoints", required=True, type=Path)
    args = parser.parse_args()
    model = json.loads(args.model.read_text(encoding="utf-8"))
    features = summarize_csv(args.keypoints, model.get("min_confidence", 0.5))
    score, distances = predict(features, model)
    meaning = model.get("label_meaning", {}).get(str(score), "unknown")
    print(json.dumps({
        "task": model.get("task", "ordinal"),
        "prediction": score,
        "prediction_meaning": meaning,
        "deployment_status": model.get("deployment_status", "unknown"),
        "distances": distances,
    }, indent=2))


if __name__ == "__main__":
    main()

