"""Build Master Detection Dataset v6.2 for YOLO26m / YOLO26l.

Aggregates all clean detection data from detect_v6_1 (56,076 images) +
all new synthetic 3D rotations, barn occlusions, motion blurs, and human annotations
from stage3_v8_5_pose, normalizing all bounding boxes to single class 0 (cow).
"""

import sys
sys.stdout.reconfigure(encoding='utf-8')
import shutil
import hashlib
from pathlib import Path
from collections import defaultdict

def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(2 * 1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()

def build_detect_v6_2():
    out_dir = Path("data/active/detect_v6_2_yolo26m")
    out_dir.mkdir(parents=True, exist_ok=True)
    
    for split in ["train", "val", "test"]:
        (out_dir / "images" / split).mkdir(parents=True, exist_ok=True)
        (out_dir / "labels" / split).mkdir(parents=True, exist_ok=True)
        
    print("🚀 [Build Dataset] Assembling Master Detection v6.2 Dataset...")
    
    sources = [
        ("detect_v6_1", Path("data/active/detect_v6_1_yolo26m")),
        ("stage3_v8_5_pose", Path("data/active/stage3_v8_5_pose")),
    ]
    
    seen_hashes = set()
    split_counts = defaultdict(int)
    
    for src_name, src_path in sources:
        if not src_path.exists():
            print(f"⚠️ Source missing: {src_path}")
            continue
            
        print(f"📦 Scanning {src_name} ({src_path})...")
        for split in ["train", "val", "test"]:
            img_dir = src_path / "images" / split
            lbl_dir = src_path / "labels" / split
            
            if not img_dir.exists():
                continue
                
            for img_file in img_dir.glob("*.*"):
                if img_file.suffix.lower() not in [".jpg", ".jpeg", ".png", ".bmp", ".webp"]:
                    continue
                    
                h = sha256_file(img_file)
                if h in seen_hashes:
                    continue
                seen_hashes.add(h)
                
                lbl_file = lbl_dir / f"{img_file.stem}.txt"
                clean_lines = []
                
                if lbl_file.exists():
                    with open(lbl_file, "r", encoding="utf-8") as f_in:
                        for line in f_in:
                            raw = line.strip()
                            if not raw or raw.startswith("#"):
                                continue
                            parts = raw.split()
                            if len(parts) >= 5:
                                # Extract class (forced to 0) + bbox (cx, cy, w, h)
                                try:
                                    cx, cy, w, bh = map(float, parts[1:5])
                                    if 0.0 <= cx <= 1.0 and 0.0 <= cy <= 1.0 and 0.0 < w <= 1.0 and 0.0 < bh <= 1.0:
                                        clean_lines.append(f"0 {cx:.6f} {cy:.6f} {w:.6f} {bh:.6f}")
                                except ValueError:
                                    continue
                                    
                if len(clean_lines) > 0:
                    # Target filenames
                    tgt_img = out_dir / "images" / split / img_file.name
                    tgt_lbl = out_dir / "labels" / split / f"{img_file.stem}.txt"
                    
                    shutil.copy(img_file, tgt_img)
                    with open(tgt_lbl, "w", encoding="utf-8") as f_out:
                        f_out.write("\n".join(clean_lines) + "\n")
                        
                    split_counts[split] += 1
                    
    # Generate data.yaml
    data_yaml_content = f"""# Master Cow Detection Dataset v6.2 (Multi-Scale & Heavy Augmentations)
path: {out_dir.resolve().as_posix()}
train: images/train
val: images/val
test: images/test

# Classes
names:
  0: cow
"""
    with open(out_dir / "data.yaml", "w", encoding="utf-8") as f_yaml:
        f_yaml.write(data_yaml_content)
        
    total_imgs = sum(split_counts.values())
    print("\n🎉 [DATASET READY] Master Detection v6.2 Dataset Created Successfully!")
    print(f"📁 Path: {out_dir.resolve()}")
    print(f"📊 Total Unique Verified Images: {total_imgs:,}")
    print(f"   - Train: {split_counts['train']:,} images")
    print(f"   - Val:   {split_counts['val']:,} images")
    print(f"   - Test:  {split_counts['test']:,} images")

if __name__ == "__main__":
    build_detect_v6_2()

