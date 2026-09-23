import os
import sys
from pathlib import Path
from datetime import datetime

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)

WORKSPACE = Path(__file__).resolve().parents[1]

# Check all possible annotation directories
candidate_dirs = [
    WORKSPACE / "data/active/hard_poses_review",
    WORKSPACE / "data/active/zenodo_5min_frames",
    WORKSPACE / "data/active/v8_6_hard_cases_review",
    WORKSPACE / "data/active/framcai_tien",
    WORKSPACE / "data/active/stage3/cow18_livestock",
    WORKSPACE / "data/active/stage3/cow17_ap10k",
    WORKSPACE / "data/active/stage3/cow20_animalpose",
    WORKSPACE / "data/sources/8_calves",
    WORKSPACE / "data/sources/xgain_pasture_behaviour",
    WORKSPACE / "data/sources/zenodo_dairy_behaviour",
    WORKSPACE / "data/sources/mount_cattle",
    WORKSPACE / "data/sources/nwafu_cattle",
]

reviewed_list = []
all_annotated_list = []

for cdir in candidate_dirs:
    if not cdir.exists():
        continue
    for root, dirs, files in os.walk(cdir):
        dirs[:] = [d for d in dirs if d not in ('.git', '__pycache__')]
        for f in files:
            if not f.endswith('.txt') or f in ('classes.txt', 'dataset.yaml', 'readme.txt'):
                continue
            fp = Path(root) / f
            try:
                st = fp.stat()
                if st.st_size == 0:
                    continue
                content = fp.read_text(encoding='utf-8', errors='ignore')
                is_human = '# HUMAN_REVIEWED' in content
                is_ai = '# AI_PREANNOTATED' in content
                lines = [l.strip() for l in content.splitlines() if l.strip() and not l.startswith('#')]
                valid_16kpt = any(len(l.split()) == 53 for l in lines)
                
                if is_human:
                    reviewed_list.append((st.st_mtime, cdir.name, fp))
                elif valid_16kpt:
                    all_annotated_list.append((st.st_mtime, cdir.name, fp))
            except Exception:
                pass

print(f"Total Human Reviewed Annotations: {len(reviewed_list)}")
print(f"Total Valid 16-kpt Annotations: {len(all_annotated_list) + len(reviewed_list)}")

reviewed_list.sort(key=lambda x: x[0], reverse=True)
print("\n--- Top 30 Most Recent HUMAN_REVIEWED Annotations ---")
for mtime, ds_name, p in reviewed_list[:30]:
    dt = datetime.fromtimestamp(mtime).strftime("%Y-%m-%d %H:%M:%S")
    print(f"{dt} [{ds_name}] {p.name}")
