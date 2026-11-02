from __future__ import annotations

import warnings
warnings.filterwarnings("ignore")

import logging
logging.getLogger("ultralytics").setLevel(logging.ERROR)
logging.getLogger("torch").setLevel(logging.ERROR)

import cv2
import numpy as np
import torch
from ultralytics import YOLO

from src.live_stream.config import LiveConfig
from src.live_stream.model_manager import ModelManager
from src.live_stream.tracker import (
    filter_duplicate_detections,
    compute_box_metrics,
    letterbox_crop,
    unproject_keypoints,
    KeypointSmoother,
    PersistentCowTracker,
    CowTrack,
)
from src.live_stream.kinematics import KinematicsEngine
from src.live_stream.visualizer import Visualizer
from src.health.alert_generator import AlertGenerator
from src.health.activity_baseline import ActivityBaselineTracker
from src.health.health_score import HealthScoreCalculator

_STATIC_CLAHE = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
_NIGHT_INV_GAMMA = 1.0 / 0.65
_NIGHT_LUT = np.array([((i / 255.0) ** _NIGHT_INV_GAMMA) * 255 for i in range(256)]).astype("uint8")

def enhance_frame(frame: np.ndarray, filter_mode: str) -> np.ndarray:
    """Applies ultra-fast real-time image enhancement filters (CLAHE, Sharpen, Night Boost)."""
    if filter_mode == "clahe":
        # Fast CLAHE on L channel of LAB color space
        lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        cl = _STATIC_CLAHE.apply(l)
        return cv2.cvtColor(cv2.merge((cl, a, b)), cv2.COLOR_LAB2BGR)
    elif filter_mode == "sharpen":
        # Ultra-fast unsharp mask
        gaussian = cv2.GaussianBlur(frame, (0, 0), 2.0)
        return cv2.addWeighted(frame, 1.5, gaussian, -0.5, 0)
    elif filter_mode == "night":
        # Ultra-fast 0ms LUT lookup for dark barn corners
        return cv2.LUT(frame, _NIGHT_LUT)
    return frame

