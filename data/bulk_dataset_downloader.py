"""
Massive Image Dataset Collector for Cow Mastitis and Ear Tag Training
"""
import os
import sys
from pathlib import Path
from PIL import Image
from bing_image_downloader import downloader

def clean_and_validate(dir_path):
    """Validate downloaded images and remove corrupt/empty ones."""
    removed = 0
    valid = 0
    for root, _, files in os.walk(dir_path):
        for f in files:
            file_path = os.path.join(root, f)
            if not f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp', '.bmp')):
                try:
                    os.remove(file_path)
                    removed += 1
                except:
                    pass
                continue
            try:
                with Image.open(file_path) as img:
                    img.verify()
                valid += 1
            except Exception:
                try:
                    os.remove(file_path)
                    removed += 1
                except:
                    pass
    print(f"Directory {dir_path}: {valid} valid images, {removed} invalid removed.")
    return valid

def download_bulk_datasets():
    base_dir = "d:/cow-monitoring/data"
    mastitis_dir = os.path.join(base_dir, "mastitis_dataset")
    eartag_dir = os.path.join(base_dir, "eartag_dataset")
    
    # 1. Mastitis Positive Queries
    mastitis_pos_dir = os.path.join(mastitis_dir, "mastitis_positive")
    pos_queries = [
        "clinical mastitis cow udder",
        "subclinical mastitis cow udder inflammation",
        "bovine clinical mastitis swollen teat",
        "swollen inflamed dairy cow udder",
        "severe mastitis cow udder infection",
        "gangrenous mastitis cow udder",
        "coliform mastitis dairy cattle",
        "staphylococcus mastitis bovine udder",
        "cow udder redness swelling disease",
        "bovine teat lesions mastitis infection",
        "acute mastitis dairy cow milk",
        "cow teat end hyperkeratosis mastitis",
        "inflamed cow teat dairy farm veterinary",
        "cow udder edema swelling disease"
    ]
    
    # 2. Healthy Udder Queries
    mastitis_health_dir = os.path.join(mastitis_dir, "udder_healthy")
    health_queries = [
        "healthy dairy cow udder rear view",
        "normal clean cow udder milking parlor",
        "dairy cow healthy udder teats normal",
        "holstein cow healthy udder bottom view",
        "jersey cow healthy udder farm",
        "dairy cow udder teat score healthy",
        "normal bovine udder conformation dairy",
        "clean milking cow udder rear",
        "heifer healthy udder development",
        "dairy cattle normal udder teats"
    ]
    
    # 3. Ear Tag Queries
    eartag_queries = [
        "cow yellow ear tag number close up",
        "cattle ear tag identification numbers visual",
        "dairy cow plastic ear tag number printed",
        "cow with numbered ear tag head close up",
        "bovine ear tag identification code farm",
        "livestock ear tags numbers yellow cattle",
        "farm cattle ear tag barcode digit",
        "holstein cow ear tag number face",
        "angus cattle ear tag yellow number",
        "simmental cow ear tag numbers",
        "cow ear tag laser printed digits",
        "cattle dual ear tag identification herd",
        "ear tagged dairy cow close up numbers",
        "management ear tag cattle digits number"
    ]
    
    print("=== STARTING MASSIVE DATASET DOWNLOAD ===")
    
    # Download Mastitis Positive
    print("\n>>> Downloading Mastitis Positive Images...")
    for q in pos_queries:
        print(f"--> [Mastitis+] {q}")
        try:
            downloader.download(q, limit=60, output_dir=mastitis_pos_dir, adult_filter_off=True, force_replace=False, timeout=10, verbose=False)
        except Exception as e:
            print(f"Error {q}: {e}")
            
    # Download Mastitis Healthy
    print("\n>>> Downloading Udder Healthy Images...")
    for q in health_queries:
        print(f"--> [Healthy Udder] {q}")
        try:
            downloader.download(q, limit=60, output_dir=mastitis_health_dir, adult_filter_off=True, force_replace=False, timeout=10, verbose=False)
        except Exception as e:
            print(f"Error {q}: {e}")
            
    # Download Ear Tags
    print("\n>>> Downloading Cow Ear Tag Images...")
    for q in eartag_queries:
        print(f"--> [Ear Tag] {q}")
        try:
            downloader.download(q, limit=60, output_dir=eartag_dir, adult_filter_off=True, force_replace=False, timeout=10, verbose=False)
        except Exception as e:
            print(f"Error {q}: {e}")
            
    print("\n=== VALIDATING & CLEANING IMAGES ===")
    m_pos_count = clean_and_validate(mastitis_pos_dir)
    m_hlth_count = clean_and_validate(mastitis_health_dir)
    eartag_count = clean_and_validate(eartag_dir)
    
    print("\n=== FINAL DATASET SUMMARY ===")
    print(f"Mastitis Positive: {m_pos_count} images")
    print(f"Udder Healthy:     {m_hlth_count} images")
    print(f"Total Mastitis:    {m_pos_count + m_hlth_count} images")
    print(f"Total Ear Tag:     {eartag_count} images")
    print(f"GRAND TOTAL:       {m_pos_count + m_hlth_count + eartag_count} images")

if __name__ == "__main__":
    download_bulk_datasets()
