"""Batch compile key YOLO models (Detect, Pose, Segment) to TensorRT FP16 Engine."""

import os
import sys
from pathlib import Path
import tensorrt as trt
from ultralytics import YOLO

def export_to_trt(pt_path_str: str, imgsz: int = 1024):
    pt_path = Path(pt_path_str).resolve()
    if not pt_path.exists():
        print(f"[SKIP] Model file not found: {pt_path}")
        return False

    engine_path = pt_path.with_suffix(".engine")
    if engine_path.exists() and engine_path.stat().st_size > 1024 * 1024:
        print(f"[EXISTS] Engine already exists: {engine_path.name} ({engine_path.stat().st_size / 1024**2:.1f} MB)")
        return True

    onnx_path = pt_path.with_suffix(".onnx")

    print(f"\n==========================================")
    print(f"[*] Exporting: {pt_path.name} from {pt_path.parent.parent.name}")
    print(f"[*] Input resolution: {imgsz}x{imgsz}")
    print(f"==========================================")

    # 1. Export PyTorch to ONNX
    if not onnx_path.exists() or onnx_path.stat().st_size < 1024 * 1024:
        print(f"[1/2] Converting PyTorch -> ONNX...")
        try:
            model = YOLO(str(pt_path))
            model.export(format="onnx", imgsz=imgsz, dynamic=False, simplify=True, opset=18)
        except Exception as e:
            print(f"[ERROR] ONNX export failed: {e}")
            return False
    else:
        print(f"[1/2] Reusing ONNX: {onnx_path.name}")

    # 2. Convert ONNX to TensorRT Engine
    print(f"[2/2] Compiling ONNX -> TensorRT Engine ({engine_path.name})...")
    try:
        logger = trt.Logger(trt.Logger.WARNING)
        builder = trt.Builder(logger)
        network = builder.create_network()
        parser = trt.OnnxParser(network, logger)

        with open(str(onnx_path), "rb") as f:
            if not parser.parse(f.read()):
                for idx in range(parser.num_errors):
                    print(f"[ERROR] ONNX Parser: {parser.get_error(idx)}")
                return False

        config = builder.create_builder_config()
        config.set_memory_pool_limit(trt.MemoryPoolType.WORKSPACE, 2 * (1024 ** 3))

        plan = builder.build_serialized_network(network, config)
        if plan is None:
            print(f"[ERROR] TensorRT compilation failed for {pt_path.name}")
            return False

        with open(str(engine_path), "wb") as f:
            f.write(plan)

        size_mb = engine_path.stat().st_size / (1024 * 1024)
        print(f"[SUCCESS] Generated TensorRT Engine: {engine_path} ({size_mb:.1f} MB)")
        return True
    except Exception as e:
        print(f"[ERROR] TensorRT Engine build failed: {e}")
        return False

if __name__ == "__main__":
    models_to_compile = [
        # Detection Models
        ("runs/detect/runs/detect/train-detect-v6.3-yolo26m-master/weights/best.pt", 1024),
        ("runs/detect/runs/detect/detect-v6-2-yolo26m-master/weights/best.pt", 1024),
        ("runs/detect/runs/detect/detect-v6-1-yolo26m-max/weights/best.pt", 1024),
        ("runs/detect/runs/detect/cow-detection-v6-yolo26n/weights/best.pt", 1024),
        ("yolo26m.pt", 1024),
        ("yolo26s.pt", 1024),
        ("yolo26n.pt", 1024),

        # Pose Models
        ("runs/pose/runs/pose/train-stage3-v8.8-yolo26x-pose-master-s1-640/weights/best.pt", 896),
        ("runs/pose/runs/pose/train-stage3-v8.7-yolo26x-pose-master/weights/best.pt", 896),
        ("runs/pose/runs/pose/train-stage3-v8.6-yolo26l-pose-master/weights/best.pt", 896),
        ("runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt", 896),
        ("runs/pose/runs/pose/train-stage3-v8.4-yolo26l-pose-imgsz1024/weights/best.pt", 896),
        ("runs/pose/runs/pose/cow-pose-v7.0-yolo26m-max-acc/weights/best.pt", 896),

        # Segmentation Models
        ("yolo26s-seg.pt", 1024),
        ("yolo26m-seg.pt", 1024),
        ("models/pretrained/yolo26s-seg.pt", 1024),
        ("models/pretrained/yolo26n-seg.pt", 1024),
    ]

    print(f"🚀 Starting Batch TensorRT Compilation for {len(models_to_compile)} models...")
    success_count = 0
    for path, imgsz in models_to_compile:
        ok = export_to_trt(path, imgsz=imgsz)
        if ok:
            success_count += 1

    print(f"\n==========================================")
    print(f"🎉 All done! Successfully compiled {success_count}/{len(models_to_compile)} TensorRT engines.")
    print(f"==========================================")
