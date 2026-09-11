"""Tracker: Box Smoothing, Smart Herd Anti-Duplicate Suppression, and Keypoint Boundary Constraints."""

from __future__ import annotations

import time
import numpy as np
import cv2

from src.health.heat_stress import calculate_thi, classify_thi

class TrackSmoother:
    """High-Speed Responsive EMA smoother for bounding box stabilization without trailing drag."""

    def __init__(self, alpha: float = 0.85):
        self.alpha = alpha
        self.history: dict[int, list[float]] = {}

    def update(self, track_id: int, box: list[float] | np.ndarray) -> list[float]:
        box_f = [float(np.nan_to_num(x, nan=0.0)) for x in box]
        if track_id not in self.history:
            self.history[track_id] = box_f
            return box_f
        prev = self.history[track_id]
        smoothed = [self.alpha * curr + (1.0 - self.alpha) * p for curr, p in zip(box_f, prev)]
        self.history[track_id] = smoothed
        return smoothed

    def reset(self) -> None:
        self.history.clear()


class KeypointSmoother:
    """Adaptive Dual-Band Keypoint Filter: Eliminates micro-vibrations when stationary while maintaining zero lag during walking strides."""

    def __init__(self, alpha: float = 0.60, max_jump_px: float = 90.0):
        self.alpha_default = alpha
        self.max_jump_px = max_jump_px
        self.history: dict[int, np.ndarray] = {}

    def update(self, track_id: int, kpts: np.ndarray) -> np.ndarray:
        if kpts is None or len(kpts) == 0:
            return kpts
        if track_id not in self.history:
            self.history[track_id] = kpts.copy()
            return kpts

        prev = self.history[track_id]
        smoothed = kpts.copy()
        for i in range(len(kpts)):
            c_curr = float(kpts[i, 2])
            c_prev = float(prev[i, 2])

            if c_curr >= 0.15:
                dist = float(np.hypot(kpts[i, 0] - prev[i, 0], kpts[i, 1] - prev[i, 1]))
                if dist > self.max_jump_px and c_prev >= 0.40:
                    # Extreme glitch clamp
                    smoothed[i, 0] = 0.40 * kpts[i, 0] + 0.60 * prev[i, 0]
                    smoothed[i, 1] = 0.40 * kpts[i, 1] + 0.60 * prev[i, 1]
                else:
                    # Adaptive speed-dependent smoothing:
                    # Stationary (< 6px): heavy alpha 0.25 (rock-solid, 0 jitter)
                    # Walking stride (> 20px): agile alpha 0.75 (0 lag)
                    if dist < 6.0:
                        a = 0.25
                    elif dist < 20.0:
                        a = 0.50
                    else:
                        a = 0.78

                    smoothed[i, 0] = a * kpts[i, 0] + (1.0 - a) * prev[i, 0]
                    smoothed[i, 1] = a * kpts[i, 1] + (1.0 - a) * prev[i, 1]
                smoothed[i, 2] = c_curr
            elif c_prev >= 0.35:
                # Occlusion hold with slow spatial decay
                smoothed[i, 0] = prev[i, 0]
                smoothed[i, 1] = prev[i, 1]
                smoothed[i, 2] = c_prev * 0.85
            else:
                smoothed[i, 2] = c_curr

        self.history[track_id] = smoothed
        return smoothed

    def reset(self) -> None:
        self.history.clear()



def letterbox_crop(img: np.ndarray, box: np.ndarray, target_size: int = 640, pad_ratio: float = 0.18) -> tuple[np.ndarray, tuple[int, int, float, int, int]]:
    """Crops target cow with aspect-ratio preservation and high-resolution letterbox padding."""
    h, w = img.shape[:2]
    x1, y1, x2, y2 = map(int, box)
    bw, bh = max(10, x2 - x1), max(10, y2 - y1)
    
    pad_w, pad_h = int(bw * pad_ratio), int(bh * pad_ratio)
    cx1, cy1 = max(0, x1 - pad_w), max(0, y1 - pad_h)
    cx2, cy2 = min(w, x2 + pad_w), min(h, y2 + pad_h)
    
    crop = img[cy1:cy2, cx1:cx2]
    if crop.size == 0:
        return np.zeros((target_size, target_size, 3), dtype=np.uint8), (0, 0, 1.0, 0, 0)
        
    ch, cw = crop.shape[:2]
    scale = target_size / max(ch, cw)
    nw, nh = int(cw * scale), int(ch * scale)
    
    resized = cv2.resize(crop, (nw, nh), interpolation=cv2.INTER_LINEAR)
    canvas = np.full((target_size, target_size, 3), 114, dtype=np.uint8)
    
    dw = (target_size - nw) // 2
    dh = (target_size - nh) // 2
    canvas[dh:dh+nh, dw:dw+nw] = resized
    
    return canvas, (cx1, cy1, scale, dw, dh)


