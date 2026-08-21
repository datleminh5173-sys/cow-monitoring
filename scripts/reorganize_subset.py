import os
import shutil
from pathlib import Path

def reorganize():
    base_dir = Path("data/stage4_thermal_reference")
    src_dir = base_dir / "subset1"
    
    if not src_dir.exists():
        print(f"Error: Source directory {src_dir} does not exist.")
        return
        
    categories = {
        "thermal": base_dir / "thermal",
        "photo": base_dir / "photo",
        "full_photo": base_dir / "full_photo"
    }
    
    # Create target directories
    for path in categories.values():
        path.mkdir(parents=True, exist_ok=True)
        
    counts = {cat: 0 for cat in categories}
    
    # Iterate over cow directories
    for cow_dir in sorted(src_dir.iterdir()):
        if not cow_dir.is_dir():
            continue
            
        cow_id = cow_dir.name
        
        # Check if the folder name is numeric (representing cow ID)
        if not cow_id.isdigit():
            continue
            
        # Create cow subdirectories inside target categories
        for cat, path in categories.items():
            (path / cow_id).mkdir(parents=True, exist_ok=True)
            
        for img_path in cow_dir.glob("*.jpg"):
            filename = img_path.name
            
            if "- full photo" in filename:
                cat = "full_photo"
            elif "- photo" in filename:
                cat = "photo"
            else:
                cat = "thermal"
                
            dest = categories[cat] / cow_id / filename
            shutil.move(str(img_path), str(dest))
            counts[cat] += 1
            
    print("Reorganization summary:")
    for cat, count in counts.items():
        print(f"- {cat}: {count} files")
        
    # Clean up empty folders and macosx files
    try:
        shutil.rmtree(src_dir)
        print(f"Removed empty source folder: {src_dir}")
    except Exception as e:
        print(f"Failed to remove {src_dir}: {e}")
        
    macosx_dir = base_dir / "__MACOSX"
    if macosx_dir.exists():
        try:
            shutil.rmtree(macosx_dir)
            print(f"Removed metadata folder: {macosx_dir}")
        except Exception as e:
            print(f"Failed to remove {macosx_dir}: {e}")
            
if __name__ == "__main__":
    reorganize()

