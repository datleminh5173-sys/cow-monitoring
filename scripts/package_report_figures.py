import shutil
from pathlib import Path

dest_dir = Path("reports/executive_project_summary/figures")
dest_dir.mkdir(parents=True, exist_ok=True)

v5_dir = Path("runs/detect/runs/detect/cow-detection-v5-yolo26n")
preview_dir = Path("runs/detect/v5_video_previews")

files_to_copy = [
    v5_dir / "results.png",
    v5_dir / "confusion_matrix_normalized.png",
    v5_dir / "BoxPR_curve.png",
    v5_dir / "BoxF1_curve.png",
    v5_dir / "val_batch0_pred.jpg"
]

for sample_img in list(preview_dir.glob("*.jpg"))[:4]:
    files_to_copy.append(sample_img)

copied = 0
for src in files_to_copy:
    if src.exists():
        shutil.copy2(src, dest_dir / src.name)
        copied += 1

print(f"Successfully packaged {copied} charts and visual figure files to: {dest_dir}")