def unproject_keypoints(kpts_crop: np.ndarray, meta: tuple[int, int, float, int, int]) -> np.ndarray:
    """Accurately transforms normalized/cropped keypoint coordinates back to original video frame coordinates."""
    cx1, cy1, scale, dw, dh = meta
    real_kpts = np.zeros_like(kpts_crop)
    for i in range(len(kpts_crop)):
        kx, ky, kc = kpts_crop[i]
        real_x = cx1 + (kx - dw) / scale
        real_y = cy1 + (ky - dh) / scale
        real_kpts[i] = [real_x, real_y, kc]
    return real_kpts


def compute_box_metrics(box1: np.ndarray, box2: np.ndarray) -> tuple[float, float, float]:
    """Computes IoU (Intersection over Union), IoS (Intersection over Smaller), and Normalized Center Distance."""
    x1 = max(box1[0], box2[0])
    y1 = max(box1[1], box2[1])
    x2 = min(box1[2], box2[2])
    y2 = min(box1[3], box2[3])

    inter = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    if inter <= 0.0:
        return 0.0, 0.0, 1.0

    w1, h1 = max(0.0, box1[2] - box1[0]), max(0.0, box1[3] - box1[1])
    w2, h2 = max(0.0, box2[2] - box2[0]), max(0.0, box2[3] - box2[1])
    area1 = w1 * h1
    area2 = w2 * h2
    union = area1 + area2 - inter

    iou = float(inter / union) if union > 0 else 0.0
    min_area = min(area1, area2)
    ios = float(inter / min_area) if min_area > 0 else 0.0

    c1_x, c1_y = box1[0] + w1 * 0.5, box1[1] + h1 * 0.5
    c2_x, c2_y = box2[0] + w2 * 0.5, box2[1] + h2 * 0.5
    c_dist = float(np.sqrt((c1_x - c2_x) ** 2 + (c1_y - c2_y) ** 2))
    min_diag = float(np.sqrt(w1 ** 2 + h1 ** 2))
    center_ratio = c_dist / max(1.0, min_diag)

    return iou, ios, center_ratio


def filter_duplicate_detections(
    boxes: np.ndarray,
    confs: np.ndarray,
    clses: np.ndarray | None = None,
    keypoints: np.ndarray | None = None,
    track_ids: np.ndarray | None = None,
    masks: list | None = None,
    iou_thresh: float = 0.70,
    ios_thresh: float = 0.85,
    center_thresh: float = 0.20,
) -> tuple[np.ndarray, np.ndarray, np.ndarray | None, np.ndarray | None, np.ndarray | None, list | None]:
    """Smart Herd Anti-Duplicate Suppression:
    Only eliminates true ghost/duplicate boxes on the exact same cow without merging adjacent distinct cows.
    """
    if len(boxes) <= 1:
        return boxes, confs, clses, keypoints, track_ids, masks

    order = np.argsort(-confs)
    keep = []

    while len(order) > 0:
        i = order[0]
        keep.append(i)
        if len(order) == 1:
            break

        rest = order[1:]
        remaining = []
        for j in rest:
            iou, ios, center_ratio = compute_box_metrics(boxes[i], boxes[j])
            # Is true duplicate ONLY if:
            # 1. Direct overlap (IoU >= iou_thresh, e.g. 0.50)
            # 2. Heavy containment (IoS >= ios_thresh, e.g. 0.70)
            # 3. Concentric boxes on the same cow (center_ratio < 0.25 and iou >= 0.38)
            is_duplicate = (iou >= iou_thresh) or (ios >= ios_thresh) or (center_ratio < center_thresh and iou >= 0.38)
            if not is_duplicate:
                remaining.append(j)
        order = np.array(remaining, dtype=int)

    keep = np.array(keep, dtype=int)

    filtered_boxes = boxes[keep]
    filtered_confs = confs[keep]
    filtered_clses = clses[keep] if clses is not None else None
    filtered_kpts = keypoints[keep] if keypoints is not None else None
    filtered_track_ids = track_ids[keep] if track_ids is not None else None
    filtered_masks = [masks[idx] for idx in keep] if masks is not None and len(masks) == len(boxes) else None

    return filtered_boxes, filtered_confs, filtered_clses, filtered_kpts, filtered_track_ids, filtered_masks


