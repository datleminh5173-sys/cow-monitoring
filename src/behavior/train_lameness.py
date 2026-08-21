"""Train and evaluate a camera-normalized lameness baseline."""

from __future__ import annotations

import argparse
import csv
import json
import math
from collections import defaultdict
from pathlib import Path
from statistics import mean, pstdev


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default="data/active/stage4/lameness_reference", type=Path)
    parser.add_argument("--out", default="models/stage4/lameness_baseline.json", type=Path)
    parser.add_argument("--min-confidence", type=float, default=0.5)
    parser.add_argument("--task", choices=("binary", "ordinal"), default="binary")
    return parser.parse_args()


def stats(values: list[float]) -> tuple[float, float]:
    if not values:
        return 0.0, 0.0
    return mean(values), pstdev(values) if len(values) > 1 else 0.0


def keypoint_names(header: list[str]) -> list[str]:
    return sorted(column[:-2] for column in header if column.endswith("_x") and f"{column[:-2]}_y" in header)


def summarize_csv(path: Path, min_confidence: float = 0.5) -> dict[str, float]:
    with path.open("r", encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream)
        names = keypoint_names(reader.fieldnames or [])
        rows = list(reader)

    positions = {name: {"x": [], "y": [], "speed": [], "confidence": []} for name in names}
    previous: dict[str, tuple[float, float]] = {}
    aspect_ratios: list[float] = []
    visible_fractions: list[float] = []

    for row in rows:
        visible: dict[str, tuple[float, float, float]] = {}
        for name in names:
            try:
                x = float(row[f"{name}_x"])
                y = float(row[f"{name}_y"])
                confidence = float(row.get(f"{name}_likelihood", 1.0))
            except (KeyError, TypeError, ValueError):
                continue
            positions[name]["confidence"].append(confidence)
            if confidence >= min_confidence and math.isfinite(x) and math.isfinite(y):
                visible[name] = (x, y, confidence)

        visible_fractions.append(len(visible) / len(names) if names else 0.0)
        if len(visible) < 2:
            previous = {}
            continue
        xs = [point[0] for point in visible.values()]
        ys = [point[1] for point in visible.values()]
        width = max(xs) - min(xs)
        height = max(ys) - min(ys)
        if width <= 0 or height <= 0:
            previous = {}
            continue
        aspect_ratios.append(width / height)

        current: dict[str, tuple[float, float]] = {}
        for name, (x, y, _) in visible.items():
            normalized = ((x - min(xs)) / width, (y - min(ys)) / height)
            positions[name]["x"].append(normalized[0])
            positions[name]["y"].append(normalized[1])
            if name in previous:
                dx = normalized[0] - previous[name][0]
                dy = normalized[1] - previous[name][1]
                positions[name]["speed"].append(math.hypot(dx, dy))
            current[name] = normalized
        previous = current

    features: dict[str, float] = {}
    for name in names:
        for metric in ("x", "y", "speed", "confidence"):
            metric_mean, metric_std = stats(positions[name][metric])
            features[f"{name}_{metric}_mean"] = metric_mean
            features[f"{name}_{metric}_std"] = metric_std
    features["body_aspect_ratio_mean"], features["body_aspect_ratio_std"] = stats(aspect_ratios)
    features["visible_fraction_mean"], features["visible_fraction_std"] = stats(visible_fractions)
    return features


def load_labels(path: Path, task: str) -> dict[str, int]:
    with path.open("r", encoding="utf-8", newline="") as stream:
        labels = {row["Video"].strip(): int(row["hard_vote"]) for row in csv.DictReader(stream)}
    if task == "binary":
        return {video: int(score >= 2) for video, score in labels.items()}
    return labels


def fit(samples: list[dict]) -> dict:
    feature_names = sorted({name for sample in samples for name in sample["features"]})
    feature_mean = {name: mean(sample["features"].get(name, 0.0) for sample in samples) for name in feature_names}
    feature_scale = {}
    for name in feature_names:
        values = [sample["features"].get(name, 0.0) for sample in samples]
        scale = pstdev(values) if len(values) > 1 else 0.0
        feature_scale[name] = scale if scale > 1e-12 else 1.0

    by_label: dict[int, list[dict[str, float]]] = defaultdict(list)
    for sample in samples:
        normalized = {
            name: (sample["features"].get(name, 0.0) - feature_mean[name]) / feature_scale[name]
            for name in feature_names
        }
        by_label[sample["label"]].append(normalized)
    centroids = {
        str(label): {name: mean(row[name] for row in rows) for name in feature_names}
        for label, rows in sorted(by_label.items())
    }
    return {
        "feature_names": feature_names,
        "feature_mean": feature_mean,
        "feature_scale": feature_scale,
        "labels": sorted(by_label),
        "centroids": centroids,
    }


def predict(features: dict[str, float], model: dict) -> tuple[int, dict[str, float]]:
    normalized = {
        name: (features.get(name, 0.0) - model["feature_mean"][name]) / model["feature_scale"][name]
        for name in model["feature_names"]
    }
    distances = {
        label: math.sqrt(mean((normalized[name] - centroid[name]) ** 2 for name in model["feature_names"]))
        for label, centroid in model["centroids"].items()
    }
    return int(min(distances, key=distances.get)), distances


def leave_one_out(samples: list[dict]) -> dict:
    predictions = []
    for index, sample in enumerate(samples):
        training = samples[:index] + samples[index + 1 :]
        predicted, _ = predict(sample["features"], fit(training))
        predictions.append({"video": sample["video"], "actual": sample["label"], "predicted": predicted})
    exact = sum(item["actual"] == item["predicted"] for item in predictions) / len(predictions)
    mae = mean(abs(item["actual"] - item["predicted"]) for item in predictions)
    return {"method": "leave_one_video_out", "exact_accuracy": exact, "mean_absolute_error": mae, "predictions": predictions}


def main() -> None:
    args = parse_args()
    labels = load_labels(args.root / "labels.csv", args.task)
    samples = [
        {
            "video": video,
            "label": score,
            "features": summarize_csv(args.root / "keypoints" / f"{video}.csv", args.min_confidence),
        }
        for video, score in sorted(labels.items())
    ]
    model = {
        "type": "nearest_centroid_lameness_baseline_v2",
        "task": args.task,
        "deployment_status": "development_only_not_clinically_validated",
        "label_meaning": {"0": "normal", "1": "lame"} if args.task == "binary" else {
            "1": "normal", "2": "imperfect_or_mild", "3": "impaired", "4": "severely_impaired"
        },
        "source": args.root.as_posix(),
        "sample_count": len(samples),
        "min_confidence": args.min_confidence,
        **fit(samples),
        "evaluation": leave_one_out(samples),
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(model, indent=2), encoding="utf-8")
    evaluation = model["evaluation"]
    print(f"Trained stage 4 baseline on {len(samples)} videos.")
    print(f"Leave-one-video-out accuracy: {evaluation['exact_accuracy']:.3f}")
    print(f"Leave-one-video-out MAE: {evaluation['mean_absolute_error']:.3f}")
    print(f"Saved model: {args.out}")


if __name__ == "__main__":
    main()

