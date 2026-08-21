import glob
from pathlib import Path

stage1_dir = Path("data/stage1_detection_ready/labels")
label_files = list(stage1_dir.glob("**/*.txt"))

fixed_count = 0

for lf in label_files:
    changed = False
    lines = []
    with open(lf, "r", encoding="utf-8") as f:
        for line in f:
            parts = line.strip().split()
            if not parts:
                continue
            if parts[0] in ["0.000000", "0.0"]:
                parts[0] = "0"
                changed = True
            lines.append(" ".join(parts) + "\n")
            
    if changed:
        with open(lf, "w", encoding="utf-8") as f:
            f.writelines(lines)
        fixed_count += 1

print(f"Cleaned and standardized {fixed_count} label files to integer class 0.")