def compute_cow_obb(
    box: np.ndarray,
    kpts: np.ndarray | None = None,
    mask: np.ndarray | list | None = None,
    frame: np.ndarray | None = None,
    conf_thresh: float = 0.12
) -> tuple[np.ndarray, float, tuple[float, float], tuple[float, float], tuple[float, float] | None]:
    """
    Computes smooth, anatomically-aligned Oriented Bounding Box (OBB) strictly along the cow's spine axis.
    Guarantees stable, clean boxes without chaotic diagonal flips.
    """
    x1, y1, x2, y2 = map(float, box[:4])
    cx, cy = (x1 + x2) * 0.5, (y1 + y2) * 0.5
    bw, bh = max(16.0, x2 - x1), max(16.0, y2 - y1)
    angle = 0.0

    # 1. Primary Method: Anatomical Spine Vector (Tail #9 -> Spine #2 -> Neck #1 -> Head #0)
    if kpts is not None and len(kpts) >= 10:
        try:
            head_valid = len(kpts) > 0 and float(kpts[0][2]) >= conf_thresh
            neck_valid = len(kpts) > 1 and float(kpts[1][2]) >= conf_thresh
            spine_valid = len(kpts) > 2 and float(kpts[2][2]) >= conf_thresh
            tail_valid = len(kpts) > 9 and float(kpts[9][2]) >= conf_thresh

            front_pt = None
            if neck_valid:
                front_pt = kpts[1][:2]
            elif head_valid:
                front_pt = kpts[0][:2]
            elif spine_valid:
                front_pt = kpts[2][:2]

            rear_pt = None
            if tail_valid:
                rear_pt = kpts[9][:2]
            elif spine_valid and front_pt is not None:
                rear_pt = kpts[2][:2]

            if front_pt is not None and rear_pt is not None:
                dx = float(front_pt[0] - rear_pt[0])
                dy = float(front_pt[1] - rear_pt[1])
                dist = np.hypot(dx, dy)
                if dist > 15.0:
                    raw_deg = np.degrees(np.arctan2(dy, dx))
                    # Normalize angle to [-90, 90] for bounding box orientation
                    while raw_deg > 90.0:
                        raw_deg -= 180.0
                    while raw_deg < -90.0:
                        raw_deg += 180.0
                    # Clamp to realistic barn camera perspective [-38, 38] deg
                    angle = float(np.clip(raw_deg, -38.0, 38.0))
        except Exception:
            angle = 0.0

    # 2. Fallback: Stable horizontal rect if angle is nearly zero
    if abs(angle) < 1.5:
        angle = 0.0
        box_pts = np.array([
            [x1, y1],
            [x2, y1],
            [x2, y2],
            [x1, y2]
        ], dtype=np.float32)
        return box_pts, 0.0, (cx, cy), (bw, bh), None

    # Construct clean rotated rectangle centered at cow
    rect = ((cx, cy), (bw * 0.96, bh * 0.96), angle)
    box_pts = cv2.boxPoints(rect)
    return box_pts, angle, (cx, cy), (bw, bh), None


