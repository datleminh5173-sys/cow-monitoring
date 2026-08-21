"""Pipeline: Top-Down 3-in-1 AI Inference Engine (Detection + True Polygon Segment + Batch Crop Pose)."""

from __future__ import annotations

import cv2
import numpy as np
import torch
from ultralytics import YOLO

from src.live_stream.config import LiveConfig
from src.live_stream.model_manager import ModelManager
from src.live_stream.tracker import (
    filter_duplicate_detections,
    letterbox_crop,
    unproject_keypoints,
    KeypointSmoother,
    PersistentCowTracker,
    CowTrack,
)
from src.live_stream.visualizer import Visualizer

def enhance_frame(frame: np.ndarray, filter_mode: str) -> np.ndarray:
    """Applies high-speed real-time image enhancement filters (CLAHE, Sharpen, Night Boost)."""
    if filter_mode == "clahe":
        # CLAHE on L channel of LAB color space
        lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        cl = clahe.apply(l)
        return cv2.cvtColor(cv2.merge((cl, a, b)), cv2.COLOR_LAB2BGR)
    elif filter_mode == "sharpen":
        # High-pass unsharp mask to crisp up blurry edges and fences
        gaussian = cv2.GaussianBlur(frame, (0, 0), 2.0)
        return cv2.addWeighted(frame, 1.5, gaussian, -0.5, 0)
    elif filter_mode == "night":
        # Non-linear gamma boost for dark barn corners
        inv_gamma = 1.0 / 0.65
        table = np.array([((i / 255.0) ** inv_gamma) * 255 for i in range(256)]).astype("uint8")
        return cv2.LUT(frame, table)
    return frame

