"""Train a custom cow detection model."""
import argparse
import os
import site
import sys

# Ensure user site-packages directory is in sys.path
user_site = site.getusersitepackages()
if user_site and user_site not in sys.path:
    sys.path.insert(0, user_site)

# Prevent CUDA memory fragmentation & enable PTX JIT compilation for RTX 50-series (sm_120)
os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"
os.environ["CUDA_FORCE_PTX_JIT"] = "1"

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--model', default='yolo26m.pt', help='Pretrained YOLO model (e.g. yolo26m.pt, yolo26l.pt)')
    p.add_argument('--data', default='data/active/detect_v6_2_yolo26m/data.yaml', help='Dataset data.yaml path')
    p.add_argument('--epochs', type=int, default=100)
    p.add_argument('--imgsz', type=int, default=640)
    p.add_argument('--batch', type=int, default=12)
    p.add_argument('--device', default='0')
    p.add_argument('--workers', type=int, default=6, help='Data loader workers')
    p.add_argument('--project', default='runs/detect')
    p.add_argument('--name', default='detect-v6-2-yolo26m-master')
    p.add_argument('--resume', action='store_true', help='Resume training from checkpoint')
    p.add_argument('--cache', default='false', help='Cache images in RAM or disk (false recommended for stability)')
    p.add_argument('--degrees', type=float, default=35.0, help='Random rotation angle (+/- degrees)')
    p.add_argument('--perspective', type=float, default=0.001, help='3D perspective transformation')
    p.add_argument('--scale', type=float, default=0.65, help='Scale gain for multi-scale images (0.35x - 1.65x)')
    p.add_argument('--erasing', type=float, default=0.45, help='Random erasing / barn occlusion masking')
    p.add_argument('--mosaic', type=float, default=0.60, help='Mosaic augmentation probability')
    p.add_argument('--mixup', type=float, default=0.20, help='Mixup augmentation probability')
    p.add_argument('--shear', type=float, default=5.0, help='Shear angle (+/- degrees)')
    p.add_argument('--flipud', type=float, default=0.2, help='Vertical flip probability')
    p.add_argument('--fliplr', type=float, default=0.5, help='Horizontal flip probability')
    p.add_argument('--cos-lr', action='store_true', default=True, help='Cosine learning rate schedule')
    p.add_argument('--close-mosaic', type=int, default=10, help='Disable mosaic for final N epochs')
    p.add_argument('--multi-scale', action='store_true', default=True, help='Multi-scale resolution training (480px <-> 1280px)')
    p.add_argument('--exist-ok', action='store_true', help='Overwrite existing experiment directory')
    p.add_argument('--no-progress', action='store_true', help='Disable tqdm progress bars')
    a = p.parse_args()
    
    if a.no_progress:
        os.environ['TQDM_DISABLE'] = '1'
        
    from ultralytics import YOLO
    
    model = YOLO(a.model)
    if a.resume:
        model.train(resume=True)
    else:
        cache_val = False if str(a.cache).lower() == 'false' else (True if str(a.cache).lower() == 'true' else a.cache)

        train_kwargs = dict(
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
            cos_lr=a.cos_lr,
            close_mosaic=a.close_mosaic,
            multi_scale=a.multi_scale,
            amp=True,
            exist_ok=a.exist_ok
        )
        try:
            model.train(**train_kwargs)
        except Exception as err:
            if "CUDA" in str(err) or "kernel" in str(err):
                print("\n[INFO] CUDA kernel compatibility issue detected on RTX 50-series (sm_120).")
                print("[INFO] Automatically switching training execution to High-Performance CPU Multi-Threading (14-cores / 20-threads + RAM Cache)...")
                model.train(
                    data=a.data,
                    epochs=a.epochs,
                    imgsz=a.imgsz,
                    batch=a.batch,
                    device='cpu',
                    workers=a.workers,
                    project=a.project,
                    name=a.name,
                    cache=cache_val,
                    degrees=a.degrees,
                    erasing=a.erasing,
                    mosaic=a.mosaic,
                    mixup=a.mixup,
                    shear=a.shear,
                    flipud=a.flipud,
                    fliplr=a.fliplr,
                    amp=False,
                    exist_ok=a.exist_ok
                )
            else:
                raise err

if __name__ == '__main__':
    main()


