"""Analyze pose keypoint visibility and bounding box aspect ratios to assess dataset balance."""

from __future__ import annotations

import argparse
from collections import defaultdict
from pathlib import Path

# 16 Keypoint Schema names for cow16
COW16_NAMES = [
    "0: head_top",
    "1: neck",
    "2: spine",
    "3: right_front_root",
    "4: right_front_knee",
    "5: right_front_hoof",
    "6: left_front_root",
    "7: left_front_knee",
    "8: left_front_hoof",
    "9: coccyx",
    "10: right_hind_root",
    "11: right_hind_knee",
    "12: right_hind_hoof",
    "13: left_hind_root",
    "14: left_hind_knee",
    "15: left_hind_hoof",
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-root", default="data/active/stage3_expanded", type=Path)
    return parser.parse_args()


def analyze_split(labels_dir: Path) -> dict:
    if not labels_dir.exists():
        return {}

    total_instances = 0
    kpt_stats = defaultdict(lambda: {"visible": 0, "occluded": 0, "absent": 0})
    aspect_ratios = []  # width / height

    for label_path in labels_dir.glob("*.txt"):
        with label_path.open("r", encoding="utf-8") as f:
            for line in f:
                parts = line.strip().split()
                if len(parts) < 5:
                    continue
                total_instances += 1
                cls_id, cx, cy, w, h = [float(x) for x in parts[:5]]

                if h > 0:
                    aspect_ratios.append(w / h)

                keypoints = parts[5:]
                # Each keypoint has (x, y, v) or (x, y)
                step = 3 if len(keypoints) >= 48 else 2
                for i in range(16):
                    idx = i * step
                    if idx + 1 < len(keypoints):
                        v = float(keypoints[idx + 2]) if step == 3 else 2.0
                        if v == 0:
                            kpt_stats[i]["absent"] += 1
                        elif v == 1:
                            kpt_stats[i]["occluded"] += 1
                        else:
                            kpt_stats[i]["visible"] += 1

    return {
        "total_instances": total_instances,
        "kpt_stats": kpt_stats,
        "aspect_ratios": aspect_ratios,
    }


def main():
    args = parse_args()
    root = args.data_root
    print(f"=" * 60)
    print(f"POSE DATASET IMBALANCE ANALYSIS: {root.resolve()}")
    print(f"=" * 60)

    for split in ["train", "val", "test"]:
        labels_dir = root / "labels" / split
        if not labels_dir.exists():
            labels_dir = root / split / "labels"
        if not labels_dir.exists():
            labels_dir = root / split

        res = analyze_split(labels_dir) if labels_dir.exists() else {}

        instances = res.get("total_instances", 0)
        print(f"\n--- Split [{split.upper()}]: {instances} cow instances ---")
        if instances == 0:
            continue

        ratios = res.get("aspect_ratios", [])
        if ratios:
            lying_ratio = sum(1 for r in ratios if r > 1.3) / len(ratios) * 100
            standing_ratio = sum(1 for r in ratios if r <= 1.3) / len(ratios) * 100
            print(f"Aspect Ratio (Width/Height) Estimate:")
            print(f"  - Standing/Upright poses (W/H <= 1.3): {standing_ratio:.1f}%")
            print(f"  - Lying/Elongated poses (W/H > 1.3): {lying_ratio:.1f}%")

        print(f"\nKeypoint Visibility Breakdown (16 keypoints):")
        print(f"{'Keypoint':<25} | {'Visible':<10} | {'Occluded':<10} | {'Absent':<10}")
        print("-" * 60)
        stats = res.get("kpt_stats", {})
        for i in range(16):
            name = COW16_NAMES[i]
            vis = stats[i]["visible"]
            occ = stats[i]["occluded"]
            absent = stats[i]["absent"]
            print(f"{name:<25} | {vis:<10} | {occ:<10} | {absent:<10}")


if __name__ == "__main__":
    main()