class InferencePipeline:
    """High-throughput asynchronous AI pipeline orchestrating Detection, Segmentation, and Pose models with zero-flicker persistence."""

    def __init__(self, model_manager: ModelManager, visualizer: Visualizer):
        self.model_manager = model_manager
        self.visualizer = visualizer
        self.persistent_tracker = PersistentCowTracker(
            max_missed_frames=45,
            iou_match_thresh=0.28,
            center_dist_thresh=0.42,
            alpha_box=0.45,
            alpha_kpt=0.60,
        )
        self.kpt_smoother = self.persistent_tracker.kpt_smoother
        self.kinematics_engine = KinematicsEngine()
        self.alert_generator = AlertGenerator()
        self.activity_tracker = ActivityBaselineTracker()
        self.health_calculator = HealthScoreCalculator()
        self.latest_health_summaries: list[dict] = []
        self.latest_detections: list[dict] = []
        self._frame_count: int = 0
        self._cached_eartags: list[dict] = []
        self._last_tag_frame: int = -999

    def get_kinematics_summary(self) -> dict:
        """Returns herd health and live biomechanics metrics."""
        return self.kinematics_engine.get_summary()

    def get_health_overview(self) -> dict:
        """Returns structured health telemetry for the herd and all active cows."""
        summaries = list(self.latest_health_summaries)
        total = len(summaries)
        healthy = sum(1 for s in summaries if s.get("health_status") == "HEALTHY")
        warn = sum(1 for s in summaries if "WARN" in s.get("health_status", ""))
        alert = sum(1 for s in summaries if "ALERT" in s.get("health_status", ""))
        avg_score = round(sum(s.get("health_score", 100.0) for s in summaries) / max(1, total), 1)

        return {
            "total_active": total,
            "healthy_count": healthy,
            "warn_count": warn,
            "alert_count": alert,
            "avg_health_score": avg_score,
            "cows": summaries,
        }

    def is_ready(self) -> bool:
        """Returns True if models are already loaded in memory."""
        return (
            self.model_manager._models.get("detect") is not None
            and self.model_manager._models.get("pose") is not None
        )

    def reset(self) -> None:
        """Resets tracking history between video loads/seeks."""
        self.persistent_tracker.reset()
        self.kinematics_engine.reset()
        self.latest_health_summaries.clear()
        self._frame_count = 0
        self._cached_eartags.clear()
        self._last_tag_frame = -999

    def process_frame(self, frame: np.ndarray, config: LiveConfig) -> np.ndarray:
        """Runs end-to-end multi-model inference and renders visual layers under torch.inference_mode()."""
        self.persistent_tracker.set_environment(
            config.ambient_temperature_c if config.heat_stress_enabled else None,
            config.ambient_humidity_pct if config.heat_stress_enabled else None,
        )
        if config.image_filter and config.image_filter != "normal":
            frame = enhance_frame(frame, config.image_filter)

        h_f, w_f = frame.shape[:2]
        is_cuda = str(config.device) != "cpu" and torch.cuda.is_available()
        use_half = is_cuda and getattr(config, "use_half", True)
        self._frame_count += 1

        with torch.inference_mode():
            # =========================================================================
            # 1. 🌟 4-IN-1 HYBRID ENGINE (DETECT + POSE + SEGMENT + DEPTH FUSION)
            # =========================================================================
            if config.mode == "all_in_one":
                try:
                    det_m = self.model_manager.get_detect_model()
                    pose_m = self.model_manager.get_pose_model()
                    seg_m = self.model_manager.get_seg_model() if config.layer_mask else None
                    depth_m = self.model_manager.get_depth_model() if config.layer_depth else None

                    # --- Dual Engine Architecture: Master Detect v6.3/v6.4 (Primary) + Crop-Zoom Pose ---
                    is_turbo = getattr(config, "turbo_mode", True)
                    use_crop_zoom = getattr(config, "crop_zoom_pose", True)
                    # Only fallback to single-pass if detect model is completely missing
                    single_pass_turbo = (det_m is None) and (pose_m is not None)

                    # Dual Engine Stride & Detection Configuration
                    eff_target_fps = getattr(config, "target_fps", 30)
                    if eff_target_fps <= 30:
                        det_stride = 1
                        pose_stride = 1
                    else:  # >= 60 FPS Turbo Mode: Interleave Detect and Pose
                        det_stride = 2
                        pose_stride = 2

                    if eff_target_fps >= 60:
                        should_detect = (self._frame_count % 2 == 0) or len(self.persistent_tracker.tracks) == 0
                    else:
                        should_detect = (self._frame_count % det_stride == 0) or len(self.persistent_tracker.tracks) == 0

                    p_kpts_single = None
                    if single_pass_turbo:
                        # ⚡ 100+ FPS TURBO ENGINE: Pose Model produces Detect + Pose in 1 forward pass
                        if config.enable_tracking:
                            pose_full_res = pose_m.track(
                                frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                                device=config.device, persist=True, tracker="bytetrack.yaml", verbose=False
                            )[0]
                        else:
                            pose_full_res = pose_m.predict(
                                frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                                device=config.device, verbose=False
                            )[0]
                        raw_boxes = pose_full_res.boxes.xyxy.cpu().numpy() if pose_full_res.boxes is not None and len(pose_full_res.boxes) > 0 else np.empty((0, 4))
                        raw_confs = pose_full_res.boxes.conf.cpu().numpy() if pose_full_res.boxes is not None and len(pose_full_res.boxes) > 0 else np.empty((0,))
                        raw_clses = np.zeros(len(raw_boxes), dtype=np.float32)
                        raw_track_ids = pose_full_res.boxes.id.int().cpu().numpy() if (pose_full_res.boxes is not None and hasattr(pose_full_res.boxes, "id") and pose_full_res.boxes.id is not None) else None
                        p_kpts_single = pose_full_res.keypoints.data.cpu().numpy() if (pose_full_res.keypoints is not None and len(pose_full_res.keypoints) > 0) else np.empty((0, 16, 3))
                        cand_boxes = list(raw_boxes)
                        cand_confs = list(raw_confs)
                        cand_clses = list(raw_clses)
                        cand_tids = [int(raw_track_ids[i]) if (raw_track_ids is not None and i < len(raw_track_ids)) else None for i in range(len(raw_boxes))]
                        seg_polys_dict = {}

                        if config.enable_tracking:
                            active_tracks = self.persistent_tracker.step(raw_boxes, raw_confs, raw_clses, cand_tids)
                        else:
                            active_tracks = [CowTrack(i + 1, b, c, int(cl)) for i, (b, c, cl) in enumerate(zip(raw_boxes, raw_confs, raw_clses))]
                            for track in active_tracks:
                                track.set_environment(
                                    config.ambient_temperature_c if config.heat_stress_enabled else None,
                                    config.ambient_humidity_pct if config.heat_stress_enabled else None,
                                )
                    else:
                        # --- Branch A: High-Recall Master Detection with ByteTrack Tracking ---
                        cand_boxes = []
                        cand_confs = []
                        cand_clses = []
                        cand_tids = []

                        if should_detect and det_m is not None:
                            if config.enable_tracking:
                                det_res = det_m.track(
                                    frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                                    device=config.device, persist=True, tracker="bytetrack.yaml", verbose=False
                                )[0]
                            else:
                                det_res = det_m.predict(
                                    frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                                    device=config.device, verbose=False
                                )[0]

                            if det_res is not None and det_res.boxes is not None and len(det_res.boxes) > 0:
                                raw_boxes = det_res.boxes.xyxy.cpu().numpy()
                                raw_confs = det_res.boxes.conf.cpu().numpy()
                                raw_clses = det_res.boxes.cls.cpu().numpy() if det_res.boxes.cls is not None else np.zeros(len(raw_boxes))
                                raw_track_ids = det_res.boxes.id.int().cpu().numpy() if (hasattr(det_res.boxes, "id") and det_res.boxes.id is not None) else None
                                for i, (b, c, cl) in enumerate(zip(raw_boxes, raw_confs, raw_clses)):
                                    cand_boxes.append(b)
                                    cand_confs.append(float(c))
                                    cand_clses.append(float(cl))
                                    cand_tids.append(int(raw_track_ids[i]) if (raw_track_ids is not None and i < len(raw_track_ids)) else None)

                        # --- Branch B: Instance Segmentation (Only when layer_mask is ON) ---
                        seg_polys_dict = {}
                        if seg_m is not None and config.layer_mask and should_detect:
                            try:
                                seg_conf = max(0.18, config.conf - 0.04)
                                seg_res = seg_m(frame, imgsz=config.imgsz, conf=seg_conf, classes=[19], device=config.device, verbose=False)[0]
                                if seg_res.masks is not None and len(seg_res.masks) > 0:
                                    s_boxes = seg_res.boxes.xyxy.cpu().numpy()
                                    s_confs = seg_res.boxes.conf.cpu().numpy()
                                    s_polys = seg_res.masks.xy

                                    for s_i, s_box in enumerate(s_boxes):
                                        s_conf = float(s_confs[s_i])
                                        s_poly = s_polys[s_i]

                                        max_iou = 0.0
                                        best_cand_idx = -1
                                        for c_i, c_box in enumerate(cand_boxes):
                                            iou_val, _, _ = compute_box_metrics(c_box, s_box)
                                            if iou_val > max_iou:
                                                max_iou = iou_val
                                                best_cand_idx = c_i

                                        if max_iou >= 0.25 and best_cand_idx >= 0:
                                            seg_polys_dict[best_cand_idx] = s_poly
                                        elif max_iou < 0.20 and s_conf >= 0.25:
                                            new_idx = len(cand_boxes)
                                            cand_boxes.append(s_box)
                                            cand_confs.append(s_conf)
                                            cand_clses.append(0.0)
                                            cand_tids.append(None)
                                            seg_polys_dict[new_idx] = s_poly
                            except Exception:
                                pass

                        # --- Branch C: Convert to numpy arrays for Smart Duplicate Suppression ---
                        if cand_boxes:
                            all_b = np.array(cand_boxes, dtype=np.float32)
                            all_c = np.array(cand_confs, dtype=np.float32)
                            all_cl = np.array(cand_clses, dtype=np.float32)
                            all_tid = np.array([t if t is not None else -1 for t in cand_tids], dtype=int)

                            if config.enable_anti_duplicate:
                                f_boxes, f_confs, f_clses, _, f_track_ids, _ = filter_duplicate_detections(
                                    all_b, all_c, all_cl, None, all_tid, None,
                                    iou_thresh=config.iou_filter_thresh,
                                    ios_thresh=config.ios_filter_thresh,
                                    center_thresh=config.center_ratio_thresh
                                )
                            else:
                                f_boxes, f_confs, f_clses, f_track_ids = all_b, all_c, all_cl, all_tid

                            pass_track_ids = [int(t) if t > 0 else None for t in f_track_ids] if f_track_ids is not None else None
                        else:
                            f_boxes = np.empty((0, 4))
                            f_confs = np.empty((0,))
                            f_clses = np.empty((0,))
                            pass_track_ids = None

                        # --- Step 3: Multi-Frame Persistent Tracker Step ---
                        if config.enable_tracking:
                            if should_detect or len(cand_boxes) > 0:
                                active_tracks = self.persistent_tracker.step(f_boxes, f_confs, f_clses, pass_track_ids)
                            else:
                                active_tracks = self.persistent_tracker.get_active_tracks()
                        else:
                            if should_detect or len(cand_boxes) > 0:
                                active_tracks = [CowTrack(i + 1, b, c, int(cl)) for i, (b, c, cl) in enumerate(zip(f_boxes, f_confs, f_clses))]
                                for track in active_tracks:
                                    track.set_environment(
                                        config.ambient_temperature_c if config.heat_stress_enabled else None,
                                        config.ambient_humidity_pct if config.heat_stress_enabled else None,
                                    )
                            else:
                                active_tracks = self.persistent_tracker.get_active_tracks()

                    if active_tracks:
                        boxes = np.array([t.box for t in active_tracks], dtype=np.float32)
                        confs = np.array([t.conf for t in active_tracks], dtype=np.float32)
                        clses = np.array([t.cls_id for t in active_tracks], dtype=np.float32)
                        track_ids = np.array([t.track_id for t in active_tracks], dtype=int)
                    else:
                        boxes = np.empty((0, 4))
                        confs = np.empty((0,))
                        clses = np.empty((0,))
                        track_ids = np.empty((0,))

                    # --- Step 4: Associate Segmentation Masks ---
                    matched_masks = [None] * len(active_tracks)
                    for d_i, trk in enumerate(active_tracks):
                        if trk.missed_frames == 0 and d_i in seg_polys_dict:
                            trk.update_mask(seg_polys_dict[d_i])
                        matched_masks[d_i] = trk.mask

                    # --- Step 5: 🚀 Top-Down Dual Pose Engine (Fast Full-Frame or Crop-Zoom) ---
                    kpts_mapped = []
                    need_pose = config.layer_skeleton or getattr(config, "layer_obb", True) or config.layer_health
                    if len(active_tracks) > 0 and pose_m is not None and need_pose:
                        if single_pass_turbo and p_kpts_single is not None:
                            # If only Pose model is loaded (no detect model), reuse single-pass keypoints directly
                            for trk in active_tracks:
                                kpts_mapped.append(trk.kpts if trk.kpts is not None else np.zeros((16, 3), dtype=np.float32))
                        elif (not use_crop_zoom) or eff_target_fps >= 60:
                            # ⚡ High-Speed 1-Pass Full-Frame Pose (11ms for all cows simultaneously)
                            if eff_target_fps >= 60:
                                should_pose = (self._frame_count % 2 == 1) or any(trk.kpts is None for trk in active_tracks)
                            else:
                                should_pose = (self._frame_count % pose_stride == 0) or any(trk.kpts is None for trk in active_tracks)

                            if should_pose:
                                pose_full = pose_m(frame, imgsz=min(640, config.imgsz), conf=max(0.10, config.conf_kpt - 0.08), device=config.device, verbose=False)[0]
                                p_boxes = pose_full.boxes.xyxy.cpu().numpy() if (pose_full.boxes is not None and len(pose_full.boxes) > 0) else np.empty((0, 4))
                                p_kpts = pose_full.keypoints.data.cpu().numpy() if (pose_full.keypoints is not None and len(pose_full.keypoints) > 0) else np.empty((0, 16, 3))

                                for trk in active_tracks:
                                    best_iou = 0.0
                                    best_idx = -1
                                    for p_i, pb in enumerate(p_boxes):
                                        iou, _, _ = compute_box_metrics(trk.box, pb)
                                        if iou > best_iou:
                                            best_iou = iou
                                            best_idx = p_i
                                    if best_iou >= 0.18 and best_idx >= 0:
                                        raw_kpt = p_kpts[best_idx]
                                        real_kpts = self.kpt_smoother.update(trk.track_id, raw_kpt) if config.enable_tracking else raw_kpt
                                        trk.update_pose(real_kpts)

                            for trk in active_tracks:
                                kpts_mapped.append(trk.kpts if trk.kpts is not None else np.zeros((16, 3), dtype=np.float32))
                        else:
                            # 🎯 2-Stage High-Res Crop Zoom (for detailed 30 FPS inspector)
                            crop_size = int(getattr(config, "crop_imgsz", 600))
                            crops_batch = []
                            metas = []
                            target_trks = []

                            for trk in active_tracks:
                                need_crop = (trk.kpts is None) or ((trk.track_id + self._frame_count) % pose_stride == 0)
                                if need_crop:
                                    c_img, meta = letterbox_crop(frame, trk.box, target_size=crop_size, pad_ratio=0.15)
                                    crops_batch.append(c_img)
                                    metas.append(meta)
                                    target_trks.append(trk)

                            if len(crops_batch) > 0:
                                pose_batch_res = []
                                chunk_size = 8
                                for c_idx in range(0, len(crops_batch), chunk_size):
                                    chunk = crops_batch[c_idx:c_idx + chunk_size]
                                    try:
                                        chunk_res = pose_m(chunk, imgsz=crop_size, conf=max(0.08, config.conf_kpt - 0.12), device=config.device, verbose=False)
                                        pose_batch_res.extend(chunk_res)
                                    except Exception:
                                        for single_c in chunk:
                                            try:
                                                s_res = pose_m(single_c, imgsz=crop_size, conf=max(0.08, config.conf_kpt - 0.12), device=config.device, verbose=False)[0]
                                                pose_batch_res.append(s_res)
                                            except Exception:
                                                pass

                                for trk, p_res, meta in zip(target_trks, pose_batch_res, metas):
                                    if p_res.keypoints is not None and len(p_res.keypoints) > 0:
                                        best_det = 0
                                        if len(p_res.boxes) > 1:
                                            c_mid = (crop_size * 0.5, crop_size * 0.5)
                                            min_d = float("inf")
                                            for b_i, b in enumerate(p_res.boxes.xyxy.cpu().numpy()):
                                                d = float(np.hypot((b[0] + b[2]) * 0.5 - c_mid[0], (b[1] + b[3]) * 0.5 - c_mid[1]))
                                                if d < min_d:
                                                    min_d = d
                                                    best_det = b_i
                                        k_crop = p_res.keypoints.data[best_det].cpu().numpy()
                                        raw_kpt = unproject_keypoints(k_crop, meta)
                                        if config.enable_tracking:
                                            real_kpts = self.kpt_smoother.update(trk.track_id, raw_kpt)
                                        else:
                                            real_kpts = raw_kpt
                                        trk.update_pose(real_kpts)

                            for trk in active_tracks:
                                kpts_mapped.append(trk.kpts if trk.kpts is not None else np.zeros((16, 3), dtype=np.float32))

                        health_summaries = [trk.get_health_summary() for trk in active_tracks]
                        self.latest_health_summaries = health_summaries
                        self.kinematics_engine.update(active_tracks)

                        # Build normalized detections data for real-time Web dashboard
                        w_den = max(1.0, float(w_f))
                        h_den = max(1.0, float(h_f))
                        real_detections = []
                        for trk in active_tracks:
                            bx1, by1, bx2, by2 = trk.box
                            pct_x = round((float(bx1) / w_den) * 100.0, 2)
                            pct_y = round((float(by1) / h_den) * 100.0, 2)
                            pct_w = round(((float(bx2) - float(bx1)) / w_den) * 100.0, 2)
                            pct_h = round(((float(by2) - float(by1)) / h_den) * 100.0, 2)

                            kpt_list = []
                            if trk.kpts is not None and len(trk.kpts) > 0:
                                for kp_i, kp in enumerate(trk.kpts):
                                    kx, ky, kc = float(kp[0]), float(kp[1]), float(kp[2])
                                    kpt_list.append({
                                        "id": f"kp-{kp_i}",
                                        "x": round((kx / w_den) * 100.0, 2),
                                        "y": round((ky / h_den) * 100.0, 2),
                                        "conf": round(kc, 2),
                                    })

                            sev = "critical" if "ALERT" in getattr(trk, "health_status", "") else ("warning" if "WARN" in getattr(trk, "health_status", "") else "normal")
                            cow_tag_str = getattr(trk, "eartag_text", "") or f"VN-{4350 + trk.track_id}"

                            real_detections.append({
                                "id": f"real-cow-{trk.track_id}",
                                "codeIndex": trk.track_id,
                                "cowId": cow_tag_str,
                                "rfidTag": f"982000{143000 + trk.track_id}",
                                "confidence": round(float(trk.conf), 3),
                                "severity": sev,
                                "boxCoords": {"x": pct_x, "y": pct_y, "w": pct_w, "h": pct_h},
                                "keypoints": kpt_list,
                                "locomotionScore": round(float(getattr(trk, "locomotion_score", 1.0)), 1),
                                "locomotionLabel": getattr(trk, "locomotion_label", "Bình thường"),
                                "bodyTemp": round(float(getattr(trk, "body_temp", 38.5)), 1),
                                "bcsScore": round(float(getattr(trk, "bcs_score", 3.0)), 2),
                                "posture": getattr(trk, "behavior_code", "standing"),
                                "alertNote": getattr(trk, "recommendation", "Hoạt động bình thường")
                            })
                        self.latest_detections = real_detections

                        # Auto-log activity and generate clinical alerts
                        for trk in active_tracks:
                            dt_step = 0.04  # ~25 FPS
                            is_lying = getattr(trk, "behavior_code", "") == "lying"
                            posture = "lying" if is_lying else "standing"
                            self.activity_tracker.record_seconds(trk.track_id, posture, dt_step)

                            # Trigger real-time clinical warnings
                            if trk.health_status == "ALERT_LAMENESS_SEVERE":
                                self.alert_generator.generate(
                                    cow_id=trk.track_id,
                                    alert_type="lameness",
                                    severity="critical",
                                    message=f"Bò #{trk.track_id}: {trk.locomotion_label}",
                                    confidence=0.90,
                                    health_score=trk.health_score,
                                    recommendation=trk.recommendation,
                                )
                            elif trk.health_status == "WARN_LAMENESS_MILD":
                                self.alert_generator.generate(
                                    cow_id=trk.track_id,
                                    alert_type="lameness",
                                    severity="check_required",
                                    message=f"Bò #{trk.track_id}: {trk.locomotion_label}",
                                    confidence=0.75,
                                    health_score=trk.health_score,
                                    recommendation=trk.recommendation,
                                )
                            elif trk.health_status == "ALERT_LETHARGY_LYING":
                                self.alert_generator.generate(
                                    cow_id=trk.track_id,
                                    alert_type="prolonged_lying",
                                    severity="urgent_check",
                                    message=f"Bò #{trk.track_id}: Nằm bất thường quá lâu ({trk.lying_counter} frames liên tục)",
                                    confidence=0.85,
                                    health_score=trk.health_score,
                                    recommendation=trk.recommendation,
                                )
                            elif trk.health_status == "ALERT_HEAT_STRESS":
                                self.alert_generator.generate(
                                    cow_id=trk.track_id,
                                    alert_type="heat_stress",
                                    severity="urgent_check",
                                    message=f"Bò #{trk.track_id}: Nguy cơ sốc nhiệt cao (THI {trk.heat_thi})",
                                    confidence=0.80,
                                    health_score=trk.health_score,
                                    recommendation=trk.recommendation,
                                )
                    else:
                        health_summaries = []
                        self.latest_health_summaries = []

                    # --- Step 6: Monocular Depth 3D Relief Overlay (If layer_depth is toggled) ---
                    if config.layer_depth and depth_m is not None:
                        try:
                            d_res = depth_m.predict(frame, imgsz=384, device=config.device, verbose=False)[0]
                            d_colored = d_res.plot()
                            frame = cv2.addWeighted(frame, 0.70, cv2.resize(d_colored, (w_f, h_f)), 0.30, 0)
                        except Exception as e:
                            pass

                    # --- Step 7: 🏷️ Realtime Cow Ear Tag Detection & Batch OCR (If layer_eartag is toggled) ---
                    eartags_list = []
                    if getattr(config, "layer_eartag", True) and len(active_tracks) > 0:
                        # Adaptive detection frequency: run every 20 frames for new untagged cows, or 60 frames for refresh
                        has_untagged_cows = any(t.eartag is None for t in active_tracks)
                        stride_tags = 20 if has_untagged_cows else 60
                        should_detect_tags = (self._frame_count - self._last_tag_frame >= stride_tags)

                        if should_detect_tags:
                            self._last_tag_frame = self._frame_count
                            try:
                                eartag_m = self.model_manager.get_eartag_model()
                                if eartag_m is not None:
                                    tag_conf = getattr(config, "eartag_conf", 0.25)
                                    tag_imgsz = min(640, config.imgsz)
                                    tag_res = eartag_m.predict(frame, imgsz=tag_imgsz, conf=tag_conf, device=config.device, verbose=False)[0]
                                    new_tags = []

                                    if tag_res.boxes is not None and len(tag_res.boxes) > 0:
                                        t_boxes = tag_res.boxes.xyxy.cpu().numpy()
                                        t_confs = tag_res.boxes.conf.cpu().numpy()
                                        ocr_eng = self.model_manager.get_ocr_engine()
                                        fh, fw = frame.shape[:2]

                                        crops_to_ocr = []
                                        tag_meta_list = []

                                        for tb, tc in zip(t_boxes, t_confs):
                                            tx_c = float(tb[0] + tb[2]) * 0.5
                                            ty_c = float(tb[1] + tb[3]) * 0.5

                                            # Anatomical matching: Prioritize distance to Head Keypoint #0 or Neck #1
                                            best_trk = None
                                            best_dist = 999999.0
                                            for trk in active_tracks:
                                                cb = trk.box
                                                # First check if inside cow bounding box (with slight 15% tolerance)
                                                pw = (cb[2] - cb[0]) * 0.15
                                                ph = (cb[3] - cb[1]) * 0.15
                                                if (cb[0] - pw) <= tx_c <= (cb[2] + pw) and (cb[1] - ph) <= ty_c <= (cb[3] + ph):
                                                    if trk.kpts is not None and len(trk.kpts) >= 2 and trk.kpts[0][2] >= 0.15:
                                                        hx, hy = trk.kpts[0][0], trk.kpts[0][1]
                                                        d = float(np.hypot(tx_c - hx, ty_c - hy))
                                                    else:
                                                        d = float(np.hypot(tx_c - (cb[0] + cb[2]) * 0.5, ty_c - (cb[1] + cb[3]) * 0.5))
                                                    if d < best_dist:
                                                        best_dist = d
                                                        best_trk = trk

                                            bx1 = max(0, min(fw - 1, int(tb[0])))
                                            by1 = max(0, min(fh - 1, int(tb[1])))
                                            bx2 = max(0, min(fw - 1, int(tb[2])))
                                            by2 = max(0, min(fh - 1, int(tb[3])))

                                            tag_meta = {
                                                "box": tb,
                                                "conf": float(tc),
                                                "cow_id": best_trk.track_id if best_trk else None,
                                                "trk": best_trk,
                                                "tag_text": best_trk.eartag if (best_trk and best_trk.eartag) else "",
                                                "ocr_conf": best_trk.eartag_conf if (best_trk and best_trk.eartag) else 0.0,
                                                "is_locked": best_trk.is_eartag_locked if best_trk else False,
                                            }

                                            if (bx2 - bx1) >= 8 and (by2 - by1) >= 8:
                                                tag_crop = frame[by1:by2, bx1:bx2]
                                                crops_to_ocr.append(tag_crop)
                                                tag_meta_list.append(tag_meta)
                                            else:
                                                tag_meta_list.append(tag_meta)

                                        # Vectorized Batch OCR
                                        if ocr_eng is not None and len(crops_to_ocr) > 0:
                                            try:
                                                ocr_results = ocr_eng.read_tags_batch(crops_to_ocr)
                                                for meta, (read_text, r_conf) in zip(tag_meta_list, ocr_results):
                                                    if read_text:
                                                        meta["tag_text"] = read_text
                                                        meta["ocr_conf"] = float(r_conf)
                                                        if meta["trk"] is not None:
                                                            meta["trk"].update_eartag(read_text, r_conf)
                                                            meta["tag_text"] = meta["trk"].eartag or read_text
                                                            meta["ocr_conf"] = meta["trk"].eartag_conf
                                                            meta["is_locked"] = meta["trk"].is_eartag_locked
                                            except Exception:
                                                pass

                                        self._cached_eartags = tag_meta_list
                            except Exception:
                                pass

                        # Keep tracked cows' verified tags synchronized in HUD
                        for c_tag in self._cached_eartags:
                            cid = c_tag.get("cow_id")
                            if cid is not None:
                                for trk in active_tracks:
                                    if trk.track_id == cid and trk.eartag:
                                        c_tag["tag_text"] = trk.eartag
                                        c_tag["is_locked"] = trk.is_eartag_locked
                                        break
                        eartags_list = self._cached_eartags

                    # --- Step 8: 🥛 Realtime Cow Udder Health & Mastitis Classification (Vectorized Batch) ---
                    if getattr(config, "layer_mastitis", True) and len(active_tracks) > 0 and (self._frame_count % 45 == 0):
                        try:
                            mastitis_m = self.model_manager.get_mastitis_model()
                            if mastitis_m is not None:
                                fh, fw = frame.shape[:2]
                                udder_crops = []
                                udder_trks = []
                                for trk in active_tracks:
                                    cb = trk.box
                                    cw = cb[2] - cb[0]
                                    ch = cb[3] - cb[1]
                                    if cw >= 30 and ch >= 30:
                                        ux1 = max(0, int(cb[0] + cw * 0.20))
                                        ux2 = min(fw, int(cb[2] - cw * 0.15))
                                        uy1 = max(0, int(cb[1] + ch * 0.45))
                                        uy2 = min(fh, int(cb[3] - ch * 0.05))
                                        if (ux2 - ux1) >= 20 and (uy2 - uy1) >= 20:
                                            udder_crop = frame[uy1:uy2, ux1:ux2]
                                            udder_crops.append(udder_crop)
                                            udder_trks.append(trk)
                                if udder_crops:
                                    m_results = mastitis_m.predict(udder_crops, imgsz=224, device=config.device, verbose=False)
                                    for trk, m_res in zip(udder_trks, m_results):
                                        top_cls = m_res.names[m_res.probs.top1]
                                        top_conf = float(m_res.probs.top1conf.item())
                                        is_mastitis = (top_cls == "mastitis_positive")
                                        trk.update_mastitis(is_mastitis, top_conf)
                        except Exception:
                            pass

                    # Refresh health summaries with latest mastitis & milk yield state
                    health_summaries = [trk.get_health_summary() for trk in active_tracks]

                    kpts_arr = np.array(kpts_mapped, dtype=np.float32) if (kpts_mapped and len(kpts_mapped) > 0) else None

                    return self.visualizer.render(
                        frame, config, boxes, confs, clses, track_ids, kpts_arr, matched_masks,
                        health_summaries=health_summaries,
                        eartags=eartags_list
                    )

                except Exception as e:
                    import traceback
                    traceback.print_exc()
                    err_frame = frame.copy()
                    cv2.putText(err_frame, f"4-in-1 Hybrid Pipeline Error: {e}", (20, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                    return err_frame

            # =========================================================================
            # 2. 🌊 DEPTH ESTIMATION MODE (YOLO26-DEPTH REALTIME 3D)
            # =========================================================================
            elif config.mode == "depth":
                try:
                    depth_m = self.model_manager.get_depth_model()
                    if depth_m is not None:
                        res = depth_m.predict(frame, imgsz=config.imgsz, device=config.device, verbose=False)[0]
                        depth_colored = res.plot()
                        return self.visualizer.render_depth(depth_colored, frame, config)
                except Exception as e:
                    err_frame = frame.copy()
                    cv2.putText(err_frame, f"Depth Pipeline Error: {e}", (20, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                    return err_frame

            # =========================================================================
            # 3. STANDALONE MODES (POSE / DETECT / SEGMENT)
            # =========================================================================
            else:
                if config.mode == "pose":
                    active_model = self.model_manager.get_pose_model()
                elif config.mode == "seg":
                    active_model = self.model_manager.get_seg_model()
                elif config.mode == "depth":
                    active_model = self.model_manager.get_depth_model()
                elif config.mode == "detect":
                    active_model = self.model_manager.get_detect_model()
                else:
                    active_model = self.model_manager._models.get("active") or self.model_manager.get_detect_model()

                if active_model is not None:
                    try:
                        if config.enable_tracking:
                            results = active_model.track(
                                frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                                device=config.device, persist=True, tracker="bytetrack.yaml", verbose=False
                            )[0]
                        else:
                            results = active_model.predict(
                                frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                                device=config.device, verbose=False
                            )[0]

                        raw_boxes = results.boxes.xyxy.cpu().numpy() if results.boxes is not None and len(results.boxes) > 0 else np.empty((0, 4))
                        raw_confs = results.boxes.conf.cpu().numpy() if results.boxes is not None and len(results.boxes) > 0 else np.empty((0,))
                        raw_clses = results.boxes.cls.cpu().numpy() if results.boxes is not None and results.boxes.cls is not None and len(results.boxes) > 0 else np.zeros((len(raw_boxes),))
                        
                        raw_track_ids = None
                        if results.boxes is not None and hasattr(results.boxes, "id") and results.boxes.id is not None:
                            raw_track_ids = results.boxes.id.int().cpu().numpy()

                        need_kpts = config.layer_skeleton or getattr(config, "layer_obb", True)
                        raw_kpts = results.keypoints.data.cpu().numpy() if (config.mode in ["pose", "all_in_one"] or need_kpts) and results.keypoints is not None and len(results.keypoints) > 0 else None
                        raw_masks = results.masks.xy if (config.mode in ["seg"] or getattr(config, "layer_mask", False)) and results.masks is not None and len(results.masks) > 0 else None

                        if config.enable_anti_duplicate and len(raw_boxes) > 0:
                            boxes, confs, clses, kpts, track_ids, masks = filter_duplicate_detections(
                                raw_boxes, raw_confs, raw_clses, raw_kpts, raw_track_ids, raw_masks,
                                iou_thresh=config.iou_filter_thresh,
                                ios_thresh=config.ios_filter_thresh,
                                center_thresh=config.center_ratio_thresh
                            )
                        else:
                            boxes, confs, clses, kpts, track_ids, masks = raw_boxes, raw_confs, raw_clses, raw_kpts, raw_track_ids, raw_masks

                        # 🚀 Fast Batch Pose Rescue: Only when crop_zoom_pose is explicitly enabled
                        if getattr(config, "crop_zoom_pose", False) and config.mode == "pose" and config.layer_skeleton and len(boxes) > 0:
                            missing_indices = []
                            crops = []
                            crop_offsets = []

                            if kpts is None or len(kpts) < len(boxes):
                                padded_kpts = np.zeros((len(boxes), 16, 3), dtype=np.float32)
                                if kpts is not None:
                                    padded_kpts[:len(kpts)] = kpts
                                kpts = padded_kpts

                            for b_i, b in enumerate(boxes):
                                valid_cnt = sum(1 for kp in kpts[b_i] if kp[2] >= 0.12)
                                if valid_cnt < 6:
                                    x1, y1, x2, y2 = map(int, b)
                                    pw = int((x2 - x1) * 0.08)
                                    ph = int((y2 - y1) * 0.08)
                                    cx1 = max(0, x1 - pw)
                                    cy1 = max(0, y1 - ph)
                                    cx2 = min(frame.shape[1], x2 + pw)
                                    cy2 = min(frame.shape[0], y2 + ph)
                                    if cx2 > cx1 + 20 and cy2 > cy1 + 20:
                                        crops.append(frame[cy1:cy2, cx1:cx2])
                                        crop_offsets.append((cx1, cy1))
                                        missing_indices.append(b_i)
                                    if len(crops) >= 3:
                                        break

                            if crops:
                                try:
                                    p_model = self.model_manager.get_pose_model()
                                    if p_model is not None:
                                        c_results = p_model(crops, imgsz=640, conf=0.10, device=config.device, verbose=False)
                                        for m_i, (c_res, (ox, oy)) in enumerate(zip(c_results, crop_offsets)):
                                            orig_idx = missing_indices[m_i]
                                            if c_res.keypoints is not None and len(c_res.keypoints) > 0:
                                                c_kp = c_res.keypoints.data[0].cpu().numpy().copy()
                                                c_kp[:, 0] += ox
                                                c_kp[:, 1] += oy
                                                kpts[orig_idx] = c_kp
                                except Exception as p_err:
                                    pass

                        # Multi-Frame Persistent Tracker Step for Standalone Modes
                        if config.enable_tracking and len(boxes) > 0:
                            active_tracks = self.persistent_tracker.step(boxes, confs, clses, track_ids)
                            if active_tracks:
                                boxes = np.array([t.box for t in active_tracks], dtype=np.float32)
                                confs = np.array([t.conf for t in active_tracks], dtype=np.float32)
                                clses = np.array([t.cls_id for t in active_tracks], dtype=np.float32)
                                track_ids = np.array([t.track_id for t in active_tracks], dtype=int)
                                if kpts is not None and len(kpts) > 0:
                                    smoothed_kpts = []
                                    for i, kp in enumerate(kpts):
                                        tid = int(track_ids[i]) if i < len(track_ids) else (i + 1)
                                        skp = self.kpt_smoother.update(tid, kp)
                                        smoothed_kpts.append(skp)
                                        if i < len(active_tracks):
                                            active_tracks[i].update_pose(skp)
                                    kpts = np.array(smoothed_kpts, dtype=np.float32)

                                health_summaries = [t.get_health_summary() for t in active_tracks]
                                self.latest_health_summaries = health_summaries
                            else:
                                health_summaries = []
                                self.latest_health_summaries = []
                        else:
                            health_summaries = []
                            self.latest_health_summaries = []

                        # 🏷️ Cow Ear Tag Detection (If layer_eartag is toggled)
                        eartags_list = []
                        if getattr(config, "layer_eartag", True):
                            try:
                                eartag_m = self.model_manager.get_eartag_model()
                                if eartag_m is not None:
                                    tag_conf = getattr(config, "eartag_conf", 0.28)
                                    tag_imgsz = min(896, config.imgsz)
                                    tag_res = eartag_m.predict(frame, imgsz=tag_imgsz, conf=tag_conf, device=config.device, verbose=False)[0]
                                    if tag_res.boxes is not None and len(tag_res.boxes) > 0:
                                        t_boxes = tag_res.boxes.xyxy.cpu().numpy()
                                        t_confs = tag_res.boxes.conf.cpu().numpy()
                                        ocr_eng = self.model_manager.get_ocr_engine()
                                        fh, fw = frame.shape[:2]

                                        for tb, tc in zip(t_boxes, t_confs):
                                            matched_tid = None
                                            tx_c = (tb[0] + tb[2]) / 2.0
                                            ty_c = (tb[1] + tb[3]) / 2.0
                                            for b_idx, cb in enumerate(boxes):
                                                if cb[0] <= tx_c <= cb[2] and cb[1] <= ty_c <= cb[3]:
                                                    matched_tid = int(track_ids[b_idx]) if track_ids is not None and b_idx < len(track_ids) else (b_idx + 1)
                                                    break

                                            tag_text = ""
                                            ocr_conf = 0.0
                                            bx1 = max(0, min(fw - 1, int(tb[0])))
                                            by1 = max(0, min(fh - 1, int(tb[1])))
                                            bx2 = max(0, min(fw - 1, int(tb[2])))
                                            by2 = max(0, min(fh - 1, int(tb[3])))

                                            if ocr_eng is not None and (bx2 - bx1) >= 8 and (by2 - by1) >= 8:
                                                tag_crop = frame[by1:by2, bx1:bx2]
                                                tag_text, ocr_conf = ocr_eng.read_tag(tag_crop)

                                            eartags_list.append({
                                                "box": tb,
                                                "conf": float(tc),
                                                "cow_id": matched_tid,
                                                "tag_text": tag_text,
                                                "ocr_conf": float(ocr_conf),
                                            })
                            except Exception as e:
                                pass

                        return self.visualizer.render(
                            frame, config, boxes, confs, clses, track_ids, kpts, masks,
                            health_summaries=health_summaries,
                            eartags=eartags_list
                        )

                    except Exception as e:
                        err_frame = frame.copy()
                        cv2.putText(err_frame, f"Inference Error: {e}", (20, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                        return err_frame

                return frame
