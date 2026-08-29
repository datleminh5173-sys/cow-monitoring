"""Train Master Cow Detection Model v6.3 (YOLO26m).

Engineered for extreme robustness:
- 360-degree & steep 3D perspective rotations (degrees=45.0, perspective=0.0015)
- Heavy barn fence & herd occlusion handling (erasing=0.50, mosaic=0.85, mixup=0.20)
- Extreme lighting & color camouflage robustness (hsv_h=0.03, hsv_s=0.8, hsv_v=0.6)
- High-recall multi-scale training (imgsz=800 with multi-scale 640px <-> 1024px)
- Ultra-fast RTX 5060 Ti Tensor Core FP16 training with batch=16
"""

import argparse
import os
import site
import sys

user_site = site.getusersitepackages()
if user_site and user_site not in sys.path:
    sys.path.insert(0, user_site)

os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"
os.environ["CUDA_FORCE_PTX_JIT"] = "1"

def main():
    p = argparse.ArgumentParser(description="Train YOLO26M Master Detection v6.3")
    p.add_argument('--model', default='models/pretrained/yolo26m.pt', help='Pretrained weights or arch')
    p.add_argument('--data', default='data/active/detect_v6_3_yolo26m_curated/data.yaml', help='Path to data.yaml')
    p.add_argument('--epochs', type=int, default=100, help='Total training epochs')
    p.add_argument('--imgsz', type=int, default=960, help='Base image size (960px)')
    p.add_argument('--batch', type=int, default=4, help='Batch size (batch=4)')
    p.add_argument('--device', default='0', help='CUDA device ID')
    p.add_argument('--workers', type=int, default=4, help='DataLoader workers')
    p.add_argument('--project', default='runs/detect', help='Runs project directory')
    p.add_argument('--name', default='train-detect-v6.3-yolo26m-master', help='Run name')
    p.add_argument('--resume', action='store_true', help='Resume training from checkpoint')
    p.add_argument('--cache', default='false', help='Cache mode: false/ram/disk')
    p.add_argument('--degrees', type=float, default=45.0, help='Random rotation (+/- degrees)')
    p.add_argument('--perspective', type=float, default=0.0015, help='3D perspective distortion')
    p.add_argument('--scale', type=float, default=0.50, help='Image scaling (0.50x - 1.50x)')
    p.add_argument('--erasing', type=float, default=0.50, help='Barn occlusion random erasing')
    p.add_argument('--mosaic', type=float, default=0.85, help='Mosaic 4-scene augmentation')
    p.add_argument('--mixup', type=float, default=0.20, help='Mixup overlapping augmentation')
    p.add_argument('--shear', type=float, default=8.0, help='Shear angle (+/- degrees)')
    p.add_argument('--flipud', type=float, default=0.25, help='Vertical flip probability')
    p.add_argument('--fliplr', type=float, default=0.50, help='Horizontal flip probability')
    p.add_argument('--hsv_h', type=float, default=0.03, help='Hue color jitter')
    p.add_argument('--hsv_s', type=float, default=0.80, help='Saturation color jitter (handles white/gray/colorless)')
    p.add_argument('--hsv_v', type=float, default=0.60, help='Value brightness jitter (handles over/underexposure)')
    p.add_argument('--cos_lr', action='store_true', default=True, help='Cosine annealing learning rate')
    p.add_argument('--close_mosaic', type=int, default=10, help='Disable mosaic for final N epochs')
    p.add_argument('--multi_scale', type=float, default=0.333, help='Multi-scale ratio: exactly 640px to 1280px')
    p.add_argument('--exist_ok', action='store_true', default=True, help='Allow existing project folder')
    
    a = p.parse_args()
    
    from ultralytics import YOLO
    
    # Check if pretrained model exists locally or fallback to standard YOLO
    model_path = a.model
    if not os.path.exists(model_path):
        if os.path.exists("yolo26m.pt"):
            model_path = "yolo26m.pt"
        else:
            model_path = "yolov8m.pt"
            
    print(f"🚀 [TRAIN] Starting YOLO26M Master Detection v6.3...")
    print(f"   Model:     {model_path}")
    print(f"   Dataset:   {a.data}")
    print(f"   Batch:     {a.batch} | Image Size: {a.imgsz}px | Epochs: {a.epochs}")
    print(f"   Device:    CUDA {a.device} (AMP FP16 Enabled)")
    print(f"   Features:  45° Rotation, 50% Occlusion Erasing, Extreme Lighting HSV")
    
    model = YOLO(model_path)
    
    if a.resume:
        model.train(resume=True)
    else:
        cache_val = False if str(a.cache).lower() == 'false' else (True if str(a.cache).lower() == 'true' else a.cache)
        
        train_args = dict(
            data=a.data,
            epochs=a.epochs,
            imgsz=a.imgsz,
            batch=a.batch,
            device=a.device,
            workers=a.workers,
            project=a.project,
            name=a.name,
            cache=cache_val,
            degrees=a.degrees,
            perspective=a.perspective,
            scale=a.scale,
            erasing=a.erasing,
            mosaic=a.mosaic,
            mixup=a.mixup,
            shear=a.shear,
            flipud=a.flipud,
            fliplr=a.fliplr,
            hsv_h=a.hsv_h,
            hsv_s=a.hsv_s,
            hsv_v=a.hsv_v,
            cos_lr=a.cos_lr,
            close_mosaic=a.close_mosaic,
            multi_scale=a.multi_scale,
            amp=True,
            exist_ok=a.exist_ok
        )
        
        model.train(**train_args)

if __name__ == '__main__':
    main()