class InferencePipeline:
    """High-throughput asynchronous AI pipeline orchestrating Detection, Segmentation, and Pose models with zero-flicker persistence."""

    def __init__(self, model_manager: ModelManager, visualizer: Visualizer):
        self.model_manager = model_manager
        self.visualizer = visualizer
        self.persistent_tracker = PersistentCowTracker(
            max_missed_frames=8,
            iou_match_thresh=0.28,
            center_dist_thresh=0.42,
            alpha_box=0.45,
            alpha_kpt=0.60,
        )
        self.kpt_smoother = self.persistent_tracker.kpt_smoother
        self.latest_health_summaries: list[dict] = []

    def reset(self) -> None:
        """Resets tracking history between video loads/seeks."""
        self.persistent_tracker.reset()
        self.latest_health_summaries.clear()

    def process_frame(self, frame: np.ndarray, config: LiveConfig) -> np.ndarray:
        """Runs end-to-end multi-model inference and renders visual layers under torch.inference_mode()."""
        if config.image_filter and config.image_filter != "normal":
            frame = enhance_frame(frame, config.image_filter)

        h_f, w_f = frame.shape[:2]
        is_cuda = str(config.device) != "cpu" and torch.cuda.is_available()

        with torch.inference_mode():
            # =========================================================================
            # 1. 🌟 4-IN-1 HYBRID ENGINE (DETECT + POSE + SEGMENT + DEPTH FUSION)
            # =========================================================================
            if config.mode == "all_in_one":
                try:
                    det_m = self.model_manager.get_detect_model()
                    pose_m = self.model_manager.get_pose_model()
                    seg_m = self.model_manager.get_seg_model()
                    depth_m = self.model_manager.get_depth_model() if (config.layer_depth or getattr(config, "enable_4in1_fusion", True)) else None

                    # --- Branch A: High-Recall Detection (FP16 Accelerated) ---
                    if config.enable_tracking and det_m is not None:
                        det_res = det_m.track(
                            frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                            device=config.device, half=is_cuda, persist=True, tracker="bytetrack.yaml", verbose=False
                        )[0]
                    elif det_m is not None:
                        det_res = det_m.predict(
                            frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                            device=config.device, half=is_cuda, verbose=False
                        )[0]
                    else:
                        det_res = None

                    cand_boxes = []
                    cand_confs = []
                    cand_clses = []
                    cand_tids = []

                    if det_res is not None and det_res.boxes is not None and len(det_res.boxes) > 0:
                        raw_boxes = det_res.boxes.xyxy.cpu().numpy()
                        raw_confs = det_res.boxes.conf.cpu().numpy()
                        raw_clses = det_res.boxes.cls.cpu().numpy() if det_res.boxes.cls is not None else np.zeros(len(raw_boxes))
                        raw_track_ids = det_res.boxes.id.int().cpu().numpy() if hasattr(det_res.boxes, "id") and det_res.boxes.id is not None else np.arange(1, len(raw_boxes) + 1)
                        for b, c, cl, tid in zip(raw_boxes, raw_confs, raw_clses, raw_track_ids):
                            cand_boxes.append(b)
                            cand_confs.append(float(c))
                            cand_clses.append(float(cl))
                            cand_tids.append(int(tid))

                    # --- Branch B: Instance Segmentation (Cadence & FP16 Accelerated) ---
                    seg_polys_dict = {}
                    if seg_m is not None and (config.layer_mask or getattr(config, "enable_4in1_fusion", True)):
                        try:
                            seg_conf = max(0.18, config.conf - 0.04)
                            seg_res = seg_m(frame, imgsz=config.imgsz, conf=seg_conf, classes=[19], device=config.device, half=is_cuda, verbose=False)[0]
                            if seg_res.masks is not None and len(seg_res.masks) > 0:
                                s_boxes = seg_res.boxes.xyxy.cpu().numpy()
                                s_confs = seg_res.boxes.conf.cpu().numpy()
                                s_polys = seg_res.masks.xy

                                for s_i, s_box in enumerate(s_boxes):
                                    s_conf = float(s_confs[s_i])
                                    s_poly = s_polys[s_i]

                                    # Check overlap with existing detector candidates
                                    max_iou = 0.0
                                    best_cand_idx = -1
                                    for c_i, c_box in enumerate(cand_boxes):
                                        x1 = max(c_box[0], s_box[0]); y1 = max(c_box[1], s_box[1])
                                        x2 = min(c_box[2], s_box[2]); y2 = min(c_box[3], s_box[3])
                                        inter = max(0.0, x2 - x1) * max(0.0, y2 - y1)
                                        u = (c_box[2]-c_box[0])*(c_box[3]-c_box[1]) + (s_box[2]-s_box[0])*(s_box[3]-s_box[1]) - inter
                                        iou_val = inter / u if u > 0 else 0
                                        if iou_val > max_iou:
                                            max_iou = iou_val
                                            best_cand_idx = c_i

                                    if max_iou >= 0.25 and best_cand_idx >= 0:
                                        seg_polys_dict[best_cand_idx] = s_poly
                                    elif max_iou < 0.20 and s_conf >= 0.22:
                                        # 🚀 RESCUE: Segmentation found a cow that Detector missed!
                                        new_idx = len(cand_boxes)
                                        cand_boxes.append(s_box)
                                        cand_confs.append(s_conf)
                                        cand_clses.append(0.0)
                                        cand_tids.append(None)
                                        seg_polys_dict[new_idx] = s_poly
                        except Exception as e:
                            print(f"⚠️ [4-in-1] Seg rescue notice: {e}")

                    # --- Branch C: Convert to numpy arrays for Smart Duplicate Suppression ---
                    if cand_boxes:
                        all_b = np.array(cand_boxes, dtype=np.float32)
                        all_c = np.array(cand_confs, dtype=np.float32)
                        all_cl = np.array(cand_clses, dtype=np.float32)
                        all_tid = np.array([t if t is not None else 0 for t in cand_tids], dtype=int)

                        if config.enable_anti_duplicate:
                            f_boxes, f_confs, f_clses, _, f_track_ids, _ = filter_duplicate_detections(
                                all_b, all_c, all_cl, None, all_tid, None,
                                iou_thresh=config.iou_filter_thresh,
                                ios_thresh=config.ios_filter_thresh,
                                center_thresh=config.center_ratio_thresh
                            )
                        else:
                            f_boxes, f_confs, f_clses, f_track_ids = all_b, all_c, all_cl, all_tid
                    else:
                        f_boxes = np.empty((0, 4))
                        f_confs = np.empty((0,))
                        f_clses = np.empty((0,))
                        f_track_ids = np.empty((0,))

                    # --- Step 3: Multi-Frame Persistent Tracker Step ---
                    if config.enable_tracking:
                        active_tracks = self.persistent_tracker.step(f_boxes, f_confs, f_clses, f_track_ids)
                    else:
                        active_tracks = [CowTrack(i + 1, b, c, int(cl)) for i, (b, c, cl) in enumerate(zip(f_boxes, f_confs, f_clses))]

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

                    # --- Step 5: High-Speed Batch Letterbox Crop & 16-Keypoint Pose ---
                    kpts_mapped = []
                    if len(active_tracks) > 0 and pose_m is not None and config.layer_skeleton:
                        fresh_indices = [i for i, trk in enumerate(active_tracks) if trk.missed_frames == 0 or trk.kpts is None]

                        crops = []
                        metas = []
                        for idx in fresh_indices:
                            canvas, meta = letterbox_crop(frame, active_tracks[idx].box, target_size=384, pad_ratio=0.18)
                            crops.append(canvas)
                            metas.append(meta)

                        if crops:
                            # Use conf=0.08 for crop pose so every detected cow always gets its 16 anatomical joints
                            pose_res = pose_m(crops, imgsz=384, conf=0.08, device=config.device, half=is_cuda, verbose=False)
                            for c_i, pr in enumerate(pose_res):
                                trk_idx = fresh_indices[c_i]
                                trk = active_tracks[trk_idx]
                                real_kpts = np.zeros((16, 3), dtype=np.float32)
                                if pr.keypoints is not None and len(pr.keypoints) > 0:
                                    best_k_idx = 0
                                    if len(pr.keypoints) > 1:
                                        best_score = -1e9
                                        for k_i in range(len(pr.keypoints)):
                                            k_conf = pr.keypoints.conf.cpu().numpy()[k_i] if pr.keypoints.conf is not None else np.ones(16)
                                            k_xy = pr.keypoints.xy.cpu().numpy()[k_i]
                                            valid_mask = k_conf > 0.08
                                            if np.any(valid_mask):
                                                mean_c = float(np.mean(k_conf[valid_mask]))
                                                k_cx, k_cy = np.mean(k_xy[valid_mask, 0]), np.mean(k_xy[valid_mask, 1])
                                                dist_norm = float(np.hypot(k_cx - 192.0, k_cy - 192.0) / 192.0)
                                                score = mean_c * 2.0 - dist_norm
                                            else:
                                                score = -1.0
                                            if score > best_score:
                                                best_score = score
                                                best_k_idx = k_i

                                    kpts_xy = pr.keypoints.xy.cpu().numpy()[best_k_idx]
                                    kpts_conf = pr.keypoints.conf.cpu().numpy()[best_k_idx] if pr.keypoints.conf is not None else np.ones(16)
                                    combined = np.column_stack([kpts_xy, kpts_conf])
                                    raw_real = unproject_keypoints(combined, metas[c_i])
                                    if config.enable_tracking:
                                        real_kpts = self.kpt_smoother.update(trk.track_id, raw_real)
                                    else:
                                        real_kpts = raw_real
                                elif trk.kpts is not None:
                                    real_kpts = trk.kpts

                                trk.update_pose(real_kpts)

                        for trk in active_tracks:
                            kpts_mapped.append(trk.kpts if trk.kpts is not None else np.zeros((16, 3), dtype=np.float32))

                        health_summaries = [trk.get_health_summary() for trk in active_tracks]
                        self.latest_health_summaries = health_summaries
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
                            print(f"⚠️ [4-in-1] Depth layer notice: {e}")

                    kpts_arr = np.array(kpts_mapped, dtype=np.float32) if (kpts_mapped and len(kpts_mapped) > 0) else None

                    return self.visualizer.render(
                        frame, config, boxes, confs, clses, track_ids, kpts_arr, matched_masks,
                        health_summaries=health_summaries
                    )

                except Exception as e:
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
                active_model = self.model_manager._models.get("active")
                if active_model is None:
                    if config.mode == "pose": active_model = self.model_manager.get_pose_model()
                    elif config.mode == "seg": active_model = self.model_manager.get_seg_model()
                    elif config.mode == "depth": active_model = self.model_manager.get_depth_model()
                    else: active_model = self.model_manager.get_detect_model()

                if active_model is not None:
                    try:
                        if config.enable_tracking:
                            results = active_model.track(
                                frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                                device=config.device, half=is_cuda, persist=True, tracker="bytetrack.yaml", verbose=False
                            )[0]
                        else:
                            results = active_model.predict(
                                frame, imgsz=config.imgsz, conf=config.conf, iou=config.iou,
                                device=config.device, half=is_cuda, verbose=False
                            )[0]

                        raw_boxes = results.boxes.xyxy.cpu().numpy() if results.boxes is not None and len(results.boxes) > 0 else np.empty((0, 4))
                        raw_confs = results.boxes.conf.cpu().numpy() if results.boxes is not None and len(results.boxes) > 0 else np.empty((0,))
                        raw_clses = results.boxes.cls.cpu().numpy() if results.boxes is not None and results.boxes.cls is not None and len(results.boxes) > 0 else np.zeros((len(raw_boxes),))
                        
                        raw_track_ids = None
                        if results.boxes is not None and hasattr(results.boxes, "id") and results.boxes.id is not None:
                            raw_track_ids = results.boxes.id.int().cpu().numpy()
                        elif len(raw_boxes) > 0:
                            raw_track_ids = np.arange(1, len(raw_boxes) + 1)

                        raw_kpts = results.keypoints.data.cpu().numpy() if (config.mode in ["pose", "all_in_one"] and config.layer_skeleton) and results.keypoints is not None and len(results.keypoints) > 0 else None
                        raw_masks = results.masks.xy if (config.mode in ["seg"] and config.layer_mask) and results.masks is not None and len(results.masks) > 0 else None

                        if config.enable_anti_duplicate and len(raw_boxes) > 0:
                            boxes, confs, clses, kpts, track_ids, masks = filter_duplicate_detections(
                                raw_boxes, raw_confs, raw_clses, raw_kpts, raw_track_ids, raw_masks,
                                iou_thresh=config.iou_filter_thresh,
                                ios_thresh=config.ios_filter_thresh,
                                center_thresh=config.center_ratio_thresh
                            )
                        else:
                            boxes, confs, clses, kpts, track_ids, masks = raw_boxes, raw_confs, raw_clses, raw_kpts, raw_track_ids, raw_masks

                        # 🚀 Fast Batch Pose Rescue: Ensure ALL cows get full 16-keypoint skeletons at 20+ FPS!
                        if config.mode == "pose" and config.layer_skeleton and len(boxes) > 0:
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

                            if crops:
                                try:
                                    p_model = self.model_manager.get_pose_model()
                                    if p_model is not None:
                                        c_results = p_model(crops, imgsz=384, conf=0.10, device=config.device, half=is_cuda, verbose=False)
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

                        return self.visualizer.render(
                            frame, config, boxes, confs, clses, track_ids, kpts, masks,
                            health_summaries=health_summaries
                        )

                    except Exception as e:
                        err_frame = frame.copy()
                        cv2.putText(err_frame, f"Inference Error: {e}", (20, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                        return err_frame

                return frame


