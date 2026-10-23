"""Configuration, Constants, Palettes, and Default Parameters for Cow Live Monitoring."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
import numpy as np

# Workspace Root
WORKSPACE_ROOT = Path(__file__).resolve().parents[2]

# 16-Keypoint Anatomical Skeleton Connections
SKELETON_16 = [
    # Trunk & Head
    (0, 1),   # Head Top -> Neck
    (1, 2),   # Neck -> Spine
    (2, 9),   # Spine -> Coccyx (Tail Root)
    # Right Front Leg (Bả vai/sống lưng -> chân trước phải)
    (2, 3),   # Spine (Withers) -> R Front Leg Root
    (3, 4),   # R Front Leg Root -> R Front Knee
    (4, 5),   # R Front Knee -> R Front Hoof
    # Left Front Leg (Bả vai/sống lưng -> chân trước trái)
    (2, 6),   # Spine (Withers) -> L Front Leg Root
    (6, 7),   # L Front Leg Root -> L Front Knee
    (7, 8),   # L Front Knee -> L Front Hoof
    # Right Hind Leg
    (9, 10),  # Coccyx -> R Hind Leg Root
    (10, 11), # R Hind Leg Root -> R Hind Knee
    (11, 12), # R Hind Knee -> R Hind Hoof
    # Left Hind Leg
    (9, 13),  # Coccyx -> L Hind Leg Root
    (13, 14), # L Hind Leg Root -> L Hind Knee
    (14, 15), # L Hind Knee -> L Hind Hoof
]

KEYPOINT_NAMES = [
    "head_top", "neck", "spine",
    "r_front_leg_root", "r_front_knee", "r_front_hoof",
    "l_front_leg_root", "l_front_knee", "l_front_hoof",
    "coccyx",
    "r_hind_leg_root", "r_hind_knee", "r_hind_hoof",
    "l_hind_leg_root", "l_hind_knee", "l_hind_hoof"
]

# Anatomical Bone Colors (BGR)
COLOR_SPINE = (0, 255, 255)        # Yellow
COLOR_FRONT_RIGHT = (0, 165, 255)  # Orange
COLOR_FRONT_LEFT = (0, 255, 0)     # Neon Green
COLOR_HIND_RIGHT = (255, 191, 0)   # Cyan
COLOR_HIND_LEFT = (255, 0, 255)    # Magenta

BONE_COLORS = [
    COLOR_SPINE, COLOR_SPINE, COLOR_SPINE,
    COLOR_FRONT_RIGHT, COLOR_FRONT_RIGHT, COLOR_FRONT_RIGHT,
    COLOR_FRONT_LEFT, COLOR_FRONT_LEFT, COLOR_FRONT_LEFT,
    COLOR_HIND_RIGHT, COLOR_HIND_RIGHT, COLOR_HIND_RIGHT,
    COLOR_HIND_LEFT, COLOR_HIND_LEFT, COLOR_HIND_LEFT,
]

# 16 Distinct Anatomical Joint Dot Colors (BGR)
JOINT_PALETTE = [
    (0, 255, 255),    # 0: Head Top (Yellow)
    (0, 200, 255),    # 1: Neck (Gold)
    (50, 255, 50),    # 2: Spine (Lime)
    (0, 165, 255),    # 3: R Front Root (Orange)
    (0, 120, 255),    # 4: R Front Knee (Dark Orange)
    (0, 80, 255),     # 5: R Front Hoof (Red-Orange)
    (0, 255, 128),    # 6: L Front Root (Spring Green)
    (0, 220, 100),    # 7: L Front Knee (Medium Green)
    (0, 180, 80),     # 8: L Front Hoof (Dark Green)
    (255, 255, 0),    # 9: Coccyx / Tail Base (Cyan-Yellow)
    (255, 191, 0),    # 10: R Hind Root (Cyan)
    (255, 140, 0),    # 11: R Hind Knee (Sky Blue)
    (255, 80, 0),     # 12: R Hind Hoof (Deep Blue)
    (255, 0, 255),    # 13: L Hind Root (Magenta)
    (200, 0, 200),    # 14: L Hind Knee (Purple)
    (160, 0, 160),    # 15: L Hind Hoof (Dark Purple)
]

# Vibrant Identity Colors for Tracking Cows (BGR)
COW_COLORS = [
    (0, 242, 254),    # Cyan
    (50, 255, 120),   # Neon Green
    (255, 110, 0),    # Deep Sky Blue
    (255, 0, 180),    # Pink Neon
    (0, 215, 255),    # Gold
    (180, 100, 255),  # Violet
    (0, 165, 255),    # Orange
    (255, 200, 50),   # Aqua
    (100, 255, 200),  # Mint
    (200, 120, 255),  # Lavender
    (50, 200, 255),   # Amber
    (255, 80, 80),    # Coral
]

@dataclass
class LiveConfig:
    """Central configuration for live inference, display toggles, and filters."""
    # Active Mode: Default to 4-in-1 Top-Down Hybrid Engine (Detect + Pose + Seg + Depth)
    mode: str = "all_in_one"  # "all_in_one", "pose", "detect", "seg", "depth"
    view_mode: str = "overlay"  # "overlay" (Vẽ lên video), "split_screen" (Song song 1:1 video & màn hình đen), "black_canvas" (Màn hình đen 1:1)
    
    # Model Paths & Identifiers
    model_name: str = "🌟 YOLO26 4-IN-1 Hybrid Engine (Detect + Pose + Seg + Depth)"
    model_path: str = ""
    detect_model_name: str = "🎯 YOLO26 Detection v6-2"
    detect_model_path: str = ""
    pose_model_name: str = "🦴 YOLO26 Pose Stage 3 v8.5"
    pose_model_path: str = ""
    seg_model_name: str = "🔮 YOLO26s Segmentation"
    seg_model_path: str = ""
    depth_model_name: str = "🌊 YOLO26n Depth Estimator"
    depth_model_path: str = "yolo26n-depth.pt"
    device: str = "0"
    use_half: bool = True
    
    # Detection & Inference Thresholds (Optimized for High Recall & Accuracy)
    conf: float = 0.22          # Detection Box Confidence Threshold (Ultra-high recall)
    conf_kpt: float = 0.28      # Keypoint Confidence Threshold (Clean Skeleton)
    iou: float = 0.45           # NMS IoU Threshold
    imgsz: int = 896            # Default Frame Inference Size (896px Studio Ultra-Sharp, 58-60 FPS on RTX 5060 Ti)
    
    # Herd-Aware Filtering & Anti-Duplicate Parameters
    enable_anti_duplicate: bool = True
    enable_4in1_fusion: bool = True   # Multi-branch fusion between Detect, Seg, Pose, and Depth
    iou_filter_thresh: float = 0.65  # Duplicate Box Overlap Threshold (Avoid merging adjacent cows)
    ios_filter_thresh: float = 0.80  # Containment Overlap Threshold
    center_ratio_thresh: float = 0.25 # Center proximity for duplicate suppression
    
    # Multi-Layer Visual Toggles & Zoom Modes
    layer_mask: bool = False      # Layer 1: Instance Segmentation Mask (Toggleable)
    layer_skeleton: bool = True   # Layer 2: 16-Keypoint Skeleton (Primary)
    layer_obb: bool = False       # Layer 3: Oriented Bounding Box (Rotated OBB)
    layer_box: bool = True        # Layer 4: Standard Clean Bounding Box (Primary)
    layer_id: bool = True         # Layer 5: Tracking ID Tag
    layer_health: bool = True     # Layer 6: Realtime Health & Disease Diagnostic HUD
    layer_depth: bool = False     # Layer 7: 3D Depth Relief Overlay
    layer_eartag: bool = True     # Layer 8: Cow Ear Tag Bounding Box & Detection HUD
    eartag_conf: float = 0.28     # Ear tag detection confidence threshold
    eartag_model_name: str = "🏷️ YOLO26s Ear Tag Detector v1"
    eartag_model_path: str = ""
    ocr_model_name: str = "🏷️ CRNN Ear Tag OCR v1"
    ocr_model_path: str = ""
    layer_mastitis: bool = True   # Layer 9: Realtime Cow Udder Health & Mastitis Detection
    mastitis_model_name: str = "🥛 YOLO26m Mastitis & Udder Health"
    mastitis_model_path: str = ""
    layer_behavior: bool = True   # Layer 10: Realtime Cow Behavior & Posture HUD (Ăn cỏ / Đứng / Nằm / Đi lại)
    show_hud_banner: bool = False # Layer 11: Top HUD and In-Frame Cow Counter Banner on video (Default False for clean view)
    crop_zoom_pose: bool = False  # False: 60+ FPS Full-Frame Dual Mode (Detect + Pose), True: 2-stage per-cow crop zoom
    crop_imgsz: int = 640         # Per-Cow Crop Pose Inference Size (320, 384, 480, 640, 800, 1024)
    engine_type: str = "pytorch"  # "pytorch", "tensorrt", "openvino"
    enable_tta: bool = False      # Test-Time Augmentation
    focused_cow_id: int | None = None # Target Cow Inspector Focus Mode (None = Show all)

    # Heat-stress monitoring.  None means no sensor/manual reading is available.
    ambient_temperature_c: float | None = None
    ambient_humidity_pct: float | None = None
    heat_stress_enabled: bool = True
    
    # Image Enhancement Filters
    image_filter: str = "normal"  # "normal", "clahe", "sharpen", "night"
    
    turbo_mode: bool = True       # Turbo High-FPS Mode: Interleaved inference for 45-60+ FPS
    current_video_path: str | None = None
    loop: bool = True
    enable_tracking: bool = True
    target_fps: int = 30          # Target stream FPS (15, 25, 30, 60, 999=Max Uncapped)
    playback_speed: float = 1.0   # Video playback speed multiplier (0.25x - 2.0x)
    
    # Metrics
    current_cow_count: int = 0
    total_unique_cows: int = 0
    current_fps: float = 0.0
