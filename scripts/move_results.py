import os
import shutil
from pathlib import Path

def move_results():
    src_dir = Path("D:/codelmd/runs/detect/runs/detect/train")
    dst_dir = Path("runs/detect/train")
    
    if not src_dir.exists():
        print(f"Error: Source directory {src_dir} does not exist yet. Please wait for training to finish.")
        return
        
    print(f"Copying training results from {src_dir} -> {dst_dir}...")
    dst_dir.mkdir(parents=True, exist_ok=True)
    
    # Copy all files and folders
    for item in src_dir.glob("**/*"):
        if item.is_file():
            # Get relative path from src_dir
            rel_path = item.relative_to(src_dir)
            target_file = dst_dir / rel_path
            target_file.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(item, target_file)
            
    print("Successfully moved results to D:\\cow-monitoring\\runs\\detect\\train\\")

if __name__ == "__main__":
    move_results()

