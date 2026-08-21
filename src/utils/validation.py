"""Data validation helpers for YOLO labels, images, and configs."""

from pathlib import Path


def validate_yolo_label(label_path: Path, num_classes: int = 1) -> list[str]:
    errors = []
    if not label_path.exists():
        errors.append(f'Label file not found: {label_path}')
        return errors
    with label_path.open('r') as f:
        for i, line in enumerate(f, 1):
            parts = line.strip().split()
            if len(parts) < 5:
                errors.append(f'Line {i}: insufficient fields')
                continue
            cls_id = int(parts[0])
            if cls_id < 0 or cls_id >= num_classes:
                errors.append(f'Line {i}: invalid class {cls_id}')
    return errors