class CowTrack:
    """Represents an active, temporal-aware tracked cow instance with Realtime Health & Disease Diagnostics."""

    def __init__(
        self,
        track_id: int,
        box: np.ndarray | list[float],
        conf: float,
        cls_id: int = 0,
        kpts: np.ndarray | None = None,
        mask: np.ndarray | None = None,
    ):
        self.track_id = int(track_id)
        self.box = np.array(box, dtype=np.float32)
        self.conf = float(conf)
        self.cls_id = int(cls_id)
        self.kpts = kpts.copy() if kpts is not None else None
        self.mask = mask.copy() if mask is not None else None
        self.missed_frames = 0
        self.hits = 1
        self.age = 1

        # Realtime Health & Disease Metrics
        self.center_history: list[tuple[float, float]] = []
        self.velocity: float = 0.0
        self.behavior: str = "Đứng (Standing)"
        self.behavior_code: str = "standing"
        self.back_arch_angle: float = 172.0
        self.arch_height: float = 0.0
        self.step_asymmetry: float = 0.05
        self.head_bob: float = 0.0
        self.health_score: float = 95.0
        self.health_status: str = "HEALTHY"
        self.health_label: str = "🟢 Khỏe mạnh"
        self.health_color: tuple[int, int, int] = (50, 255, 120)  # Green BGR
        self.recommendation: str = "Bình thường"
        self.ambient_temperature_c: float | None = None
        self.ambient_humidity_pct: float | None = None
        self.heat_thi: float | None = None
        self.heat_risk_level: str = "unknown"
        self.heat_risk_label: str = "Chưa có nhiệt độ/độ ẩm"
        self.heat_risk_score: int | None = None
        self.health_conditions: list[str] = []
        self.lying_counter: int = 0
        self.standing_counter: int = 0
        self.walking_counter: int = 0
        self.feeding_counter: int = 0
        self.lameness_alert_counter: int = 0
        self.lameness_warn_counter: int = 0
        self.locomotion_score: int = 1
        self.locomotion_label: str = "Bình thường (Sprecher 1)"
        self.dwell_sec: dict[str, float] = {"standing": 0.0, "lying": 0.0, "walking": 0.0, "feeding": 0.0}
        self.last_update_time: float = time.time()

        cx = float(self.box[0] + self.box[2]) * 0.5
        cy = float(self.box[1] + self.box[3]) * 0.5
        self.center_history.append((cx, cy))

    def update(
        self,
        box: np.ndarray | list[float],
        conf: float,
        cls_id: int = 0,
        alpha_box: float = 0.45,
    ) -> None:
        """Updates track state with fresh detection and EMA box smoothing."""
        b_arr = np.array(box, dtype=np.float32)
        self.box = alpha_box * b_arr + (1.0 - alpha_box) * self.box
        self.conf = 0.70 * float(conf) + 0.30 * self.conf
        self.cls_id = int(cls_id)
        self.missed_frames = 0
        self.hits += 1
        self.age += 1

        cx = float(self.box[0] + self.box[2]) * 0.5
        cy = float(self.box[1] + self.box[3]) * 0.5
        if self.center_history:
            prev_cx, prev_cy = self.center_history[-1]
            inst_v = float(np.hypot(cx - prev_cx, cy - prev_cy))
            self.velocity = 0.30 * inst_v + 0.70 * self.velocity
        self.center_history.append((cx, cy))
        if len(self.center_history) > 30:
            self.center_history.pop(0)

    def update_pose(self, kpts: np.ndarray) -> None:
        """Stores smoothed keypoints and evaluates realtime veterinary diagnostics."""
        self.kpts = kpts.copy()
        self._evaluate_health_diagnostics()

    def set_environment(self, temperature_c: float | None, humidity_pct: float | None) -> None:
        """Attach the latest ambient reading to this cow and refresh THI risk."""
        self.ambient_temperature_c = temperature_c
        self.ambient_humidity_pct = humidity_pct
        if temperature_c is None or humidity_pct is None:
            self.heat_thi = None
            self.heat_risk_level = "unknown"
            self.heat_risk_label = "Chưa có nhiệt độ/độ ẩm"
            self.heat_risk_score = None
            return
        self.heat_thi = round(calculate_thi(temperature_c, humidity_pct), 1)
        self.heat_risk_level, self.heat_risk_label, self.heat_risk_score = classify_thi(self.heat_thi)

    def _evaluate_health_diagnostics(self) -> None:
        """Veterinary biomechanical analysis for Posture, Lameness, and Health Score."""
        if self.kpts is None or len(self.kpts) < 16:
            return

        k = self.kpts
        # 16-keypoints schema:
        # 0: head_top, 1: neck, 2: spine, 3..5: r_front, 6..8: l_front, 9: coccyx, 10..12: r_hind, 13..15: l_hind
        bw = max(10.0, float(self.box[2] - self.box[0]))
        bh = max(10.0, float(self.box[3] - self.box[1]))
        aspect_ratio = bw / bh

        # 1. Biomechanical Posture & Behavior
        # Check if head is lowered towards feeding trough
        head_conf = k[0, 2]
        neck_conf = k[1, 2]
        spine_conf = k[2, 2]
        coccyx_conf = k[9, 2]

        is_head_down = (head_conf >= 0.20 and spine_conf >= 0.20 and (k[0, 1] - k[2, 1]) > bh * 0.25)
        hoof_confs = [k[5, 2], k[8, 2], k[12, 2], k[15, 2]]
        visible_hoofs = [i for i, c in enumerate(hoof_confs) if c >= 0.20]

        # Check for Lying posture (low height, legs tucked close to body hull)
        if aspect_ratio > 1.62 or (aspect_ratio > 1.35 and len(visible_hoofs) >= 2 and all(k[5, 1] < self.box[3] - bh * 0.15 for _ in [1])):
            self.behavior = "Nằm (Lying)"
            self.behavior_code = "lying"
            self.lying_counter += 1
            self.standing_counter = 0
            self.walking_counter = 0
        elif is_head_down and self.velocity < 1.8:
            self.behavior = "Ăn cỏ / Máng (Feeding)"
            self.behavior_code = "feeding"
            self.feeding_counter += 1
            self.lying_counter = 0
        elif self.velocity > 1.4:
            self.behavior = "Đi lại (Walking)"
            self.behavior_code = "walking"
            self.walking_counter += 1
            self.lying_counter = 0
        else:
            self.behavior = "Đứng (Standing)"
            self.behavior_code = "standing"
            self.standing_counter += 1
            self.lying_counter = 0

        # 2. Back Arch Angle (Què / Viêm Móng / Tổn Thương Khớp - Robust Biomechanical Lameness)
        # Perspective & Head-Down Compensation:
        # Living bovine spine is only measurable when cow is in horizontal profile view (+/- 45 deg)
        # and head is NOT lowered to the ground/trough.
        is_grazing_or_eating = is_head_down or (self.behavior_code == "feeding")
        
        if neck_conf >= 0.25 and spine_conf >= 0.25 and coccyx_conf >= 0.25 and not is_grazing_or_eating:
            v_trunk = k[9, :2] - k[1, :2]
            trunk_len = float(np.linalg.norm(v_trunk))
            dx = abs(float(v_trunk[0]))
            dy = abs(float(v_trunk[1]))

            # Require true horizontal side profile (dx >= 0.95 * dy) and sufficient pixel size
            if trunk_len >= 45.0 and dx >= dy * 0.95:
                v1 = k[1, :2] - k[2, :2]
                v2 = k[9, :2] - k[2, :2]
                n1 = float(np.linalg.norm(v1))
                n2 = float(np.linalg.norm(v2))
                if n1 > 15.0 and n2 > 15.0:
                    cos_ang = np.dot(v1, v2) / (n1 * n2)
                    raw_angle = float(np.degrees(np.arccos(np.clip(cos_ang, -1.0, 1.0))))
                    
                    # Living bovine spine can only bend between 140° and 180° in reality
                    if 140.0 <= raw_angle <= 180.0:
                        self.back_arch_angle = 0.12 * raw_angle + 0.88 * self.back_arch_angle
                    else:
                        self.back_arch_angle = 0.08 * 175.0 + 0.92 * self.back_arch_angle

                # Arch Height relative to straight neck-coccyx baseline (normalized by trunk length)
                mid_y = (k[1, 1] + k[9, 1]) * 0.5
                self.arch_height = float((mid_y - k[2, 1]) / max(1.0, trunk_len) * 100.0)
            else:
                # Top-down / diagonal foreshortening: smoothly maintain healthy baseline
                self.back_arch_angle = 0.08 * 176.0 + 0.92 * self.back_arch_angle
                self.arch_height = 0.0
        else:
            # Eating / Grazing / Occluded spine: lock to healthy 176°
            self.back_arch_angle = 0.08 * 176.0 + 0.92 * self.back_arch_angle
            self.arch_height = 0.0

        # 3. Step Symmetry from hooves (Stride asymmetry)
        if k[5, 2] >= 0.28 and k[8, 2] >= 0.28 and k[12, 2] >= 0.28 and k[15, 2] >= 0.28 and self.velocity > 1.2:
            front_span = float(np.linalg.norm(k[5, :2] - k[8, :2]))
            hind_span = float(np.linalg.norm(k[12, :2] - k[15, :2]))
            asym = abs(front_span - hind_span) / max(15.0, front_span + hind_span)
            self.step_asymmetry = 0.12 * asym + 0.88 * self.step_asymmetry
        else:
            self.step_asymmetry = 0.94 * self.step_asymmetry + 0.06 * 0.05

        # 4. Clinical Diagnostics & Health Score Synthesis
        # Standard Veterinary Gait Scoring (Sprecher): Lameness is confirmed ONLY during continuous walking
        if self.behavior_code == "walking":
            is_limping_severely = (self.step_asymmetry > 0.45 and self.back_arch_angle < 150.0 and self.arch_height > 14.0)
            is_limping_mildly = (self.step_asymmetry > 0.38 or (self.back_arch_angle < 158.0 and self.arch_height > 9.0))

            if is_limping_severely:
                self.lameness_alert_counter = min(60, self.lameness_alert_counter + 2)
            elif is_limping_mildly:
                self.lameness_warn_counter = min(60, self.lameness_warn_counter + 2)
                self.lameness_alert_counter = max(0, self.lameness_alert_counter - 1)
            else:
                self.lameness_alert_counter = max(0, self.lameness_alert_counter - 1)
                self.lameness_warn_counter = max(0, self.lameness_warn_counter - 1)

            # Anti-flicker hysteresis: require >= 30 frames (~1.2s) of continuous abnormal walking strides
            if self.lameness_alert_counter >= 30:
                self.locomotion_score = 5 if self.back_arch_angle < 138.0 else 4
                self.locomotion_label = f"Què nặng (Sprecher {self.locomotion_score})"
                self.health_status = "ALERT_LAMENESS_SEVERE"
                self.health_label = "🔴 Què nặng / Đi cà nhắc rõ rệt"
                self.health_color = (40, 40, 240)  # Red BGR
                self.health_score = max(35.0, min(50.0, 45.0 - (150.0 - self.back_arch_angle) * 1.5))
                self.recommendation = "Cần bác sĩ thú y khám chân & móng ngay!"
            elif self.lameness_warn_counter >= 25:
                self.locomotion_score = 3 if (self.back_arch_angle < 156.0 or self.arch_height > 10.0) else 2
                self.locomotion_label = f"Nghi ngờ què (Sprecher {self.locomotion_score})"
                self.health_status = "WARN_LAMENESS_MILD"
                self.health_label = "🟡 Nghi què nhẹ / Bước chân lệch"
                self.health_color = (0, 215, 255)  # Gold/Yellow BGR
                self.health_score = max(68.0, min(80.0, 78.0 - (162.0 - self.back_arch_angle) * 1.0))
                self.recommendation = "Theo dõi dáng đi & giảm tải chuồng trong 24h"
            else:
                self.locomotion_score = 1
                self.locomotion_label = "Bình thường (Sprecher 1)"
                self.health_status = "HEALTHY"
                self.health_label = "🟢 Khỏe mạnh (Đi lại tốt)"
                self.health_color = (50, 255, 120)  # Green BGR
                self.health_score = 96.0
                self.recommendation = "Bình thường - Vận động tốt"

        elif self.behavior_code == "standing":
            # Standing still: smoothly decay lameness counters
            self.lameness_alert_counter = max(0, self.lameness_alert_counter - 1)
            self.lameness_warn_counter = max(0, self.lameness_warn_counter - 1)

            if self.back_arch_angle < 142.0 and self.arch_height > 18.0 and not is_grazing_or_eating:
                self.locomotion_score = 3
                self.locomotion_label = "Đứng cong lưng (Sprecher 3)"
                self.health_status = "WARN_LAMENESS_MILD"
                self.health_label = "🟡 Đứng hơi cong lưng (Theo dõi)"
                self.health_color = (0, 215, 255)
                self.health_score = 75.0
                self.recommendation = "Quan sát thêm khi bò bắt đầu bước đi"
            else:
                self.locomotion_score = 1
                self.locomotion_label = "Bình thường (Sprecher 1)"
                self.health_status = "HEALTHY"
                self.health_label = "🟢 Khỏe mạnh (Đứng bình thường)"
                self.health_color = (50, 255, 120)  # Green BGR
                self.health_score = 95.0
                self.recommendation = "Đứng bình thường"

        elif self.behavior_code == "lying":
            self.lameness_alert_counter = 0
            self.lameness_warn_counter = 0
            if self.lying_counter > 300:
                self.health_status = "ALERT_LETHARGY_LYING"
                self.health_label = "🔴 Bất thường: nằm lâu"
                self.health_color = (0, 120, 255)  # Amber-Orange BGR
                self.health_score = 42.0
                self.recommendation = "Đo thân nhiệt và kiểm tra trực tiếp; gọi thú y nếu có dấu hiệu khác"
            else:
                self.health_status = "HEALTHY"
                self.health_label = "🟢 Đang nghỉ ngơi"
                self.health_color = (50, 255, 120)
                self.health_score = 92.0
                self.recommendation = "Nghỉ ngơi bình thường"

        elif self.behavior_code == "feeding":
            self.lameness_alert_counter = 0
            self.lameness_warn_counter = 0
            self.health_status = "HEALTHY"
            self.health_label = "🟢 Đang ăn tốt"
            self.health_color = (50, 255, 120)
            self.health_score = 98.0
            self.recommendation = "Khẩu phần ăn tốt"

        self._apply_heat_stress_risk()

        now = time.time()
        dt = min(1.0, max(0.01, now - self.last_update_time))
        self.last_update_time = now
        self.dwell_sec[self.behavior_code] = self.dwell_sec.get(self.behavior_code, 0.0) + dt

    def _apply_heat_stress_risk(self) -> None:
        """Add heat risk without pretending that it is a confirmed disease."""
        self.health_conditions = []
        if self.health_status.startswith("ALERT_LAMENESS"):
            self.health_conditions.append("lameness")
        elif self.health_status.startswith("WARN_LAMENESS"):
            self.health_conditions.append("lameness_risk")
        elif self.health_status == "ALERT_LETHARGY_LYING":
            self.health_conditions.append("prolonged_lying")

        if self.heat_risk_level == "unknown":
            if self.health_status == "ALERT_LETHARGY_LYING":
                self.health_label = "🔴 Bất thường: nằm lâu"
                self.recommendation = "Kiểm tra trực tiếp; đo thân nhiệt và gọi thú y nếu có dấu hiệu khác"
            return

        if self.heat_risk_level in {"mild", "moderate", "severe", "emergency"}:
            self.health_conditions.append("heat_stress_risk")

        # The environment is not enough to diagnose an individual cow.  Require
        # a visible behavior signal before displaying an individual heat alert.
        behavior_support = self.behavior_code in {"standing", "feeding"}
        if self.heat_risk_level in {"severe", "emergency"} or (
            self.heat_risk_level == "moderate" and behavior_support
        ):
            self.health_status = "ALERT_HEAT_STRESS" if self.heat_risk_level in {"severe", "emergency"} else "WARN_HEAT_STRESS"
            self.health_label = f"{'🔴' if self.heat_risk_level in {'severe', 'emergency'} else '🟠'} {self.heat_risk_label} (THI {self.heat_thi:.1f})"
            self.health_color = (40, 40, 240) if self.heat_risk_level in {"severe", "emergency"} else (0, 165, 255)
            base_score = self.heat_risk_score or 0
            self.health_score = min(self.health_score, max(25.0, 100.0 - base_score))
            self.recommendation = "Bổ sung nước, làm mát và kiểm tra từng con; cần thú y nếu thở gấp/lừ đừ"
        elif self.heat_risk_level == "mild":
            self.health_conditions.append("heat_stress_watch")

        # Preserve the lameness flag when heat risk is shown as primary.
        if self.health_status.startswith("ALERT_HEAT") and "lameness" in self.health_conditions:
            self.recommendation += " Cũng cần xác minh dấu hiệu què chân."

    def get_health_summary(self) -> dict:
        """Returns structured health report dictionary for UI & APIs."""
        return {
            "track_id": self.track_id,
            "behavior": self.behavior,
            "behavior_code": self.behavior_code,
            "locomotion_score": self.locomotion_score,
            "locomotion_label": self.locomotion_label,
            "health_score": round(self.health_score, 1),
            "health_status": self.health_status,
            "health_label": self.health_label,
            "back_arch_angle": round(self.back_arch_angle, 1),
            "step_asymmetry": round(self.step_asymmetry, 2),
            "recommendation": self.recommendation,
            "conditions": list(self.health_conditions),
            "heat_thi": self.heat_thi,
            "heat_risk_level": self.heat_risk_level,
            "heat_risk_label": self.heat_risk_label,
            "ambient_temperature_c": self.ambient_temperature_c,
            "ambient_humidity_pct": self.ambient_humidity_pct,
            "dwell_sec": {k: round(v, 1) for k, v in self.dwell_sec.items()},
        }

    def update_mask(self, mask: np.ndarray | None) -> None:
        """Stores segmentation mask/polygon."""
        self.mask = mask.copy() if mask is not None else None

    def coast(self) -> None:
        """Coasting during temporary detection loss (maintains box & skeleton smoothly)."""
        self.missed_frames += 1
        self.age += 1
        self.conf *= 0.94
        if self.kpts is not None:
            self.kpts[:, 2] *= 0.94


