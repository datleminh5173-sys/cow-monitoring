"""Train a custom cow-pose model."""
import os
os.environ['PYTORCH_CUDA_ALLOC_CONF'] = 'expandable_segments:True'
import argparse
from ultralytics import YOLO

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--model', default='yolo26l-pose.pt', help='Pretrained YOLO pose model (e.g. yolo26l-pose.pt)')
    p.add_argument('--data', default='data/active/stage3_v7_pose/data.yaml', help='Dataset data.yaml path')
    p.add_argument('--epochs', type=int, default=150)
    p.add_argument('--imgsz', type=int, default=640)
    p.add_argument('--batch', type=int, default=4)
    p.add_argument('--device', default='0')
    p.add_argument('--workers', type=int, default=2)
    p.add_argument('--project', default='runs/pose')
    p.add_argument('--name', default='train-stage3-v7-yolo26l-pose')
    p.add_argument(
        '--cache',
        default='false',
        help='Image cache mode (disk, ram, true, false).',
    )
    p.add_argument('--patience', type=int, default=50)
    p.add_argument('--erasing', type=float, default=0.4, help='Random erasing / occlusion augmentation')
    p.add_argument('--degrees', type=float, default=15.0, help='Random rotation degrees')
    p.add_argument('--fliplr', type=float, default=0.5, help='Random flip left-right probability')
    p.add_argument('--flipud', type=float, default=0.0, help='Random flip up-down probability')
    p.add_argument('--mosaic', type=float, default=0.5, help='Mosaic augmentation probability')
    p.add_argument('--mixup', type=float, default=0.15, help='Mixup augmentation probability (helps separate overlapping cows)')
    p.add_argument('--perspective', type=float, default=0.0005, help='Perspective transformation probability')
    p.add_argument('--scale', type=float, default=0.5, help='Scale gain for image scaling')
    p.add_argument('--shear', type=float, default=0.0, help='Shear angle in degrees')
    p.add_argument('--pose-gain', type=float, default=16.0, help='Pose loss gain weight in YOLO')
    p.add_argument('--kobj-gain', type=float, default=1.2, help='Keypoint objectness loss gain weight in YOLO')
    p.add_argument('--cls-gain', type=float, default=0.5, help='Classification loss gain weight in YOLO')
    p.add_argument('--cos-lr', action='store_true', default=True, help='Use Cosine learning rate schedule')
    p.add_argument('--close-mosaic', type=int, default=10, help='Disable mosaic augmentation for final N epochs')
    p.add_argument('--multi-scale', action='store_true', default=True, help='Vary image size dynamically (640 <-> 1024 <-> 1280) during training')
    p.add_argument('--resume', action='store_true', help='Resume training from last.pt checkpoint')
    a = p.parse_args()

    cache_val = True if a.cache.lower() == 'true' else (False if a.cache.lower() == 'false' else a.cache)

    if a.resume:
        model_path = a.model
        if model_path == 'yolo26l-pose.pt':
            # Auto locate last.pt if default model path was passed with --resume
            from pathlib import Path
            candidate = Path(a.project) / a.name / 'weights' / 'last.pt'
            if candidate.exists():
                model_path = str(candidate)
        
        try:
            print(f"[INFO] Resume training từ checkpoint: {model_path}")
            # Ultralytics resume=True requires calling train(resume=True) without conflicting args
            YOLO(model_path).train(resume=True)
        except Exception as err:
            print(f"\n[WARNING] Không thể resume trực tiếp: {err}")
            print(f"[INFO] Tiếp tục Train từ weights `{model_path}` (khởi tạo lại Optimizer & Epoch counter về 1)...")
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
                patience=a.patience,
                fliplr=a.fliplr,
                flipud=a.flipud,
                erasing=a.erasing,
                degrees=a.degrees,
                mosaic=a.mosaic,
                scale=a.scale,
                shear=a.shear,
                perspective=a.perspective,
                mixup=a.mixup,
                pose=a.pose_gain,
                kobj=a.kobj_gain,
                cls=a.cls_gain,
                cos_lr=a.cos_lr,
                close_mosaic=a.close_mosaic,
                multi_scale=a.multi_scale,
                amp=True,
            )
            YOLO(model_path).train(**train_kwargs)
    else:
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
            patience=a.patience,
            fliplr=a.fliplr,
            flipud=a.flipud,
            erasing=a.erasing,
            degrees=a.degrees,
            mosaic=a.mosaic,
            scale=a.scale,
            shear=a.shear,
            perspective=a.perspective,
            mixup=a.mixup,
            pose=a.pose_gain,
            kobj=a.kobj_gain,
            cls=a.cls_gain,
            cos_lr=a.cos_lr,
            close_mosaic=a.close_mosaic,
            multi_scale=a.multi_scale,
            amp=True,
        )
        try:
            YOLO(a.model).train(**train_kwargs)
        except Exception as err:
            if "CUDA" in str(err) or "kernel" in str(err):
                print("\n[INFO] CUDA kernel compatibility issue detected on RTX 50-series (sm_120).")
                print("[INFO] Automatically switching Pose training to High-Performance CPU Multi-Threading...")
                train_kwargs['device'] = 'cpu'
                train_kwargs['amp'] = False
                YOLO(a.model).train(**train_kwargs)
            else:
                raise err

if __name__ == '__main__':
    main()

