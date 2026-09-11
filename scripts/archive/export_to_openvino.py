"""Export PyTorch YOLO Models to Intel OpenVINO IR Format for Ultra-Fast Live Streaming.

Features:
- Converts .pt weights to OpenVINO IR format (_openvino_model/ with .xml and .bin)
- Supports FP16 precision (half=True) and dynamic input resolution
- Runs an instant speed & latency benchmark comparing PyTorch vs OpenVINO
"""

from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path
import cv2
import numpy as np
from ultralytics import YOLO

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

WORKSPACE = Path(__file__).resolve().parents[1]


def export_model_to_openvino(
    model_path: str,
    imgsz: int = 1024,
    half: bool = True,
    dynamic: bool = True,
) -> Path:
    print("=" * 75)
    print("💎 EXPORTING PYTORCH MODEL TO INTEL OPENVINO IR ENGINE")
    print(f"📦 Source PyTorch Model: {model_path}")
    print(f"📐 Target Resolution:     {imgsz}px")
    print(f"⚡ Precision:             {'FP16 (Half)' if half else 'FP32'}")
    print("=" * 75)

    source_path = Path(model_path)
    if not source_path.exists():
        if (WORKSPACE / model_path).exists():
            source_path = WORKSPACE / model_path
        else:
            raise FileNotFoundError(f"Model file not found: {model_path}")

    # Load PyTorch model
    print("⏳ [1/3] Loading PyTorch model in memory...")
    t0 = time.perf_counter()
    pt_model = YOLO(str(source_path.resolve()))
    load_time = time.perf_counter() - t0
    print(f"  -> Loaded in {load_time:.2f}s")

    # Export to OpenVINO
    print("⏳ [2/3] Exporting to OpenVINO IR format (generating .xml and .bin)...")
    t1 = time.perf_counter()
    export_result = pt_model.export(
        format="openvino",
        imgsz=imgsz,
        half=half,
        dynamic=dynamic,
    )
    export_time = time.perf_counter() - t1
    print(f"  -> Export completed in {export_time:.2f}s")
    print(f"  -> OpenVINO Model Path: {export_result}")

    # Benchmark Comparison
    print("\n⏳ [3/3] Running Inference Benchmark: PyTorch vs OpenVINO...")
    dummy_frame = np.random.randint(0, 255, (imgsz, imgsz, 3), dtype=np.uint8)

    # Warmup & benchmark PyTorch
    for _ in range(5):
        _ = pt_model(dummy_frame, imgsz=imgsz, verbose=False)
    pt_times = []
    for _ in range(20):
        t_start = time.perf_counter()
        _ = pt_model(dummy_frame, imgsz=imgsz, verbose=False)
        pt_times.append(time.perf_counter() - t_start)
    avg_pt_ms = np.mean(pt_times) * 1000.0
    pt_fps = 1000.0 / avg_pt_ms

    # Warmup & benchmark OpenVINO
    ov_model = YOLO(str(export_result))
    for _ in range(5):
        _ = ov_model(dummy_frame, imgsz=imgsz, verbose=False)
    ov_times = []
    for _ in range(20):
        t_start = time.perf_counter()
        _ = ov_model(dummy_frame, imgsz=imgsz, verbose=False)
        ov_times.append(time.perf_counter() - t_start)
    avg_ov_ms = np.mean(ov_times) * 1000.0
    ov_fps = 1000.0 / avg_ov_ms

    speedup = avg_pt_ms / max(0.01, avg_ov_ms)

    print("\n" + "=" * 75)
    print("📊 BENCHMARK COMPARISON RESULTS")
    print(f"  • PyTorch (.pt):     {avg_pt_ms:.1f} ms/frame  ({pt_fps:.1f} FPS)")
    print(f"  • OpenVINO (IR):     {avg_ov_ms:.1f} ms/frame  ({ov_fps:.1f} FPS)")
    print(f"  • Speedup Factor:    {speedup:.2f}x Faster! 🚀")
    print(f"  • Model Directory:   {export_result}")
    print("=" * 75)

    return Path(export_result)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Export YOLO model to OpenVINO")
    parser.add_argument("--model", default="yolo26l-pose.pt", help="Path to .pt model weights")
    parser.add_argument("--imgsz", type=int, default=1024, help="Inference resolution")
    parser.add_argument("--half", action="store_true", default=True, help="Export with FP16 half precision")
    parser.add_argument("--dynamic", action="store_true", default=True, help="Enable dynamic input shape")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    export_model_to_openvino(args.model, args.imgsz, args.half, args.dynamic)
