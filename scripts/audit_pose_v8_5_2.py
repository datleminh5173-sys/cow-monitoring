"""Report hard-case coverage and suspicious labels in a YOLO cow16 pose dataset."""

from __future__ import annotations

import argparse
from pathlib import Path


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-root", required=True, type=Path)
    return parser.parse_args()


def split_dirs(root: Path, split: str) -> tuple[Path, Path]:
    return root / "images" / split, root / "labels" / split


def percentage(value: int, total: int) -> str:
    return f"{100.0 * value / total:.1f}%" if total else "0.0%"


def audit_split(root: Path, split: str) -> dict[str, int | float]:
    image_dir, label_dir = split_dirs(root, split)
    if not image_dir.exists() or not label_dir.exists():
        return {}

    image_stems = {
        path.stem
        for path in image_dir.iterdir()
        if path.suffix.lower() in {".jpg", ".jpeg", ".png", ".bmp", ".webp"}
    }
    counts = {
        "images": len(image_stems),
        "instances": 0,
        "crowded_5plus": 0,
        "dense_10plus": 0,
        "small_instances": 0,
        "very_small_instances": 0,
        "edge_instances": 0,
        "lying_instances": 0,
        "sparse_pose_instances": 0,
        "partial_pose_instances": 0,
        "occluded_keypoints": 0,
        "absent_keypoints": 0,
        "v0_nonzero_xy": 0,
        "keypoints_far_outside_box": 0,
        "comment_lines": 0,
        "malformed_lines": 0,
    }

    for stem in image_stems:
        label_path = label_dir / f"{stem}.txt"
        per_image = 0
        if not label_path.exists():
            continue
        for raw_line in label_path.read_text(encoding="utf-8", errors="replace").splitlines():
            parts = raw_line.split()
            if not parts:
                continue
            if raw_line.lstrip().startswith("#"):
                counts["comment_lines"] += 1
                continue
            if len(parts) != 53:
                counts["malformed_lines"] += 1
                continue
            try:
                values = [float(value) for value in parts]
            except ValueError:
                counts["malformed_lines"] += 1
                continue

            per_image += 1
            counts["instances"] += 1
            cx, cy, width, height = values[1:5]
            area = width * height
            if area < 0.02:
                counts["small_instances"] += 1
            if area < 0.005:
                counts["very_small_instances"] += 1
            if width > 1.3 * height:
                counts["lying_instances"] += 1

            x1, y1 = cx - width / 2, cy - height / 2
            x2, y2 = cx + width / 2, cy + height / 2
            if x1 <= 0.01 or y1 <= 0.01 or x2 >= 0.99 or y2 >= 0.99:
                counts["edge_instances"] += 1

            annotated = 0
            for index in range(16):
                x, y, visibility = values[5 + 3 * index : 8 + 3 * index]
                if visibility > 0:
                    annotated += 1
                    if x < x1 - 0.05 or x > x2 + 0.05 or y < y1 - 0.05 or y > y2 + 0.05:
                        counts["keypoints_far_outside_box"] += 1
                elif abs(x) > 1e-6 or abs(y) > 1e-6:
                    counts["v0_nonzero_xy"] += 1
                if visibility == 1:
                    counts["occluded_keypoints"] += 1
                elif visibility == 0:
                    counts["absent_keypoints"] += 1

            if annotated <= 3:
                counts["sparse_pose_instances"] += 1
            elif annotated <= 8:
                counts["partial_pose_instances"] += 1

        if per_image >= 5:
            counts["crowded_5plus"] += 1
        if per_image >= 10:
            counts["dense_10plus"] += 1

    return counts


def print_split(split: str, result: dict[str, int | float]) -> None:
    if not result:
        print(f"\n[{split.upper()}] missing")
        return
    images = int(result["images"])
    instances = int(result["instances"])
    keypoints = instances * 16
    print(f"\n[{split.upper()}] images={images}, instances={instances}")
    print(
        "  crowd images: "
        f">=5 cows {result['crowded_5plus']} ({percentage(int(result['crowded_5plus']), images)}), "
        f">=10 cows {result['dense_10plus']} ({percentage(int(result['dense_10plus']), images)})"
    )
    print(
        "  instance coverage: "
        f"small {percentage(int(result['small_instances']), instances)}, "
        f"very-small {percentage(int(result['very_small_instances']), instances)}, "
        f"edge/partial {percentage(int(result['edge_instances']), instances)}, "
        f"lying-proxy {percentage(int(result['lying_instances']), instances)}"
    )
    print(
        "  pose coverage: "
        f"<=3 points {percentage(int(result['sparse_pose_instances']), instances)}, "
        f"4-8 points {percentage(int(result['partial_pose_instances']), instances)}, "
        f"occluded(v=1) {percentage(int(result['occluded_keypoints']), keypoints)}, "
        f"absent(v=0) {percentage(int(result['absent_keypoints']), keypoints)}"
    )
    print(
        "  review flags: "
        f"comments={result['comment_lines']}, "
        f"malformed={result['malformed_lines']}, "
        f"v0-with-nonzero-xy={result['v0_nonzero_xy']}, "
        f"keypoints-far-outside-box={result['keypoints_far_outside_box']}"
    )


def main() -> None:
    args = parse_args()
    root = args.data_root.resolve()
    if not root.is_dir():
        raise SystemExit(f"Dataset does not exist: {root}")
    print(f"POSE v8.5.2 PREFLIGHT AUDIT: {root}")
    for split in ("train", "val", "test"):
        print_split(split, audit_split(root, split))
    print("\nThresholds are review signals, not automatic proof that a label is wrong.")


if __name__ == "__main__":
    main()