class PersistentCowTracker:
    """High-reliability multi-frame tracker that eliminates flickering by holding and coasting detected cows."""

    def __init__(
        self,
        max_missed_frames: int = 8,
        iou_match_thresh: float = 0.28,
        center_dist_thresh: float = 0.42,
        alpha_box: float = 0.85,
        alpha_kpt: float = 0.88,
    ):
        self.max_missed_frames = max_missed_frames
        self.iou_match_thresh = iou_match_thresh
        self.center_dist_thresh = center_dist_thresh
        self.alpha_box = alpha_box
        self.tracks: dict[int, CowTrack] = {}
        self.next_id = 1
        self.kpt_smoother = KeypointSmoother(alpha=alpha_kpt, max_jump_px=120.0)
        self.ambient_temperature_c: float | None = None
        self.ambient_humidity_pct: float | None = None

    def set_environment(self, temperature_c: float | None, humidity_pct: float | None) -> None:
        self.ambient_temperature_c = temperature_c
        self.ambient_humidity_pct = humidity_pct
        for track in self.tracks.values():
            track.set_environment(temperature_c, humidity_pct)

    def reset(self) -> None:
        """Clears all active tracks and reset ID counter."""
        self.tracks.clear()
        self.next_id = 1
        self.kpt_smoother.reset()

    def step(
        self,
        raw_boxes: np.ndarray,
        raw_confs: np.ndarray,
        raw_clses: np.ndarray | None = None,
        raw_track_ids: np.ndarray | None = None,
    ) -> list[CowTrack]:
        """Matches current detections to existing tracks, coasts missed tracks, and returns active continuous tracks."""
        num_dets = len(raw_boxes) if raw_boxes is not None else 0
        clses = raw_clses if raw_clses is not None and len(raw_clses) == num_dets else np.zeros(num_dets)
        t_ids = raw_track_ids if raw_track_ids is not None and len(raw_track_ids) == num_dets else [None] * num_dets

        matched_track_ids = set()
        matched_det_indices = set()

        # Step 1: Match by ByteTrack/YOLO explicit track IDs if available
        for d_idx in range(num_dets):
            assigned_id = t_ids[d_idx]
            if assigned_id is not None and int(assigned_id) in self.tracks:
                tid = int(assigned_id)
                self.tracks[tid].update(raw_boxes[d_idx], raw_confs[d_idx], clses[d_idx], alpha_box=self.alpha_box)
                matched_track_ids.add(tid)
                matched_det_indices.add(d_idx)

        # Step 2: Match remaining detections to unmatched existing tracks via IoU & Center distance
        unmatched_dets = [d for d in range(num_dets) if d not in matched_det_indices]
        unmatched_tracks = [tid for tid in self.tracks if tid not in matched_track_ids]

        if unmatched_dets and unmatched_tracks:
            # Build cost matrix
            matches = []
            for d_idx in unmatched_dets:
                d_box = raw_boxes[d_idx]
                best_tid = None
                best_score = -1.0
                for tid in unmatched_tracks:
                    if tid in matched_track_ids:
                        continue
                    t_box = self.tracks[tid].box
                    iou, ios, center_ratio = compute_box_metrics(d_box, t_box)
                    # Score combines IoU and center proximity
                    if iou >= self.iou_match_thresh or (ios >= 0.50 and center_ratio <= self.center_dist_thresh):
                        score = iou * 1.5 + (1.0 - center_ratio)
                        if score > best_score:
                            best_score = score
                            best_tid = tid

                if best_tid is not None:
                    matches.append((d_idx, best_tid))
                    matched_track_ids.add(best_tid)
                    matched_det_indices.add(d_idx)

            for d_idx, tid in matches:
                self.tracks[tid].update(raw_boxes[d_idx], raw_confs[d_idx], clses[d_idx], alpha_box=self.alpha_box)

        # Step 3: Register newly spawned detections as fresh tracks
        for d_idx in range(num_dets):
            if d_idx not in matched_det_indices:
                raw_id = t_ids[d_idx]
                if raw_id is not None and int(raw_id) > 0 and int(raw_id) not in self.tracks:
                    new_id = int(raw_id)
                else:
                    new_id = self.next_id
                    while new_id in self.tracks:
                        new_id += 1
                    self.next_id = new_id + 1

                new_track = CowTrack(new_id, raw_boxes[d_idx], raw_confs[d_idx], clses[d_idx])
                new_track.set_environment(self.ambient_temperature_c, self.ambient_humidity_pct)
                self.tracks[new_id] = new_track
                matched_track_ids.add(new_id)

        # Step 4: Coast unmatched existing tracks and prune dead ones
        dead_ids = []
        for tid, track in self.tracks.items():
            if tid not in matched_track_ids:
                track.coast()
                if track.missed_frames > self.max_missed_frames:
                    dead_ids.append(tid)

        for tid in dead_ids:
            del self.tracks[tid]

        # Return only currently active detected tracks to eliminate duplicate ghost skeletons
        active_list = [t for t in self.tracks.values() if t.missed_frames == 0]
        return sorted(active_list, key=lambda t: t.track_id)


