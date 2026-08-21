"""
Clean AI Pre-annotated Keypoints in Stage 1 v7 dataset.
Reverts AI pre-annotated labels (23,510 images) back to pure Bounding Box labels (5 tokens per box),
while preserving 100% of human-reviewed labels (# HUMAN_REVIEWED).
"""

from pathlib import Path
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]
STAGE1_ROOT = WORKSPACE / "data/active/stage1_v7"

def clean_dataset():
    if not STAGE1_ROOT.exists():
        print(f"Directory not found: {STAGE1_ROOT}")
        return

    label_files = list((STAGE1_ROOT / "labels").glob("**/*.txt"))
    print(f"Found {len(label_files)} label files in {STAGE1_ROOT}")

    human_count = 0
    cleaned_count = 0
    empty_count = 0

    for lbl_path in label_files:
        content = lbl_path.read_text(encoding="utf-8", errors="ignore")

        # Protect human reviewed files!
        if "# HUMAN_REVIEWED" in content:
            human_count += 1
            continue

        lines = [l.strip() for l in content.splitlines() if l.strip() and not l.startswith("#")]
        new_lines = []

        for line in lines:
            parts = line.split()
            if len(parts) >= 5:
                # Keep only class_id, xc, yc, w, h
                bbox_line = " ".join(parts[:5])
                new_lines.append(bbox_line)

        if new_lines:
            lbl_path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")
            cleaned_count += 1
        else:
            lbl_path.write_text("", encoding="utf-8")
            empty_count += 1

    print("\n===========================================================")
    print("  CLEANUP COMPLETED FOR STAGE 1 V7")
    print(f"  Protected Human-Reviewed Files: {human_count}")
    print(f"  Cleaned AI Pre-Annotated Files: {cleaned_count}")
    print(f"  Empty Label Files:              {empty_count}")
    print("===========================================================")

if __name__ == "__main__":
    clean_dataset()

