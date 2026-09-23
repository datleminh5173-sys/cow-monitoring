from __future__ import annotations

import sys
try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import os
from pathlib import Path
import threading
import time
import torch
from ultralytics import YOLO
from src.live_stream.config import WORKSPACE_ROOT

def _is_trt_available() -> bool:
    try:
        import tensorrt
        return True
    except Exception:
        return False

class ModelManager:
    """Manages dedicated Detection, Pose, and Segmentation models with automatic checkpoint discovery."""
    
    def __init__(self, workspace_root: Path = WORKSPACE_ROOT):
        self.workspace = workspace_root
        self._models: dict[str, YOLO | None] = {
            "detect": None,
            "pose": None,
            "seg": None,
            "depth": None,
            "eartag": None,
            "ocr": None,
            "behavior": None,
            "mastitis": None,
            "active": None,
        }
        self.active_model_name: str = "🌟 YOLO26L 3-in-1 Engine"
        self.active_model_path: str = ""
        self.active_detect_name: str = ""
        self.active_detect_path: str = ""
        self.active_pose_name: str = ""
        self.active_pose_path: str = ""
        self.active_seg_name: str = ""
        self.active_seg_path: str = ""
        self.active_depth_name: str = ""
        self.active_depth_path: str = ""
        self.active_eartag_name: str = ""
        self.active_eartag_path: str = ""
        self.active_ocr_name: str = "🏷️ CRNN Ear Tag OCR"
        self.active_ocr_path: str = ""
        self._ocr_engine = None
        self.active_behavior_name: str = ""
        self.active_behavior_path: str = ""
        self._cached_presets: dict[str, list[dict]] = {}
        self._last_preset_scan_time: float = 0.0
        self._lock = threading.Lock()
        # Per-engine model cache: loaded once, swapped instantly (no disk reload)
        self._engine_models: dict[str, YOLO | None] = {
            "pytorch": None,
            "tensorrt": None,
            "openvino": None,
        }
        self._active_engine: str = "pytorch"

    def get_detect_model(self) -> YOLO:
        """Loads and returns the highest-accuracy YOLO26 Detection model."""
        if self._models["detect"] is not None:
            return self._models["detect"]
        with self._lock:
            if self._models["detect"] is None:
                candidates = [
                    self.workspace / "models/detect/yolo26m-detect-v6.4-master.pt",
                    self.workspace / "runs/detect/train-detect-v6.4-yolo26m/weights/best.engine",
                    self.workspace / "runs/detect/train-detect-v6.4-yolo26m/weights/best.pt",
                    self.workspace / "models/detect/yolo26m-detect-v6.3.3.pt",
                    self.workspace / "runs/detect/train-detect-v6.3.3-yolo26m/weights/best.engine",
                    self.workspace / "runs/detect/train-detect-v6.3.3-yolo26m/weights/best.pt",
                    self.workspace / "models/detect/yolo26m-detect-v6.3.2.pt",
                    self.workspace / "runs/detect/train-detect-v6.3.2-yolo26m/weights/best.engine",
                    self.workspace / "runs/detect/train-detect-v6.3.2-yolo26m/weights/best.pt",
                    self.workspace / "models/detect/yolo26m-detect-v6.3-master.pt",
                    self.workspace / "runs/detect/train-detect-v6.3-yolo26m-master/weights/best.engine",
                    self.workspace / "runs/detect/train-detect-v6.3-yolo26m-master/weights/best.pt",
                    self.workspace / "runs/detect/detect-v6-2-yolo26m-master/weights/best.pt",
                    self.workspace / "runs/detect/detect-v6-1-yolo26m-max/weights/best.pt",
                    self.workspace / "runs/detect/cow-detection-v6-yolo26n/weights/best.pt",
                    self.workspace / "yolo26l.pt",
                    self.workspace / "models/pretrained/yolo26m.pt",
                ]
                for c in candidates:
                    if c.exists():
                        if c.suffix.lower() == ".engine" and not _is_trt_available():
                            continue
                        try:
                            print(f"🎯 [ModelManager] Loading Detection Model: {c.name} ({c.stat().st_size / 1024**2:.1f} MB)")
                            self._models["detect"] = YOLO(str(c.resolve()))
                            self.active_detect_path = str(c.resolve())
                            self.active_detect_name = f"🎯 Detection {c.parent.parent.name.replace('cow-detection-', '')}"
                            break
                        except Exception as e:
                            print(f"⚠️ [ModelManager] Failed loading {c}: {e}")
                
                if self._models["detect"] is None:
                    print("⚠️ [ModelManager] Falling back to pretrained yolo26l.pt for detection...")
                    self._models["detect"] = YOLO("yolo26l.pt")
                    self.active_detect_name = "🎯 YOLO26L Pretrained Detect"
                    self.active_detect_path = "yolo26l.pt"
                    
        return self._models["detect"]

    def get_pose_model(self) -> YOLO:
        """Loads and returns the newest YOLO26L Pose 16-keypoint model."""
        if self._models["pose"] is not None:
            return self._models["pose"]
        with self._lock:
            if self._models["pose"] is None:
                candidates = [
                    self.workspace / "models/pose/yolo26m-pose-v8.8.3-master.pt",
                    self.workspace / "runs/pose/train-stage3-v8.8.3-yolo26m-pose-master/weights/best.pt",
                    self.workspace / "models/pose/yolo26m-pose-v8.8.2-master.pt",
                    self.workspace / "runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.8-yolo26x-pose-master/weights/best.engine",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.8-yolo26x-pose-master/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.8-yolo26x-pose-master/weights/last.pt",
                    self.workspace / "runs/pose/train-stage3-v8.8-yolo26x-pose-master/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.7-yolo26x-pose-master/weights/best.engine",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.7-yolo26x-pose-master/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.6-yolo26l-pose-master/weights/best.engine",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.6-yolo26l-pose-master/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-multiscale-master/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.4-yolo26l-pose-imgsz1024/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.4-yolo26l-pose-imgsz1024/weights/last.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.3.2-yolo26l-pose-imgsz1024/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.3-yolo26l-pose-imgsz1024/weights/best.pt",
                    self.workspace / "runs/pose/runs/pose/train-stage3-v8.2-yolo26l-pose-rtx5060ti16gb-max/weights/best.pt",
                    self.workspace / "yolo26x-pose.pt",
                    self.workspace / "yolo26l-pose.pt",
                ]
                for c in candidates:
                    if c.exists():
                        if c.suffix.lower() == ".engine" and not _is_trt_available():
                            continue
                        try:
                            print(f"🦴 [ModelManager] Loading Pose Model: {c.name} ({c.stat().st_size / 1024**2:.1f} MB)")
                            self._models["pose"] = YOLO(str(c.resolve()))
                            self.active_pose_path = str(c.resolve())
                            clean_name = c.parent.parent.name.replace("train-stage3-", "").replace("cow-pose-", "")
                            self.active_pose_name = f"🦴 Pose {clean_name}"
                            break
                        except Exception as e:
                            print(f"⚠️ [ModelManager] Failed loading {c}: {e}")

                if self._models["pose"] is None:
                    print("⚠️ [ModelManager] Falling back to pretrained yolo26l-pose.pt...")
                    self._models["pose"] = YOLO("yolo26l-pose.pt")
                    self.active_pose_name = "🦴 YOLO26L Pretrained Pose"
                    self.active_pose_path = "yolo26l-pose.pt"

        return self._models["pose"]

    def get_seg_model(self) -> YOLO:
        """Loads and returns the real YOLO Instance Segmentation model."""
        with self._lock:
            if self._models["seg"] is None:
                candidates = [
                    self.workspace / "models/pretrained/yolo26s-seg.pt",
                    self.workspace / "models/pretrained/yolo26n-seg.pt",
                    self.workspace / "yolo26s-seg.pt",
                    self.workspace / "yolo26m-seg.pt",
                    self.workspace / "yolo26l-seg.pt",
                    self.workspace / "yolo26x-seg.pt",
                    self.workspace / "models/pretrained/yolo26s-seg.engine",
                    self.workspace / "models/pretrained/yolo26n-seg.engine",
                    self.workspace / "yolo26s-seg.engine",
                    self.workspace / "yolo26m-seg.engine",
                ]
                for c in candidates:
                    if c.exists():
                        if c.suffix.lower() == ".engine" and not _is_trt_available():
                            continue
                        try:
                            print(f"🔮 [ModelManager] Loading Segmentation Model: {c.name} ({c.stat().st_size / 1024**2:.1f} MB)")
                            self._models["seg"] = YOLO(str(c.resolve()))
                            self.active_seg_path = str(c.resolve())
                            self.active_seg_name = f"🔮 Seg {c.name}"
                            break
                        except Exception as e:
                            print(f"⚠️ [ModelManager] Failed loading {c}: {e}")

                if self._models["seg"] is None:
                    print("⚠️ [ModelManager] Downloading/Loading yolo26m-seg.pt...")
                    self._models["seg"] = YOLO("yolo26m-seg.pt")
                    self.active_seg_name = "🔮 YOLO26m Segment"
                    self.active_seg_path = "yolo26m-seg.pt"

        return self._models["seg"]

    def load_detect_model(self, path_or_id: str) -> YOLO:
        target_path = Path(path_or_id)
        if not target_path.exists(): target_path = self.workspace / path_or_id
        if not target_path.exists(): raise FileNotFoundError(f"Detect model file not found: {path_or_id}")
        if target_path.suffix.lower() == ".engine" and not _is_trt_available():
            raise RuntimeError("Môi trường Python chưa cài thư viện 'tensorrt'. Vui lòng dùng mô hình PyTorch (.pt) chạy trên GPU RTX 5060 Ti!")
        
        print(f"🎯 [ModelManager] Switching Detect Model to: {target_path}...")
        model = YOLO(str(target_path.resolve()))
        self._models["detect"] = model
        self.active_detect_path = str(target_path.resolve())
        clean_name = target_path.parent.parent.name.replace("cow-detection-", "") if target_path.parent.parent.name != "weights" else target_path.stem
        self.active_detect_name = f"🎯 Detection {clean_name}"
        return model

    def load_pose_model(self, path_or_id: str) -> YOLO:
        target_path = Path(path_or_id)
        if not target_path.exists(): target_path = self.workspace / path_or_id
        if not target_path.exists(): raise FileNotFoundError(f"Pose model file not found: {path_or_id}")
        if target_path.suffix.lower() == ".engine" and not _is_trt_available():
            raise RuntimeError("Môi trường Python chưa cài thư viện 'tensorrt'. Vui lòng dùng mô hình PyTorch (.pt) chạy trên GPU RTX 5060 Ti!")
        
        print(f"🦴 [ModelManager] Switching Pose Model to: {target_path}...")
        model = YOLO(str(target_path.resolve()))
        self._models["pose"] = model
        self.active_pose_path = str(target_path.resolve())
        if target_path.parent == self.workspace or target_path.parent.name in ("", "."):
            clean_name = target_path.stem.upper()
        elif target_path.parent.name == "weights":
            clean_name = target_path.parent.parent.name.replace("train-stage3-", "").replace("cow-pose-", "")
        else:
            clean_name = target_path.stem
        self.active_pose_name = f"🦴 Pose {clean_name}"
        return model

    def load_seg_model(self, path_or_id: str) -> YOLO:
        target_path = Path(path_or_id)
        if not target_path.exists(): target_path = self.workspace / path_or_id
        if not target_path.exists(): raise FileNotFoundError(f"Seg model file not found: {path_or_id}")
        if target_path.suffix.lower() == ".engine" and not _is_trt_available():
            raise RuntimeError("Môi trường Python chưa cài thư viện 'tensorrt'. Vui lòng dùng mô hình PyTorch (.pt) chạy trên GPU RTX 5060 Ti!")
        
        print(f"🔮 [ModelManager] Switching Seg Model to: {target_path}...")
        model = YOLO(str(target_path.resolve()))
        self._models["seg"] = model
        self.active_seg_path = str(target_path.resolve())
        self.active_seg_name = f"🔮 Seg {target_path.stem}"
        return model

    def get_depth_model(self) -> YOLO:
        """Loads and returns the YOLO26-Depth monocular depth estimation model."""
        with self._lock:
            if self._models["depth"] is None:
                candidates = [
                    self.workspace / "yolo26x-depth.pt",
                    self.workspace / "yolo26l-depth.pt",
                    self.workspace / "yolo26m-depth.pt",
                    self.workspace / "yolo26s-depth.pt",
                    self.workspace / "yolo26n-depth.pt",
                    self.workspace / "models/pretrained/yolo26n-depth.pt",
                    self.workspace / "models/pretrained/yolo26s-depth.pt",
                ]
                for c in candidates:
                    if c.exists():
                        try:
                            print(f"🌊 [ModelManager] Loading Depth Model: {c.name} ({c.stat().st_size / 1024**2:.1f} MB)")
                            self._models["depth"] = YOLO(str(c.resolve()))
                            self.active_depth_path = str(c.resolve())
                            self.active_depth_name = f"🌊 Depth {c.name}"
                            break
                        except Exception as e:
                            print(f"⚠️ [ModelManager] Failed loading {c}: {e}")

                if self._models["depth"] is None:
                    print("⚠️ [ModelManager] Downloading/Loading yolo26m-depth.pt...")
                    self._models["depth"] = YOLO("yolo26m-depth.pt")
                    self.active_depth_name = "🌊 YOLO26m Depth Estimator"
                    self.active_depth_path = "yolo26m-depth.pt"

        return self._models["depth"]

    def load_depth_model(self, path_or_id: str) -> YOLO:
        target_path = Path(path_or_id)
        if not target_path.exists(): target_path = self.workspace / path_or_id
        if not target_path.exists(): raise FileNotFoundError(f"Depth model file not found: {path_or_id}")
        
        print(f"🌊 [ModelManager] Switching Depth Model to: {target_path}...")
        model = YOLO(str(target_path.resolve()))
        self._models["depth"] = model
        self.active_depth_path = str(target_path.resolve())
        self.active_depth_name = f"🌊 Depth {target_path.stem}"
        return model

    def get_eartag_model(self) -> YOLO | None:
        """Loads and returns the specialized Cow Ear Tag Detection model."""
        if self._models["eartag"] is not None:
            return self._models["eartag"]
        with self._lock:
            if self._models["eartag"] is None:
                candidates = [
                    self.workspace / "models/detect/yolo26s-eartag-v1.pt",
                    self.workspace / "runs/detect/runs/detect/train-ear-tag-v1-yolo26s/weights/best.engine",
                    self.workspace / "runs/detect/runs/detect/train-ear-tag-v1-yolo26s/weights/best.pt",
                    self.workspace / "models/reid/ear_tag_detect/best.pt",
                    self.workspace / "runs/detect/train-ear-tag-v1-yolo26s/weights/best.pt",
                ]
                for c in candidates:
                    if c.exists():
                        try:
                            print(f"🏷️ [ModelManager] Loading Ear Tag Model: {c.name} ({c.stat().st_size / 1024**2:.1f} MB)")
                            self._models["eartag"] = YOLO(str(c.resolve()))
                            self.active_eartag_path = str(c.resolve())
                            self.active_eartag_name = f"🏷️ Ear Tag {c.parent.parent.name.replace('train-ear-tag-', '')}"
                            break
                        except Exception as e:
                            print(f"⚠️ [ModelManager] Failed loading ear tag model {c}: {e}")

        return self._models["eartag"]

    def load_eartag_model(self, path_or_id: str) -> YOLO:
        target_path = Path(path_or_id)
        if not target_path.exists(): target_path = self.workspace / path_or_id
        if not target_path.exists(): raise FileNotFoundError(f"Ear tag model file not found: {path_or_id}")

        print(f"🏷️ [ModelManager] Switching Ear Tag Model to: {target_path}...")
        model = YOLO(str(target_path.resolve()))
        self._models["eartag"] = model
        self.active_eartag_path = str(target_path.resolve())
        self.active_eartag_name = f"🏷️ Ear Tag {target_path.stem}"
        return model

    def get_ocr_engine(self):
        """Loads and returns the specialized Cow Ear Tag OCR engine."""
        if self._ocr_engine is not None:
            return self._ocr_engine
        with self._lock:
            if self._ocr_engine is None:
                try:
                    from src.live_stream.ocr_engine import EarTagOCREngine
                    engine = EarTagOCREngine()
                    if engine.is_available:
                        self._ocr_engine = engine
                        self.active_ocr_name = "🏷️ CRNN Ear Tag OCR"
                        self.active_ocr_path = str(engine.model_path) if engine.model_path else ""
                except Exception as e:
                    print(f"⚠️ [ModelManager] Failed initializing EarTagOCREngine: {e}")
        return self._ocr_engine

    def load_ocr_model(self, path_or_id: str):
        target_path = Path(path_or_id)
        if not target_path.exists(): target_path = self.workspace / path_or_id
        if not target_path.exists(): raise FileNotFoundError(f"OCR model file not found: {path_or_id}")

        from src.live_stream.ocr_engine import EarTagOCREngine
        engine = EarTagOCREngine(model_path=target_path)
        if not engine.is_available:
            raise RuntimeError(f"Failed loading OCR weights from {target_path}")
        self._ocr_engine = engine
        self.active_ocr_path = str(target_path.resolve())
        self.active_ocr_name = f"🏷️ OCR {target_path.stem}"
        return engine

    def get_behavior_model(self) -> YOLO | None:
        """Loads and returns the specialized Cow Behavior Detection model (grazing/standing/lying)."""
        if self._models["behavior"] is not None:
            return self._models["behavior"]
        with self._lock:
            if self._models["behavior"] is None:
                candidates = [
                    self.workspace / "runs/behavior/train-cow-behavior-v1-yolo26s/weights/best.engine",
                    self.workspace / "runs/behavior/train-cow-behavior-v1-yolo26s/weights/best.pt",
                    self.workspace / "runs/behavior/train-cow-behavior-v1-yolo26m/weights/best.pt",
                    self.workspace / "models/stage4/behavior_best.pt",
                ]
                for c in candidates:
                    if c.exists():
                        try:
                            print(f"🌾 [ModelManager] Loading Behavior Model: {c.name} ({c.stat().st_size / 1024**2:.1f} MB)")
                            self._models["behavior"] = YOLO(str(c.resolve()))
                            self.active_behavior_path = str(c.resolve())
                            self.active_behavior_name = f"🌾 Behavior {c.parent.parent.name.replace('train-cow-behavior-', '')}"
                            break
                        except Exception as e:
                            print(f"⚠️ [ModelManager] Failed loading behavior model {c}: {e}")

        return self._models["behavior"]

    def load_behavior_model(self, path_or_id: str) -> YOLO:
        target_path = Path(path_or_id)
        if not target_path.exists(): target_path = self.workspace / path_or_id
        if not target_path.exists(): raise FileNotFoundError(f"Behavior model file not found: {path_or_id}")

        print(f"🌾 [ModelManager] Switching Behavior Model to: {target_path}...")
        model = YOLO(str(target_path.resolve()))
        self._models["behavior"] = model
        self.active_behavior_path = str(target_path.resolve())
        self.active_behavior_name = f"🌾 Behavior {target_path.stem}"
        return model

    def get_mastitis_model(self) -> YOLO | None:
        """Loads and returns the specialized Cow Mastitis / Udder Health model."""
        if self._models["mastitis"] is not None:
            return self._models["mastitis"]
        with self._lock:
            if self._models["mastitis"] is None:
                candidates = [
                    self.workspace / "models/mastitis/mastitis_yolo26m_best.pt",
                    self.workspace / "models/mastitis/mastitis_yolov8n_best.pt",
                    self.workspace / "runs/mastitis/mastitis_yolo26m_run/weights/best.pt",
                    self.workspace / "runs/mastitis/mastitis_cls_run/weights/best.pt",
                ]
                for c in candidates:
                    if c.exists():
                        try:
                            print(f"🥛 [ModelManager] Loading Mastitis Model: {c.name} ({c.stat().st_size / 1024**2:.1f} MB)")
                            self._models["mastitis"] = YOLO(str(c.resolve()))
                            self.active_mastitis_path = str(c.resolve())
                            self.active_mastitis_name = f"🥛 Mastitis {c.stem}"
                            break
                        except Exception as e:
                            print(f"⚠️ [ModelManager] Failed loading mastitis model {c}: {e}")

        return self._models["mastitis"]

    def load_mastitis_model(self, path_or_id: str) -> YOLO:
        target_path = Path(path_or_id)
        if not target_path.exists(): target_path = self.workspace / path_or_id
        if not target_path.exists(): raise FileNotFoundError(f"Mastitis model file not found: {path_or_id}")

        print(f"🥛 [ModelManager] Switching Mastitis Model to: {target_path}...")
        model = YOLO(str(target_path.resolve()))
        self._models["mastitis"] = model
        self.active_mastitis_path = str(target_path.resolve())
        self.active_mastitis_name = f"🥛 Mastitis {target_path.stem}"
        return model

    def load_custom_model(self, path_or_id: str, mode: str = "all_in_one", model_type: str | None = None) -> YOLO:
        """Loads a user-specified model with automatic or explicit type dispatch."""
        target_path = Path(path_or_id)
        if not target_path.exists():
            target_path = self.workspace / path_or_id

        if not target_path.exists():
            raise FileNotFoundError(f"Model file not found: {path_or_id}")

        print(f"🔄 [ModelManager] Loading model from: {target_path} (type={model_type}, mode={mode})...")
        model = YOLO(str(target_path.resolve()))
        self._models["active"] = model
        self.active_model_path = str(target_path.resolve())
        self.active_model_name = target_path.stem

        if model_type == "detect" or mode == "detect" or "detect" in str(target_path).lower():
            self._models["detect"] = model
            self.active_detect_path = str(target_path.resolve())
            self.active_detect_name = f"🎯 Detection {target_path.parent.parent.name.replace('cow-detection-', '')}"
        elif model_type == "pose" or mode == "pose" or "pose" in str(target_path).lower():
            self._models["pose"] = model
            self.active_pose_path = str(target_path.resolve())
            clean_name = target_path.parent.parent.name.replace("train-stage3-", "").replace("cow-pose-", "")
            self.active_pose_name = f"🦴 Pose {clean_name}"
        elif model_type == "seg" or mode == "seg" or "seg" in str(target_path).lower():
            self._models["seg"] = model
            self.active_seg_path = str(target_path.resolve())
            self.active_seg_name = f"🔮 Seg {target_path.stem}"
        elif model_type == "depth" or mode == "depth" or "depth" in str(target_path).lower():
            self._models["depth"] = model
            self.active_depth_path = str(target_path.resolve())
            self.active_depth_name = f"🌊 Depth {target_path.stem}"
        elif model_type == "eartag" or "eartag" in str(target_path).lower() or "ear-tag" in str(target_path).lower():
            self._models["eartag"] = model
            self.active_eartag_path = str(target_path.resolve())
            self.active_eartag_name = f"🏷️ Ear Tag {target_path.stem}"
        elif model_type == "behavior" or "behavior" in str(target_path).lower() or "action" in str(target_path).lower():
            self._models["behavior"] = model
            self.active_behavior_path = str(target_path.resolve())
            self.active_behavior_name = f"🌾 Behavior {target_path.stem}"

        return model

    def discover_all_presets(self, force_rescan: bool = False) -> dict[str, list[dict]]:
        """Dynamically scans runs/ directory and builds structured preset catalog sorted by newest first (cached 15s)."""
        if not force_rescan and self._cached_presets and (time.time() - self._last_preset_scan_time < 15.0):
            return self._cached_presets

        pose_runs_dir = self.workspace / "runs" / "pose"
        detect_runs_dir = self.workspace / "runs" / "detect"

        discovered_pose: list[dict] = []
        discovered_detect: list[dict] = []

        # 1. Discover Pose runs & saved models (Deduplicated per model version)
        pose_dirs = [self.workspace / "models" / "pose", pose_runs_dir]
        pose_candidates: list[Path] = []
        for pdir in pose_dirs:
            if not pdir.exists():
                continue
            for p in list(pdir.glob("*.pt")) + list(pdir.glob("**/weights/*.pt")):
                if p.name == "last.pt" or "epoch" in p.name:
                    continue
                pose_candidates.append(p)

        def _get_pose_version_info(p: Path):
            s = str(p).lower()
            mtime = p.stat().st_mtime
            size_mb = p.stat().st_size / (1024 * 1024)
            is_exported = "models" in p.parts

            if "v8.8.3" in s:
                if "s1" in s or "640" in s:
                    return "v8.8.3_s1", "🦴 YOLO26m Pose v8.8.3 Stage 1 (640px)", "👑 SIÊU CẤP MASTER (v8.8.3)", 640, is_exported, mtime, size_mb
                if "s2" in s or "896" in s:
                    return "v8.8.3_s2", "🦴 YOLO26m Pose v8.8.3 Stage 2 (896px)", "👑 SIÊU CẤP MASTER (v8.8.3)", 896, is_exported, mtime, size_mb
                return "v8.8.3_master", "🦴 YOLO26m Pose v8.8.3 Master (1024px)", "👑 SIÊU CẤP MASTER (v8.8.3 MỚI NHẤT)", 1024, is_exported, mtime, size_mb
            elif "v8.8.2" in s:
                if "s1" in s or "640" in s:
                    return "v8.8.2_s1", "🦴 YOLO26m Pose v8.8.2 Stage 1 (640px)", "👑 SIÊU CẤP MASTER (v8.8.2)", 640, is_exported, mtime, size_mb
                if "s2" in s or "896" in s:
                    return "v8.8.2_s2", "🦴 YOLO26m Pose v8.8.2 Stage 2 (896px)", "👑 SIÊU CẤP MASTER (v8.8.2)", 896, is_exported, mtime, size_mb
                return "v8.8.2_master", "🦴 YOLO26m Pose v8.8.2 Master (1024px)", "👑 SIÊU CẤP MASTER (v8.8.2 YOLO26m)", 1024, is_exported, mtime, size_mb
            elif "v8.8" in s:
                return "v8.8_ultra", f"🦴 YOLO26x Pose v8.8 Ultra ({'896px' if '896' in s else '640px'})", "👑 SIÊU CẤP MASTER (v8.8 Ultra)", 896 if "896" in s else 640, is_exported, mtime, size_mb
            elif "v8.7" in s:
                return "v8.7_master", "🦴 YOLO26x Pose v8.7 Master", "💎 X-LARGE MASTER (v8.7)", 640, is_exported, mtime, size_mb
            elif "v8.6" in s:
                return "v8.6_master", "🦴 YOLO26l Pose v8.6 Master", "🚀 CAO CẤP (v8.6 Master)", 640, is_exported, mtime, size_mb
            elif "v8.5" in s:
                return "v8.5_master", "🦴 YOLO26l Pose v8.5 Master", "🔥 TIÊU CHUẨN (v8.5)", 640, is_exported, mtime, size_mb
            elif "v8.4" in s:
                return "v8.4_standard", "🦴 YOLO26l Pose v8.4 Standard", "⭐ CHUẨN (v8.4)", 1024 if "1024" in s else 640, is_exported, mtime, size_mb
            else:
                stem_clean = p.stem.replace("train-stage3-", "").replace("cow-pose-", "").replace("best", "").strip("-")
                clean_name = stem_clean or p.parent.parent.name
                return clean_name, f"🦴 YOLO26 Pose {clean_name}", "📦 ĐÃ LƯU", 640, is_exported, mtime, size_mb

        dedup_pose: dict[str, dict] = {}
        for p in pose_candidates:
            vkey, label, tag, imgsz, is_exported, mtime, size_mb = _get_pose_version_info(p)
            if vkey not in dedup_pose or (is_exported and not dedup_pose[vkey].get("is_exported", False)):
                dedup_pose[vkey] = {
                    "id": f"pose_{vkey}",
                    "name": label,
                    "path": str(p.resolve()),
                    "tag": tag,
                    "exists": True,
                    "default_imgsz": imgsz,
                    "size_mb": round(size_mb, 1),
                    "mtime": mtime,
                    "is_exported": is_exported
                }

        discovered_pose = list(dedup_pose.values())

        # 2. Discover Detect runs & saved models (Deduplicated per model version)
        detect_dirs = [self.workspace / "models" / "detect", detect_runs_dir]
        detect_candidates: list[Path] = []
        for ddir in detect_dirs:
            if not ddir.exists():
                continue
            for p in list(ddir.glob("*.pt")) + list(ddir.glob("**/weights/*.pt")):
                if p.name == "last.pt" or "epoch" in p.name:
                    continue
                p_str = str(p).lower()
                if "behavior" in p_str or "\\train\\weights" in p_str or "/train/weights" in p_str:
                    continue
                detect_candidates.append(p)

        def _get_detect_version_info(p: Path):
            s = str(p).lower()
            mtime = p.stat().st_mtime
            size_mb = p.stat().st_size / (1024 * 1024)
            is_exported = "models" in p.parts

            if "ear-tag" in s or "eartag" in s or "ear_tag" in s:
                return "eartag_v1", "🏷️ YOLO26s Ear Tag Detection v1", "🏷️ THẺ TAI v1", 640, is_exported, mtime, size_mb
            elif "v6.4" in s or "v6-4" in s:
                return "v6.4", "🎯 YOLO26m Detection v6.4 Master", "👑 SIÊU CẤP MASTER (v6.4 CHỐNG KHUẤT & ĐA DÁNG)", 1024, is_exported, mtime, size_mb
            elif "v6.3.3" in s or "v6-3-3" in s:
                return "v6.3.3", "🎯 YOLO26m Detection v6.3.3 Master", "👑 SIÊU CẤP MASTER (v6.3.3)", 1024, is_exported, mtime, size_mb
            elif "v6.3.2" in s or "v6-3-2" in s:
                return "v6.3.2", "🎯 YOLO26m Detection v6.3.2 Master", "👑 SIÊU CẤP MASTER (v6.3.2)", 1024, is_exported, mtime, size_mb
            elif "v6.3" in s or "v6-3" in s:
                return "v6.3", "🎯 YOLO26m Detection v6.3 Master", "🔥 TIÊU CHUẨN (v6.3)", 640, is_exported, mtime, size_mb
            elif "v6-2" in s or "v6.2" in s:
                return "v6.2", "🎯 YOLO26m Detection v6.2 Master", "⭐ CHUẨN (v6.2)", 1024 if "1024" in s else 640, is_exported, mtime, size_mb
            elif "v6-1" in s or "v6.1" in s:
                return "v6.1", "🎯 YOLO26m Detection v6.1 Max", "📦 ĐÃ LƯU", 640, is_exported, mtime, size_mb
            elif "cow-detection-v6" in s or "yolo26n" in s:
                return "v6.0_nano", "🎯 YOLO26n Detection v6 Nano", "🚀 SIÊU TỐC (Nano)", 640, is_exported, mtime, size_mb
            else:
                stem_clean = p.stem.replace("cow-detection-", "").replace("best", "").strip("-")
                clean_name = stem_clean or p.parent.parent.name
                return clean_name, f"🎯 YOLO26 Detection {clean_name}", "📦 ĐÃ LƯU", 640, is_exported, mtime, size_mb

        dedup_detect: dict[str, dict] = {}
        for p in detect_candidates:
            vkey, label, tag, imgsz, is_exported, mtime, size_mb = _get_detect_version_info(p)
            if vkey not in dedup_detect or (is_exported and not dedup_detect[vkey].get("is_exported", False)):
                dedup_detect[vkey] = {
                    "id": f"det_{vkey}",
                    "name": label,
                    "path": str(p.resolve()),
                    "tag": tag,
                    "exists": True,
                    "default_imgsz": imgsz,
                    "size_mb": round(size_mb, 1),
                    "mtime": mtime,
                    "is_exported": is_exported
                }

        discovered_detect = list(dedup_detect.values())

        if (self.workspace / "yolo26x-pose.pt").exists():
            discovered_pose.insert(0, {
                "id": "pose_yolo26x",
                "name": "👑 YOLO26x Ultra Pose (Extra Large 120MB)",
                "path": str((self.workspace / "yolo26x-pose.pt").resolve()),
                "tag": "👑 X-LARGE (120MB)",
                "exists": True,
                "default_imgsz": 640,
                "size_mb": 120.4,
                "mtime": time.time()
            })

        discovered_pose.sort(key=lambda x: x["mtime"], reverse=True)
        discovered_detect.sort(key=lambda x: x["mtime"], reverse=True)

        all_in_one_presets = [
            {
                "id": "combo_v6_4_v8_8_3",
                "name": "🌟 YOLO26 4-in-1 Master v6.4 (Detect v6.4 + Pose v8.8.3 + Seg + Depth)",
                "path": str((self.workspace / "models/pose/yolo26m-pose-v8.8.3-master.pt").resolve()),
                "tag": "👑 ĐỈNH CAO (MỚI NHẤT v6.4 & v8.8.3)",
                "exists": (self.workspace / "models/detect/yolo26m-detect-v6.4-master.pt").exists() or (self.workspace / "runs/detect/train-detect-v6.4-yolo26m/weights/best.pt").exists(),
                "default_imgsz": 1024,
                "size_mb": 46.5
            },
            {
                "id": "combo_v8_8_3",
                "name": "🌟 YOLO26 4-in-1 Master v8.8.3 (Detect v6.3.3 + Pose v8.8.3 + Seg + Depth)",
                "path": str((self.workspace / "models/pose/yolo26m-pose-v8.8.3-master.pt").resolve()),
                "tag": "👑 KHUYÊN DÙNG (v8.8.3)",
                "exists": (self.workspace / "models/pose/yolo26m-pose-v8.8.3-master.pt").exists() or (self.workspace / "runs/pose/train-stage3-v8.8.3-yolo26m-pose-master/weights/best.pt").exists(),
                "default_imgsz": 1024,
                "size_mb": 46.5
            },
            {
                "id": "combo_v8_8_2",
                "name": "🌟 YOLO26 4-in-1 Master v8.8.2 (Detect v6.3.2 + Pose v8.8.2 + Seg + Depth)",
                "path": str((self.workspace / "models/pose/yolo26m-pose-v8.8.2-master.pt").resolve() if (self.workspace / "models/pose/yolo26m-pose-v8.8.2-master.pt").exists() else (self.workspace / "runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt").resolve()),
                "tag": "💎 TIÊU CHUẨN (v8.8.2)",
                "exists": (self.workspace / "models/pose/yolo26m-pose-v8.8.2-master.pt").exists() or (self.workspace / "runs/pose/train-stage3-v8.8.2-yolo26m-pose-master/weights/best.pt").exists(),
                "default_imgsz": 1024,
                "size_mb": 46.5
            },
            {
                "id": "combo_v8_4",
                "name": "🌟 YOLO26 4-in-1 Hybrid (Detect v6 + Pose v8.5 / 26x + Seg + Depth)",
                "path": str((self.workspace / "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt").resolve() if (self.workspace / "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt").exists() else ""),
                "tag": "🔥 TIÊU CHUẨN",
                "exists": (self.workspace / "runs/pose/runs/pose/train-stage3-v8.5-yolo26l-pose-master/weights/best.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 54.9
            }
        ]

        seg_presets = [
            {
                "id": "yolo26x_seg",
                "name": "👑 YOLO26x Ultra Instance Segmentation (Mặt nạ siêu chi tiết)",
                "path": str((self.workspace / "yolo26x-seg.pt").resolve() if (self.workspace / "yolo26x-seg.pt").exists() else "yolo26x-seg.pt"),
                "tag": "👑 ĐỈNH CAO (X-LARGE)",
                "exists": (self.workspace / "yolo26x-seg.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 110.2
            },
            {
                "id": "yolo26l_seg",
                "name": "🔥 YOLO26l Large Instance Segmentation (Độ nét rất cao)",
                "path": str((self.workspace / "yolo26l-seg.pt").resolve() if (self.workspace / "yolo26l-seg.pt").exists() else "yolo26l-seg.pt"),
                "tag": "🔥 CHÍNH XÁC CAO",
                "exists": (self.workspace / "yolo26l-seg.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 52.8
            },
            {
                "id": "yolo26m_seg",
                "name": "⚡ YOLO26m Medium Instance Segmentation (Cân bằng chuẩn)",
                "path": str((self.workspace / "yolo26m-seg.pt").resolve() if (self.workspace / "yolo26m-seg.pt").exists() else "yolo26m-seg.pt"),
                "tag": "⚡ KHUYÊN DÙNG",
                "exists": (self.workspace / "yolo26m-seg.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 35.1
            },
            {
                "id": "yolo26s_seg",
                "name": "🔮 YOLO26s Fast Instance Segmentation (Nhanh)",
                "path": str((self.workspace / "models/pretrained/yolo26s-seg.pt").resolve() if (self.workspace / "models/pretrained/yolo26s-seg.pt").exists() else ((self.workspace / "yolo26s-seg.pt").resolve() if (self.workspace / "yolo26s-seg.pt").exists() else "yolo26s-seg.pt")),
                "tag": "✨ NHẸ",
                "exists": (self.workspace / "models/pretrained/yolo26s-seg.pt").exists() or (self.workspace / "yolo26s-seg.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 22.8
            },
            {
                "id": "yolo26n_seg",
                "name": "🚀 YOLO26n Nano Instance Segmentation (Siêu nhẹ)",
                "path": str((self.workspace / "models/pretrained/yolo26n-seg.pt").resolve() if (self.workspace / "models/pretrained/yolo26n-seg.pt").exists() else ((self.workspace / "yolo26n-seg.pt").resolve() if (self.workspace / "yolo26n-seg.pt").exists() else "yolo26n-seg.pt")),
                "tag": "🚀 SIÊU TỐC",
                "exists": (self.workspace / "models/pretrained/yolo26n-seg.pt").exists() or (self.workspace / "yolo26n-seg.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 6.8
            }
        ]

        depth_presets = [
            {
                "id": "yolo26x_depth",
                "name": "👑 YOLO26x Ultra Monocular Depth (Bản đồ 3D sắc nét nhất)",
                "path": str((self.workspace / "yolo26x-depth.pt").resolve() if (self.workspace / "yolo26x-depth.pt").exists() else "yolo26x-depth.pt"),
                "tag": "👑 3D ULTRA (X-LARGE)",
                "exists": (self.workspace / "yolo26x-depth.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 109.3
            },
            {
                "id": "yolo26l_depth",
                "name": "🔥 YOLO26l Large Monocular Depth (Độ sâu 3D chi tiết cao)",
                "path": str((self.workspace / "yolo26l-depth.pt").resolve() if (self.workspace / "yolo26l-depth.pt").exists() else "yolo26l-depth.pt"),
                "tag": "🔥 CHÍNH XÁC CAO",
                "exists": (self.workspace / "yolo26l-depth.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 53.6
            },
            {
                "id": "yolo26m_depth",
                "name": "⚡ YOLO26m Medium Monocular Depth (Cân bằng chuẩn)",
                "path": str((self.workspace / "yolo26m-depth.pt").resolve() if (self.workspace / "yolo26m-depth.pt").exists() else "yolo26m-depth.pt"),
                "tag": "⚡ KHUYÊN DÙNG",
                "exists": (self.workspace / "yolo26m-depth.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 36.2
            },
            {
                "id": "yolo26s_depth",
                "name": "🌊 YOLO26s Small Monocular Depth (Nhanh mượt)",
                "path": str((self.workspace / "yolo26s-depth.pt").resolve() if (self.workspace / "yolo26s-depth.pt").exists() else "yolo26s-depth.pt"),
                "tag": "✨ NHẸ",
                "exists": (self.workspace / "yolo26s-depth.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 24.1
            },
            {
                "id": "yolo26n_depth",
                "name": "🚀 YOLO26n Nano Monocular Depth (Siêu nhẹ ~8ms FPS cực cao)",
                "path": str((self.workspace / "yolo26n-depth.pt").resolve() if (self.workspace / "yolo26n-depth.pt").exists() else "yolo26n-depth.pt"),
                "tag": "🚀 SIÊU TỐC",
                "exists": (self.workspace / "yolo26n-depth.pt").exists(),
                "default_imgsz": 640,
                "size_mb": 12.4
            }
        ]

        res = {
            "all_in_one": all_in_one_presets,
            "pose": discovered_pose or all_in_one_presets,
            "detect": discovered_detect,
            "seg": seg_presets,
            "depth": depth_presets,
        }
        self._cached_presets = res
        self._last_preset_scan_time = time.time()
        return res

    def export_tensorrt(self, model_key: str = "pose", half: bool = True, imgsz: int = 640, device: int = 0) -> dict:
        """Converts model to high-performance TensorRT Engine (.engine) for 80-120 FPS inference."""
        import tensorrt as trt
        from pathlib import Path
        model = self._models.get(model_key)
        if model is None:
            if model_key == "pose": model = self.get_pose_model()
            elif model_key == "detect": model = self.get_detect_model()
            elif model_key == "depth": model = self.get_depth_model()
            else: model = self.get_pose_model()

        if model is None:
            raise RuntimeError(f"No model loaded for key: {model_key}")

        print(f"⚡ [TensorRT Export] Step 1: Exporting {model_key} to ONNX...")
        onnx_path = model.export(format="onnx", imgsz=imgsz, dynamic=True)
        onnx_file = Path(str(onnx_path))
        engine_file = onnx_file.with_suffix(".engine")

        print(f"⚡ [TensorRT Export] Step 2: Compiling {onnx_file.name} to TensorRT 11.2 Engine on GPU...")
        logger = trt.Logger(trt.Logger.INFO)
        builder = trt.Builder(logger)
        network = builder.create_network()
        parser = trt.OnnxParser(network, logger)

        with open(onnx_file, "rb") as f:
            if not parser.parse(f.read()):
                err_msg = str(parser.get_error(0))
                raise RuntimeError(f"ONNX Parser error: {err_msg}")

        config = builder.create_builder_config()
        config.set_memory_pool_limit(trt.MemoryPoolType.WORKSPACE, 4 * (1024**3))
        config.set_flag(trt.BuilderFlag.TF32)
        
        profile = builder.create_optimization_profile()
        input_name = network.get_input(0).name
        profile.set_shape(input_name, (1, 3, imgsz, imgsz), (4, 3, imgsz, imgsz), (16, 3, imgsz, imgsz))
        config.add_optimization_profile(profile)

        plan = builder.build_serialized_network(network, config)
        if plan is None:
            raise RuntimeError("TensorRT Engine compilation failed (build_serialized_network returned None)")

        with open(engine_file, "wb") as f_out:
            f_out.write(plan)

        print(f"✨ [TensorRT Export] Export complete: {engine_file}")
        return {"status": "success", "engine_path": str(engine_file), "half": half, "imgsz": imgsz}

    def export_openvino(self, model_key: str = "pose", half: bool = True, imgsz: int = 1024) -> dict:
        """Converts PyTorch model to Intel OpenVINO IR format (_openvino_model/ with .xml and .bin)."""
        model = self._models.get(model_key)
        if model is None:
            if model_key == "pose":
                model = self.get_pose_model()
            elif model_key == "detect":
                model = self.get_detect_model()
            elif model_key == "depth":
                model = self.get_depth_model()
            else:
                model = self.get_pose_model()

        if model is None:
            raise RuntimeError(f"No model loaded for key: {model_key}")

        print(f"💎 [OpenVINO Export] Converting {model_key} model to OpenVINO IR (half={half}, imgsz={imgsz})...")
        export_path = model.export(format="openvino", half=half, imgsz=imgsz, dynamic=True)
        print(f"✨ [OpenVINO Export] Export complete: {export_path}")
        return {"status": "success", "openvino_path": str(export_path), "half": half, "imgsz": imgsz}

    def set_engine(self, engine_type: str) -> dict:
        """Switches runtime inference engine instantly between PyTorch, TensorRT, and OpenVINO."""
        with self._lock:
            if engine_type == "tensorrt":
                if not _is_trt_available():
                    self._active_engine = "pytorch"
                    return {
                        "status": "error",
                        "message": "Môi trường Python chưa cài thư viện 'tensorrt'. Đang tiếp tục chạy trên [🔥 PyTorch (GPU)] của RTX 5060 Ti!"
                    }

                if self._engine_models["tensorrt"] is None:
                    candidates = list((self.workspace / "runs/pose").glob("**/*.engine")) + list(self.workspace.glob("*.engine"))
                    if not candidates:
                        self._active_engine = "pytorch"
                        return {"status": "error", "message": "Chưa có mô hình TensorRT Pose (.engine)! Hãy dùng [🔥 PyTorch (GPU)] hoặc bấm [⚙️ Biên Dịch .engine]."}
                    candidates.sort(key=lambda p: p.stat().st_mtime, reverse=True)
                    chosen = candidates[0]
                    try:
                        print(f"⚡ [ModelManager] Loading TensorRT engine into VRAM (first-time): {chosen.name}")
                        self._engine_models["tensorrt"] = YOLO(str(chosen.resolve()))
                    except Exception as trt_err:
                        self._active_engine = "pytorch"
                        return {"status": "error", "message": f"Không thể nạp TensorRT engine: {trt_err}"}
                else:
                    print(f"⚡ [ModelManager] Instantly switched to cached TensorRT engine ⚡")

                self._models["pose"] = self._engine_models["tensorrt"]
                self.active_pose_name = "⚡ TensorRT Pose (GPU)"
                self._active_engine = "tensorrt"
                return {"status": "success", "engine": "tensorrt"}

            elif engine_type == "openvino":
                if self._engine_models["openvino"] is None:
                    candidates = list((self.workspace / "runs/pose").glob("**/best_openvino_model")) + list(self.workspace.glob("*_openvino_model"))
                    if not candidates:
                        self._active_engine = "pytorch"
                        return {"status": "error", "message": "Chưa có mô hình OpenVINO! Hãy dùng [🔥 PyTorch (GPU)]."}
                    chosen = candidates[0]
                    print(f"💎 [ModelManager] Loading OpenVINO engine into memory (first-time): {chosen.name}")
                    self._engine_models["openvino"] = YOLO(str(chosen.resolve()))
                else:
                    print(f"💎 [ModelManager] Instantly switched to cached OpenVINO engine ⚡")

                self._models["pose"] = self._engine_models["openvino"]
                self.active_pose_name = "💎 OpenVINO Pose (CPU)"
                self._active_engine = "openvino"
                return {"status": "success", "engine": "openvino"}

            else:  # pytorch (default)
                self._active_engine = "pytorch"
                # Always restore a verified PyTorch pose model (.pt)
                if self.active_pose_path and self.active_pose_path.endswith(".pt") and Path(self.active_pose_path).exists():
                    self._models["pose"] = YOLO(self.active_pose_path)
                else:
                    self._models["pose"] = None
                    self.get_pose_model()
                self._engine_models["pytorch"] = self._models["pose"]
                self.active_pose_name = "🔥 PyTorch GPU"
                return {"status": "success", "engine": "pytorch", "path": self.active_pose_path}


