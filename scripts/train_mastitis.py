"""
Training Script for Cow Mastitis / Udder Health Model using YOLO26m / YOLOv8
"""
import os
import argparse
import shutil
from pathlib import Path
import torch
from ultralytics import YOLO

def train_mastitis(
    data_dir="data/mastitis_dataset/dataset_split",
    model_path="models/pretrained/yolo26m-cls.pt",
    epochs=50,
    batch=16,
    imgsz=224,
    project_dir="runs/mastitis",
    name="mastitis_yolo26m_run"
):
    print("=" * 65)
    print("🐄 KHỞI ĐỘNG HUẤN LUYỆN MÔ HÌNH NHẬN DIỆN VIÊM VÚ (YOLO26M)")
    print("=" * 65)
    
    device = "0" if torch.cuda.is_available() else "cpu"
    dev_name = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU"
    print(f"[*] Thiết bị sử dụng:  {device} ({dev_name})")
    print(f"[*] Thư mục dữ liệu:   {data_dir}")
    print(f"[*] Pretrained model:  {model_path}")
    print(f"[*] Cấu hình:          Epochs={epochs}, Batch={batch}, ImgSz={imgsz}")
    
    if not os.path.exists(data_dir):
        raise FileNotFoundError(f"Không tìm thấy thư mục dữ liệu tại {data_dir}!")
        
    # Check if pretrained file exists, fallback to standard if not found
    if not os.path.exists(model_path):
        fallback = "yolov8m-cls.pt"
        print(f"[!] Không tìm thấy {model_path}, tự động chuyển sang fallback: {fallback}")
        model_path = fallback
        
    model = YOLO(model_path)
    
    # Run training
    results = model.train(
        data=data_dir,
        epochs=epochs,
        batch=batch,
        imgsz=imgsz,
        device=device,
        project=project_dir,
        name=name,
        exist_ok=True,
        workers=2,
        optimizer="AdamW",
        lr0=0.001,
        patience=15,
        save=True,
        plots=True
    )
    
    # Save best checkpoint
    best_pt = os.path.join(project_dir, name, "weights", "best.pt")
    out_dir = "models/mastitis"
    os.makedirs(out_dir, exist_ok=True)
    out_model_path = os.path.join(out_dir, "mastitis_yolo26m_best.pt")
    
    if os.path.exists(best_pt):
        shutil.copy2(best_pt, out_model_path)
        print("\n" + "=" * 65)
        print(f"✅ HUẤN LUYỆN YOLO26M HOÀN TẤT!")
        print(f"📁 File model tốt nhất đã lưu tại: {out_model_path}")
        print("=" * 65)
    else:
        print(f"[!] Không tìm thấy {best_pt}")
        
    return results

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train Cow Mastitis Classification Model with YOLO26m")
    parser.add_argument("--model", type=str, default="d:/cow-monitoring/models/pretrained/yolo26m-cls.pt", help="Path to pretrained model")
    parser.add_argument("--data", type=str, default="d:/cow-monitoring/data/mastitis_dataset/dataset_split", help="Dataset directory")
    parser.add_argument("--epochs", type=int, default=50, help="Number of training epochs")
    parser.add_argument("--batch", type=int, default=16, help="Batch size")
    parser.add_argument("--imgsz", type=int, default=224, help="Image resolution")
    args = parser.parse_args()
    
    train_mastitis(
        data_dir=args.data,
        model_path=args.model,
        epochs=args.epochs,
        batch=args.batch,
        imgsz=args.imgsz
    )
