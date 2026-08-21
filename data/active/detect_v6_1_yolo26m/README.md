# Cow detection v6.1 — YOLO26m

This is the deduplicated one-class cow detection dataset prepared from the
existing YOLO image/label pairs in `data`. Pose labels contribute only their
first four box coordinates; keypoints are not included in this detection set.

- Images: 29,274
- Boxes: 237,744
- Exact duplicate images removed: 6,370
- Splits: train 23,564 / val 3,238 / test 2,472
- Model checkpoint: `models/pretrained/yolo26m.pt`

Validation passed with `scripts/validate_yolo_dataset.py`.

Example training command:

```powershell
yolo detect train `
  model=models/pretrained/yolo26m.pt `
  data=data/active/detect_v6_1_yolo26m/data.yaml `
  epochs=150 batch=4 device=0 workers=4 `
  project=runs/detect name=detect-v6-1-yolo26m
```