def constrain_keypoints_to_body(kpts: np.ndarray, box: np.ndarray, margin_ratio: float = 0.08) -> np.ndarray:
    """Strict Body Boundary Constraint:
    Clamps keypoints strictly within target cow bounding box + margin to prevent cross-cow limb jumping.
    """
    if kpts is None or len(kpts) == 0:
        return kpts

    x1, y1, x2, y2 = box
    bw = max(10.0, float(x2 - x1))
    bh = max(10.0, float(y2 - y1))
    mx = bw * margin_ratio
    my = bh * margin_ratio

    clamped = kpts.copy()
    for i in range(len(clamped)):
        kx, ky, kc = clamped[i]
        if kc > 0.05:
            if kx < x1 - mx or kx > x2 + mx or ky < y1 - my or ky > y2 + my:
                clamped[i, 0] = np.clip(kx, x1, x2)
                clamped[i, 1] = np.clip(ky, y1, y2)
                clamped[i, 2] = max(0.0, kc * 0.5)
            else:
                clamped[i, 0] = np.clip(kx, x1 - mx, x2 + mx)
                clamped[i, 1] = np.clip(ky, y1 - my, y2 + my)

    return clamped


def generate_cow_body_hull(box: np.ndarray, kpts: np.ndarray | None = None, conf_kpt: float = 0.15) -> np.ndarray:
    """Generates an organic whole-cow body hull wrapping 100% of the anatomical body."""
    x1, y1, x2, y2 = box
    bw = max(10.0, float(x2 - x1))
    bh = max(10.0, float(y2 - y1))

    if kpts is not None and len(kpts) >= 16:
        valid_pts = [kpts[idx][:2] for idx in range(16) if kpts[idx][2] >= conf_kpt]
        if len(valid_pts) >= 4:
            pts_arr = np.array(valid_pts, dtype=np.float32)
            hull = cv2.convexHull(pts_arr)
            cx, cy = np.mean(hull, axis=0)[0]
            expanded = []
            for pt in hull[:, 0, :]:
                vx, vy = pt[0] - cx, pt[1] - cy
                expanded.append([int(cx + vx * 1.18), int(cy + vy * 1.18)])
            if len(expanded) >= 3:
                return np.array(expanded, dtype=np.int32)

    cx = (x1 + x2) * 0.5
    cy = (y1 + y2) * 0.5
    rx = bw * 0.48
    ry = bh * 0.48

    pts = []
    num_pts = 16
    for i in range(num_pts):
        angle = 2.0 * np.pi * i / num_pts
        px = int(np.clip(cx + rx * np.cos(angle), x1, x2))
        py = int(np.clip(cy + ry * np.sin(angle), y1, y2))
        pts.append([px, py])

    return np.array(pts, dtype=np.int32)
