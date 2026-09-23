import os
import sys
from pathlib import Path
from datetime import datetime

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)

WORKSPACE = Path(__file__).resolve().parents[1]

# Check DATASETS from annotation_tool_web
from annotation_tool_web import DATASETS, get_annotation_status

print(f"=== SCANNING WEB ANNOTATION DATASETS ===", flush=True)

total_reviewed = 0
all_reviewed_files = []

for ds_key, ds_info in DATASETS.items():
    root = ds_info["root"]
    if not root.exists():
        print(f"[-] {ds_key} ({ds_info['name']}): NOT FOUND ({root})", flush=True)
        continue
    
    lbl_dir = root / "labels" if (root / "labels").exists() else root
    reviewed = 0
    ai = 0
    legacy = 0
    total = 0
    
    for p in lbl_dir.rglob("*.txt"):
        if p.name in ("classes.txt", "dataset.yaml", "readme.txt"):
            continue
        total += 1
        st = get_annotation_status(p)
        if st["reviewed"]:
            reviewed += 1
            all_reviewed_files.append((p.stat().st_mtime, ds_key, p))
        elif st["source"] == "ai_pose":
            ai += 1
        elif st["annotated"]:
            legacy += 1
            
    print(f"[+] {ds_key:20} | Total: {total:5} | Reviewed: {reviewed:4} | AI: {ai:4} | Legacy: {legacy:4}", flush=True)
    total_reviewed += reviewed

print(f"\n==================================================", flush=True)
print(f"Total Reviewed Files: {total_reviewed}", flush=True)
print(f"==================================================", flush=True)

all_reviewed_files.sort(key=lambda x: x[0], reverse=True)
print("\nRecent Reviewed Samples:")
for mtime, ds_key, p in all_reviewed_files[:20]:
    dt = datetime.fromtimestamp(mtime).strftime("%Y-%m-%d %H:%M:%S")
    print(f"  {dt} [{ds_key}] {p.name}")
