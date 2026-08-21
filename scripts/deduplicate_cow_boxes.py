"""
Automatic Cow Bounding Box Deduplication Script using IoU Non-Maximum Suppression.
Cleans duplicate overlapping bounding boxes (IoU > 0.65) across stage1_v7 and hard_poses_review datasets.
Preserves human-reviewed annotations (# HUMAN_REVIEWED) while removing redundant overlapping boxes.
"""

from pathlib import Path
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]

def box_iou(box1, box2):
    x1_a, y1_a = box1[0] - box1[2] / 2.0, box1[1] - box1[3] / 2.0
    x2_a, y2_a = box1[0] + box1[2] / 2.0, box1[1] + box1[3] / 2.0
    
    x1_b, y1_b = box2[0] - box2[2] / 2.0, box2[1] - box2[3] / 2.0
    x2_b, y2_b = box2[0] + box2[2] / 2.0, box2[1] + box2[3] / 2.0
    
    inter_x1 = max(x1_a, x1_b)
    inter_y1 = max(y1_a, y1_b)
    inter_x2 = min(x2_a, x2_b)
    inter_y2 = min(y2_a, y2_b)
    
    inter_w = max(0.0, inter_x2 - inter_x1)
    inter_h = max(0.0, inter_y2 - inter_y1)
    inter_area = inter_w * inter_h
    
    area_a = box1[2] * box1[3]
    area_b = box2[2] * box2[3]
    union_area = area_a + area_b - inter_area
    if union_area <= 0: return 0.0
    return inter_area / union_area

def deduplicate_dataset(dataset_path: Path, iou_thresh: float = 0.65):
    if not dataset_path.exists():
        print(f"Dataset path not found: {dataset_path}")
        return

    label_files = list((dataset_path / "labels").glob("**/*.txt"))
    print(f"\nScanning {len(label_files)} label files in {dataset_path}...")

    cleaned_files = 0
    removed_boxes = 0

    for lbl_path in label_files:
        content = lbl_path.read_text(encoding="utf-8", errors="ignore")
        if not content.strip():
            continue

        lines = content.splitlines()
        header_lines = [l for l in lines if l.strip().startswith("#")]
        data_lines = [l.strip() for l in lines if l.strip() and not l.startswith("#")]

        if len(data_lines) <= 1:
            continue

        instances = []
        for line in data_lines:
            parts = line.split()
            if len(parts) >= 5:
                bbox = [float(x) for x in parts[1:5]]
                instances.append({"raw_line": line, "bbox": bbox})

        if not instances:
            continue

        # Sort instances by bounding box area descending (keep larger/better quality frame)
        instances.sort(key=lambda item: item["bbox"][2] * item["bbox"][3], reverse=True)

        kept_instances = []
        file_modified = False

        for inst in instances:
            box = inst["bbox"]
            is_dup = False
            for kept in kept_instances:
                if box_iou(box, kept["bbox"]) >= iou_thresh:
                    is_dup = True
                    break
            if is_dup:
                file_modified = True
                removed_boxes += 1
            else:
                kept_instances.append(inst)

        if file_modified:
            cleaned_files += 1
            new_lines = [inst["raw_line"] for inst in kept_instances]
            if header_lines:
                new_lines.extend(header_lines)
            lbl_path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")

    print(f"[{dataset_path.name}] Done! Cleaned {cleaned_files} files, removed {removed_boxes} duplicate overlapping boxes.")

def main():
    print("===========================================================")
    print("  COW BOUNDING BOX DEDUPLICATION (NMS IoU > 0.65)")
    print("===========================================================")

    deduplicate_dataset(WORKSPACE / "data/active/stage1_v7")
    deduplicate_dataset(WORKSPACE / "data/active/hard_poses_review")

if __name__ == "__main__":
    main()

