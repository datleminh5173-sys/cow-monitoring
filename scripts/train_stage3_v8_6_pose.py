"""
Training script for YOLO26l-Pose v8.6 (Master Hard-Cases).

Features:
- Dataset: data/active/stage3_v8_6_pose/data.yaml (12,520 images with rebalanced hard-cases)
- Model Architecture: YOLO26l-Pose (pretrained / warm-started from v8.5 master)
- Resolution: imgsz=1024 for crystal-clear hooves and knees
- Batch size: 8 (optimized for RTX 5060 Ti 16GB VRAM)
- Optimized Keypoint Loss: kpt=4.5, kobj=1.5, box=7.5, cls=0.5
- Realistic augmentations: degrees=15, perspective=0.0008, erasing=0.4, fliplr=0.5
"""

import sys
from pathlib import Path
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]
MASTER_DATA_YAML = WORKSPACE / "data/active/stage3_v8_6_master_dataset/data.yaml"
DEPTH_3D_DATA_YAML = WORKSPACE / "data/active/stage3_v8_6_3d_depth_copypaste_pose/data.yaml"
SEG_CP_DATA_YAML = WORKSPACE / "data/active/stage3_v8_6_seg_copypaste_pose/data.yaml"
BASE_DATA_YAML = WORKSPACE / "data/active/stage3_v8_6_pose/data.yaml"

if SEG_CP_DATA_YAML.exists():
    DATA_YAML = SEG_CP_DATA_YAML
elif MASTER_DATA_YAML.exists():
    DATA_YAML = MASTER_DATA_YAML
elif DEPTH_3D_DATA_YAML.exists():
    DATA_YAML = DEPTH_3D_DATA_YAML
else:
    DATA_YAML = BASE_DATA_YAML
V8_5_WEIGHTS = WORKSPACE / "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt"
FALLBACK_PRETRAINED = WORKSPACE / "yolo26l-pose.pt"


def main():
    print("=" * 70)
    print("🚀 LAUNCHING TRAINING: YOLO26l-POSE v8.6 (HARD-CASE MASTERY)")
    print(f"📊 Dataset Config: {DATA_YAML.resolve()}")
    print("=" * 70)

    if not DATA_YAML.exists():
        print(f"❌ Error: Dataset config not found at {DATA_YAML}")
        return

    # Select starting weights
    if V8_5_WEIGHTS.exists():
        model_weights = str(V8_5_WEIGHTS)
        print(f"🔥 Warm-starting from v8.5 Master Checkpoint: {model_weights}")
    elif FALLBACK_PRETRAINED.exists():
        model_weights = str(FALLBACK_PRETRAINED)
        print(f"📦 Starting from Pretrained YOLO26l-Pose: {model_weights}")
    else:
        model_weights = "yolo26l-pose.pt"
        print(f"📦 Downloading & Starting from standard: {model_weights}")

    model = YOLO(model_weights)

    # Train Configuration
    model.train(
        data=str(DATA_YAML),
        epochs=100,
        imgsz=1024,
        batch=6,
        workers=6,
        device="0",
        project="runs/pose",
        name="train-stage3-v8.6-yolo26l-pose-master",
        exist_ok=True,
        save=True,
        save_period=5,
        plots=True,
        patience=18,
        
        # Loss Weighting for Pose Mastery
        pose=4.5,            # Keypoint position loss weight (increased for hooves & knees)
        kobj=1.5,            # Keypoint visibility / existence loss
        box=7.5,             # Bounding box loss
        cls=0.5,             # Single class (cow) classification loss
        
        # Hyperparameters & Realistic Augmentation (Multi-Angle & Dynamic Quality Scaling)
        lr0=0.005,
        lrf=0.01,
        warmup_epochs=3,
        degrees=25.0,        # Multi-angle free rotation (+-25 deg)
        perspective=0.0010,  # Realistic 3D perspective pitch/yaw
        translate=0.12,
        scale=0.60,          # Multi-scale object scaling (0.4x to 1.6x)
        fliplr=0.5,          # Symmetry left/right invariance
        flipud=0.0,          # Never flip cows upside down
        erasing=0.40,        # Natural occlusion simulation
        hsv_h=0.015,
        hsv_s=0.5,
        hsv_v=0.4,
        multi_scale=0.5,     # Dynamically jump image batch resolutions (+-50% around imgsz)
        
        # AMP & Optimization
        amp=True,
        val=True
    )

    print("\n🎉 v8.6 Training Job Complete!")


if __name__ == "__main__":
    main()

