import os
import shutil
from pathlib import Path

def prepare_detection():
    pose_dir = Path("data/source_pose")
    det_dir = Path("data/source_detection")
    
    splits = ["train", "val", "test"]
    
    for split in splits:
        src_img_dir = pose_dir / "images" / split
        src_lbl_dir = pose_dir / "labels" / split
        
        dst_img_dir = det_dir / "images" / split
        dst_lbl_dir = det_dir / "labels" / split
        
        dst_img_dir.mkdir(parents=True, exist_ok=True)
        dst_lbl_dir.mkdir(parents=True, exist_ok=True)
        
        print(f"Extracting detection dataset for split: {split}...")
        
        # Copy images
        img_count = 0
        for img_path in src_img_dir.iterdir():
            if img_path.suffix.lower() not in (".jpg", ".jpeg", ".png"):
                continue
            shutil.copy2(img_path, dst_img_dir / img_path.name)
            img_count += 1
            
        # Extract bbox labels (first 5 columns)
        lbl_count = 0
        for lbl_path in src_lbl_dir.glob("*.txt"):
            lines_out = []
            with open(lbl_path, "r", encoding="utf-8") as f:
                for line in f:
                    parts = line.strip().split()
                    if len(parts) >= 5:
                        # Extract class_id, x, y, w, h
                        bbox_line = " ".join(parts[:5]) + "\n"
                        lines_out.append(bbox_line)
                        
            with open(dst_lbl_dir / lbl_path.name, "w", encoding="utf-8") as f:
                f.writelines(lines_out)
            lbl_count += 1
            
        print(f"  Done: copied {img_count} images and extracted {lbl_count} label files.")
                
    # Create data.yaml for detection
    yaml_content = (
        "path: data/source_detection\n"
        "train: images/train\n"
        "val: images/val\n"
        "test: images/test\n\n"
        "nc: 1\n"
        "names:\n"
        "  0: cow\n"
    )
    with open(det_dir / "data.yaml", "w", encoding="utf-8") as f:
        f.write(yaml_content)
    print("Created data/source_detection/data.yaml")

if __name__ == "__main__":
    prepare_detection()

