"""Tracker: Box Smoothing, Smart Herd Anti-Duplicate Suppression, and Keypoint Boundary Constraints."""

from __future__ import annotations

import time
import numpy as np
import cv2

from src.health.heat_stress import calculate_thi, classify_thi

# Standard 4-Level Bovine Mobility Scoring System (Official AHDB / DairyCo Protocol)
BOVINE_MOBILITY_STANDARDS = {
    0: {
        "score": 0,
        "farm_score": 1,
        "farm_label": "FARM 1: Lành lặn (Sound)",
        "name": "Bình thường (Normal)",
        "color_name": "Màu Xanh",
        "color_bgr": (50, 255, 120),  # Neon Green BGR
        "color_hex": "#10b981",
        "badge_tag": "DIEM 0: BINH THUONG",
        "willingness_to_walk": "Tự do, nhịp nhàng (Moves freely & fluidly)",
        "signs": [
            "Đi đều đặn, nhịp nhàng, theo kịp tốc độ của đàn.",
            "Bước chân sau giẫm đúng/khớp vào vị trí chân trước vừa nhấc lên (tracking up).",
            "Lực tì đều trên cả 4 chân.",
            "Lưng phẳng (thẳng), đầu giữ thăng bằng ổn định."
        ],
        "action": "Không cần can thiệp, theo dõi định kỳ.",
        "cornell_etiologies": [],
        "cornell_treatment": "Duy trì chuồng trại khô ráo, tắm móng định kỳ phòng ngừa.",
        "health_status": "HEALTHY",
    },
    1: {
        "score": 1,
        "farm_score": 1,
        "farm_label": "FARM 1: Lành lặn / Nhẹ (Sound / Stiff)",
        "name": "Khập khiễng nhẹ (Walks unevenly)",
        "color_name": "Màu Vàng",
        "color_bgr": (0, 215, 255),  # Vibrant Gold / Yellow BGR
        "color_hex": "#f59e0b",
        "badge_tag": "DIEM 1: KHAP KHIENG NHE",
        "willingness_to_walk": "Hơi cứng đờ nhưng vẫn tự do (Slightly stiff)",
        "signs": [
            "Bắt đầu có dấu hiệu sớm: bước đi hơi lệch nhịp nhưng vẫn theo kịp đàn.",
            "Bước chân ngắn hơn bình thường, chân sau không giẫm tới vị trí chân trước (Under-tracking).",
            "Lưng hơi cong nhẹ khi di chuyển, đầu hơi cúi nhẹ.",
            "Khó phân biệt chính xác chân nào bị đau nếu không nhìn kỹ."
        ],
        "action": "Ghi lại số tai/số hiệu bò, theo dõi sát và kiểm tra móng sớm.",
        "cornell_etiologies": [
            "Giai đoạn sớm của nứt đường trắng (White Line) hoặc mài mòn móng không đều."
        ],
        "cornell_treatment": "Kiểm tra bàn chân khi vắt sữa, tỉa chỉnh nhẹ bề mặt móng nếu cần.",
        "health_status": "WARN_LAMENESS_MILD",
    },
    2: {
        "score": 2,
        "farm_score": 2,
        "farm_label": "FARM 2: Què vừa (Moderately Lame)",
        "name": "Què rõ rệt (Lame)",
        "color_name": "Màu Cam",
        "color_bgr": (0, 140, 255),  # Orange BGR
        "color_hex": "#f97316",
        "badge_tag": "DIEM 2: QUE RO RET",
        "willingness_to_walk": "Chậm chạp, rụt rè né tì lực (Reluctant, favors limb)",
        "signs": [
            "Đi chậm hơn bình thường, hay dừng lại trên đường đi.",
            "Nhận biết rõ ràng chân nào bị đau: chân đau bước rụt rè, chân lành bước nhanh qua để đỡ lực.",
            "Lưng cong vồng lên (gù lưng) khi đi.",
            "Đầu gật gù/nhấp nhô mạnh theo từng nhịp chân bước (Head bobbing)."
        ],
        "action": "Bắt buộc tách đàn kiểm tra móng và điều trị trong vòng 24 giờ.",
        "cornell_etiologies": [
            "Tổn thương móng: Loét lòng móng (Sole Ulcer), Bệnh đường trắng (White Line Disease), Cấn dập dị vật (Traumatic Sole).",
            "Bệnh truyền nhiễm kẽ móng: Viêm da ngón / Mụn cóc gót chân (Digital Dermatitis / Hairy heel wart)."
        ],
        "cornell_treatment": "Nhấc móng gọt tỉa (hoof trimming), dán guốc đệm nâng chân đau (hoof block), tắm móng dung dịch CuSO4 / Formalin.",
        "health_status": "WARN_LAMENESS_MILD",
    },
    3: {
        "score": 3,
        "farm_score": 3,
        "farm_label": "FARM 3: Què rất nặng (Severely Lame)",
        "name": "Què rất nặng (Very lame)",
        "color_name": "Màu Đỏ",
        "color_bgr": (40, 40, 240),  # Neon Red BGR
        "color_hex": "#ef4444",
        "badge_tag": "DIEM 3: QUE RAT NANG",
        "willingness_to_walk": "Rất miễn cưỡng, cần thúc giục (Drastically diminished / Needs encouragement)",
        "signs": [
            "Đi cực kỳ chậm, thường xuyên dừng lại hoặc nằm bệt xuống, tụt lại phía sau không theo kịp đàn.",
            "Đau dữ dội ở 1 hoặc nhiều chân, gần như không dám tì lực lên chân đau.",
            "Lưng gù cong gập cả khi đứng và đi, đầu cúi gục gập xuống liên tục.",
            "Không thể đi lại bình thường (di chuyển 3 chân hoặc từ chối đứng dậy)."
        ],
        "action": "Can thiệp thú y khẩn cấp ngay lập tức, chuyển sang chuồng đệm rơm mềm gần vắt sữa, tránh đi xa.",
        "cornell_etiologies": [
            "Nhiễm trùng cấp tính: Thối móng hoại tử (Foot Rot - sưng kẽ móng, mùi thối).",
            "Nhiễm trùng sâu: Viêm hoại tử bao gân/khớp ngón (Deep Digital Sepsis - sưng to lan lên cổ chân, khó chữa).",
            "Áp xe móng vỡ mủ hoặc gãy nứt xương/gân bàn chân."
        ],
        "cornell_treatment": "Khám thú y khẩn: tiêm kháng sinh toàn thân (systemic antibiotics) nếu nghi Foot Rot, băng bó chuyên sâu, cách ly nuôi chuồng riêng mềm.",
        "health_status": "ALERT_LAMENESS_SEVERE",
    }
}

class TrackSmoother:
    """High-Speed Responsive EMA smoother for bounding box stabilization without trailing drag."""

    def __init__(self, alpha: float = 0.55):
        self.alpha = alpha
        self.history: dict[int, list[float]] = {}

    def update(self, track_id: int, box: list[float] | np.ndarray) -> list[float]:
        box_f = [float(np.nan_to_num(x, nan=0.0)) for x in box]
        if track_id not in self.history:
            self.history[track_id] = box_f
            return box_f
        prev = self.history[track_id]
        # Anti-jitter: If the box jumped a large distance, snap immediately instead of dragging EMA across the barn
        c_curr_x = (box_f[0] + box_f[2]) * 0.5
        c_curr_y = (box_f[1] + box_f[3]) * 0.5
        c_prev_x = (prev[0] + prev[2]) * 0.5
        c_prev_y = (prev[1] + prev[3]) * 0.5
        if float(np.hypot(c_curr_x - c_prev_x, c_curr_y - c_prev_y)) > 120.0:
            self.history[track_id] = box_f
            return box_f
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
        self.net_velocity: float = 0.0      # Vận tốc tịnh tiến thực tế qua 8 frames (loại bỏ rung lắc hộp tọa độ)
        self.behavior: str = "Đứng (Standing)"
        self.behavior_code: str = "standing"
        self.back_arch_angle: float = 172.0
        self.arch_height: float = 0.0
        self.step_asymmetry: float = 0.05
        self.head_bob: float = 0.0
        self.health_score: float = 96.0
        self.health_status: str = "HEALTHY"
        self.health_label: str = "🟢 Điểm 0: Bình thường (Normal)"
        self.health_color: tuple[int, int, int] = (50, 255, 120)  # Green BGR
        self.recommendation: str = BOVINE_MOBILITY_STANDARDS[0]["action"]
        self.locomotion_score: int = 0
        self.locomotion_label: str = "Điểm 0: Bình thường (Normal)"
        self.locomotion_signs: list[str] = list(BOVINE_MOBILITY_STANDARDS[0]["signs"])
        self.head_angle_012: float = 135.0  # Góc đỉnh cổ 0-1-2 (Bình thường: ~135°, Cong gập: <= 125°)
        self.head_dev_angle: float = 45.0   # Góc lệch gập đầu so với sống lưng (Bình thường: <= 48°, Đau/Cúi/Còng lưng: >= 54°)
        self.head_drop_pct: float = 12.0    # Độ chúc đầu so với vai (% chiều dài thân)
        self.has_walking_history: bool = False  # Đã từng quan sát thấy bò bước đi
        self.last_walking_score: int = 0     # Điểm di chuyển gần nhất khi bò bước đi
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
        self.score1_counter: int = 0
        self.lameness_hold_frames: int = 0
        self.head_bobbing: float = 0.0
        self.head_y_history: list[float] = []
        self.head_dev_history: list[float] = []
        self.head_p2p_pct: float = 0.0      # Dao động đỉnh-đáy của đầu (% chiều dài thân)
        self.head_dev_std: float = 0.0      # Độ lệch chuẩn góc đầu (đi đều <= 4.0°, cúi lên cúi xuống >= 7.5°)
        self.is_lame_head_bob: bool = False # Đầu cúi lên cúi xuống né đau (Head Bobbing antalgic gait)
        self.pelvis_y_history: list[float] = []
        self.stance_asymmetry: float = 0.0  # Tỉ lệ thời gian tì chân bất đối xứng (1 bước nhẹ 2 bước nặng)
        self.cadence_jerk: float = 0.0      # Độ nhấp nhấp / giật cục nhịp đi
        self.spine_history: list[tuple[float, float]] = []
        self.walking_speed_history: list[float] = []
        self.locomotion_jerk: float = 0.0           # Độ giật gia tốc cơ thể (% chiều dài thân - đi cà giật cà giật)
        self.speed_fluctuation_ratio: float = 0.0   # Độ lệch nhịp vận tốc (% - bước nhanh bước chậm)
        self.is_jerky_gait: bool = False            # Dáng đi cà giật / bước nhanh bước chậm do đau chân
        self.limping_leg: str = "none"      # Chân bị cà thọt: Sau Trái, Sau Phải, Trước Trái, Trước Phải
        self.tracking_up: bool = True       # Bước chân sau giẫm đúng/khớp vào vị trí chân trước
        self.tracking_up_status: str = "Khớp bước chân trước (Tracking up)"
        self.tracking_up_ratio: float = 0.0
        self._last_stance_x: dict[str, float | None] = {"rf": None, "lf": None, "rh": None, "lh": None}
        self.limb_x_history: dict[str, list[float]] = {"rf": [], "lf": [], "rh": [], "lh": []}
        self._cur_stance_frames: dict[str, int] = {"rf": 0, "lf": 0, "rh": 0, "lh": 0}
        self._swing_debounce: dict[str, int] = {"rf": 0, "lf": 0, "rh": 0, "lh": 0}
        self._last_stance_durations: dict[str, float] = {"rf": 0.0, "lf": 0.0, "rh": 0.0, "lh": 0.0}
        self._stance_dur_histories: dict[str, list[float]] = {"rf": [], "lf": [], "rh": [], "lh": []}
        self._limp_leg_votes: list[str] = []
        self.is_decisive_walk: bool = False
        self.confirmed_locomotion_score: int = 0  # Điểm què cao nhất đã được xác nhận (chống nhảy điểm chập chờn)
        self.recovery_counter: int = 0            # Số frame đi dứt khoát liên tục cần để xóa điểm què (độ trễ phục hồi)
        self.standing_debounce: int = 0           # Bộ đếm lọc nhiễu chuyển đổi giữa Đi lại và Đứng yên
        self.feeding_debounce: int = 0            # Bộ đếm lọc nhiễu hành vi Ăn cỏ / Gặm cỏ
        self.feeding_hold: int = 0                # Giữ trạng thái ăn khi bò nhai/ngước đầu nhẹ (~0.5s)
        self.prev_kpts: np.ndarray | None = None
        self.dwell_sec: dict[str, float] = {"standing": 0.0, "lying": 0.0, "walking": 0.0, "feeding": 0.0}
        self.last_update_time: float = time.time()

        # Real-time Ear Tag OCR recognition state
        self.eartag: str | None = None
        self.eartag_conf: float = 0.0
        self.eartag_history: list[tuple[str, float]] = []
        self.is_eartag_locked: bool = False
        self.eartag_lock_count: int = 0
        self.display_name: str = f"Cow #{self.track_id}"
        self.willingness_to_walk: str = "Tự do, nhịp nhàng (Moves freely & fluidly)"

        # Real-time Mastitis & Udder Health state
        self.mastitis_status: str = "healthy"  # "healthy", "warning", "mastitis"
        self.mastitis_conf: float = 0.0
        self.est_milk_yield_liters: float = 28.5
        self.mastitis_history: list[tuple[str, float]] = []

        cx = float(self.box[0] + self.box[2]) * 0.5
        cy = float(self.box[1] + self.box[3]) * 0.5
        self.center_history.append((cx, cy))

    def update_eartag(self, text: str, conf: float = 0.0) -> None:
        """
        Stabilizes recognized ear tag text across video frames using confidence-weighted voting.
        Locks the Ear Tag ID permanently to this cow when consistently recognized.
        """
        if not text or len(text.strip()) < 2:
            return
        clean_text = text.strip().upper()
        # Clean stray symbols
        clean_text = clean_text.strip(".-: /#")
        if not any(c.isalnum() for c in clean_text):
            return

        self.eartag_history.append((clean_text, float(conf)))
        if len(self.eartag_history) > 30:
            self.eartag_history.pop(0)

        # Weighted voting over recent history
        scores: dict[str, float] = {}
        for t_str, c_val in self.eartag_history:
            length_bonus = 1.0 + min(0.6, len(t_str) * 0.08)
            # High confidence weight
            weight = (max(0.2, c_val) ** 1.5) * length_bonus
            scores[t_str] = scores.get(t_str, 0.0) + weight

        if scores:
            best_tag = max(scores, key=scores.get)
            best_tag_score = scores[best_tag]
            best_conf = max([c for t, c in self.eartag_history if t == best_tag], default=conf)

            # Check if this tag has enough consecutive/accumulated support to LOCK
            matches_count = sum(1 for t, c in self.eartag_history if t == best_tag and c >= 0.45)

            if not self.is_eartag_locked:
                self.eartag = best_tag
                self.eartag_conf = best_conf
                if matches_count >= 2 or best_tag_score >= 2.5 or best_conf >= 0.85:
                    self.is_eartag_locked = True
                    self.eartag_lock_count = matches_count
                    self.display_name = f"Bò #{self.eartag}"
            else:
                # If already locked, only allow overriding if a new tag has overwhelmingly higher evidence
                if best_tag == self.eartag:
                    self.eartag_conf = max(self.eartag_conf, best_conf)
                    self.eartag_lock_count += 1
                elif matches_count >= 6 and best_tag_score > scores.get(self.eartag, 0.0) * 2.5:
                    self.eartag = best_tag
                    self.eartag_conf = best_conf
                    self.eartag_lock_count = matches_count
                    self.display_name = f"Bò #{self.eartag}"

    def update_mastitis(self, is_mastitis: bool, conf: float = 0.0) -> None:
        """Updates Mastitis infection state and recalculates dynamic Milk Yield estimate."""
        status = "mastitis" if is_mastitis else "healthy"
        self.mastitis_history.append((status, float(conf)))
        if len(self.mastitis_history) > 20:
            self.mastitis_history.pop(0)

        # Weighted voting
        pos_score = sum(c for s, c in self.mastitis_history if s == "mastitis")
        hlth_score = sum(c for s, c in self.mastitis_history if s == "healthy")

        if pos_score > hlth_score * 1.3 and pos_score > 1.2:
            self.mastitis_status = "mastitis"
            self.mastitis_conf = pos_score / (pos_score + hlth_score + 1e-5)
            # Mastitis causes 35-50% milk drop
            base_yield = 28.0 - (self.locomotion_score * 3.5)
            self.est_milk_yield_liters = max(12.0, base_yield * 0.58)
        else:
            self.mastitis_status = "healthy"
            self.mastitis_conf = hlth_score / (pos_score + hlth_score + 1e-5)
            # Healthy milk yield based on locomotion and activity
            base_yield = 32.5 - (self.locomotion_score * 2.8)
            self.est_milk_yield_liters = max(18.0, base_yield)

    def update(
        self,
        box: np.ndarray | list[float],
        conf: float,
        cls_id: int = 0,
        alpha_box: float = 0.35,
    ) -> None:
        """Updates track state with fresh detection and EMA box smoothing."""
        b_arr = np.array(box, dtype=np.float32)
        # Snap directly if large center jump to prevent dragging/flying box across cows
        c_curr_x = (b_arr[0] + b_arr[2]) * 0.5
        c_curr_y = (b_arr[1] + b_arr[3]) * 0.5
        c_prev_x = (self.box[0] + self.box[2]) * 0.5
        c_prev_y = (self.box[1] + self.box[3]) * 0.5
        if float(np.hypot(c_curr_x - c_prev_x, c_curr_y - c_prev_y)) > 120.0 and self.hits > 1:
            self.box = b_arr.copy()
        else:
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

        # Compute net translation over 8 frames (~0.32s) to eliminate high-frequency detector jitter
        if len(self.center_history) >= 8:
            p_cx, p_cy = self.center_history[-8]
            raw_net_v = float(np.hypot(cx - p_cx, cy - p_cy)) / 8.0
            self.net_velocity = 0.25 * raw_net_v + 0.75 * self.net_velocity
        else:
            self.net_velocity = self.velocity * 0.5

    def update_pose(self, kpts: np.ndarray) -> None:
        """Stores smoothed keypoints and evaluates realtime veterinary diagnostics."""
        prev_k = self.prev_kpts
        self.kpts = kpts.copy()
        self._evaluate_health_diagnostics(prev_k)
        self.prev_kpts = kpts.copy()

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

    def _evaluate_health_diagnostics(self, prev_k: np.ndarray | None = None) -> None:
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
        head_conf = k[0, 2]
        neck_conf = k[1, 2]
        spine_conf = k[2, 2]
        coccyx_conf = k[9, 2]

        front_knees = [k[idx, 1] for idx in [4, 7] if k[idx, 2] >= 0.20]
        has_front_knees = len(front_knees) > 0
        min_front_knee_y = min(front_knees) if has_front_knees else (self.box[1] + bh * 0.68)
        head_y = k[0, 1]
        head_y_rel = (head_y - self.box[1]) / max(1.0, bh)
        spine_y = k[2, 1]
        neck_y = k[1, 1]
        neck_y_rel = (neck_y - self.box[1]) / max(1.0, bh)

        # Lọc keypoint dị tật / ngoài khung hình (chống keypoint ảo ngoài bbox)
        head_valid = (head_conf >= 0.20 and 0.0 <= head_y_rel <= 1.25)
        neck_valid = (neck_conf >= 0.25 and 0.0 <= neck_y_rel <= 1.15)

        # Tiêu chuẩn Giải phẫu Động học Thú y cho hành vi Ăn cỏ / Máng (Grazing / Feeding):
        # 1. Mõm/đầu chạm sâu xuống mặt cỏ hoặc chúc vào máng (ngang hoặc thấp hơn đầu gối trước, thấp hơn vai/sống lưng).
        # 2. Nếu đầu bị cỏ/máng che khuất (head_conf thấp), dùng góc cổ chúc xuống đất để nhận diện.
        # 3. Tuyệt đối KHÔNG gán nhầm cho bò đi đứng bình thường trên đường bê tông/đất (đầu luôn cao hơn gối > 20cm)!
        is_head_at_ground = False
        if head_valid and spine_conf >= 0.20:
            if (head_y >= min_front_knee_y - bh * 0.03) and (head_y - spine_y >= bh * 0.15):
                is_head_at_ground = True
            elif head_y_rel >= 0.72 and (head_y - spine_y >= bh * 0.15):
                is_head_at_ground = True

        if not is_head_at_ground and neck_valid and spine_conf >= 0.20:
            if (neck_y >= min_front_knee_y - bh * 0.10) and (neck_y - spine_y >= bh * 0.14):
                is_head_at_ground = True

        is_head_down = is_head_at_ground

        hoof_confs = [k[5, 2], k[8, 2], k[12, 2], k[15, 2]]
        visible_hoofs = [i for i, c in enumerate(hoof_confs) if c >= 0.20]

        # Check active leg swing over limb histories (hooves swinging relative to body)
        has_active_gait = False
        rf_h = self.limb_x_history.get("rf", [])
        lf_h = self.limb_x_history.get("lf", [])
        if len(rf_h) >= 8 and len(lf_h) >= 8:
            max_leg_span = max(
                (max(rf_h) - min(rf_h)),
                (max(lf_h) - min(lf_h)),
            )
            has_active_gait = (max_leg_span >= 16.0)

        # Motion detection with debouncing (tuned for slow-walking lame cows)
        is_moving = (self.net_velocity >= 0.80) or (self.net_velocity >= 0.50 and has_active_gait)
        is_stationary = (self.net_velocity < 0.45 and self.velocity < 1.2)
        # Bò ăn cỏ / ăn máng: Cho phép bước chậm gặm cỏ trên đồng (net_velocity <= 3.2, miễn nhiễm nhiễu giật hộp 1 frame)
        is_grazing_speed = (self.net_velocity <= 3.2)

        # Check boundary truncation (cow partially out of camera frame, handles 720p 1280w and 1080p 1920w)
        is_at_left = (self.box[0] < 35.0 or (k[1, 2] > 0.2 and k[1, 0] < 25.0) or (k[9, 2] > 0.2 and k[9, 0] < 25.0))
        is_at_right = (
            (1240.0 <= self.box[2] <= 1285.0)
            or (1870.0 <= self.box[2] <= 1925.0)
            or (k[1, 2] > 0.2 and (k[1, 0] > 1260.0 or k[1, 0] > 1890.0))
            or (k[9, 2] > 0.2 and (k[9, 0] > 1260.0 or k[9, 0] > 1890.0))
        )
        is_truncated = is_at_left or is_at_right

        # Hoof ground contact & tall stance check:
        max_hoof_y = max([k[5, 1], k[8, 1], k[12, 1], k[15, 1]]) if len(visible_hoofs) > 0 else self.box[3]
        hoofs_reach_ground = (max_hoof_y >= self.box[3] - bh * 0.18)
        is_tall_stance = (spine_conf >= 0.20 and (max_hoof_y - k[2, 1]) >= bh * 0.45)

        # Lying posture MUST be stationary, compressed height, with hooves tucked under (never standing tall with hooves on ground, nor boundary truncated)
        is_lying_posture = (
            is_stationary
            and not is_head_at_ground
            and not is_truncated
            and not (hoofs_reach_ground and is_tall_stance)
            and (aspect_ratio > 2.05 or (aspect_ratio > 1.55 and not hoofs_reach_ground))
        )

        if is_lying_posture:
            self.behavior = "Nằm (Lying)"
            self.behavior_code = "lying"
            self.lying_counter += 1
            self.standing_counter = 0
            self.walking_counter = 0
            self.feeding_counter = 0
            self.standing_debounce = 0
            self.feeding_debounce = 0
            self.feeding_hold = 0
        elif is_head_at_ground and is_grazing_speed:
            # Bò ăn cỏ / ăn máng: Đứng yên ăn tại chỗ hoặc vừa đi bước chậm vừa gặm cỏ
            self.feeding_debounce += 1
            if self.feeding_debounce >= 2 or self.behavior_code == "feeding":
                self.behavior = "Ăn cỏ (Grazing)"
                self.behavior_code = "feeding"
                self.feeding_counter += 1
                self.standing_counter = 0
                self.walking_counter = 0
                self.lying_counter = 0
                self.standing_debounce = 0
                self.feeding_hold = 12  # Duy trì trạng thái ăn khi bò nhai hoặc ngước đầu nhẹ trong ~0.5s
        elif self.feeding_hold > 0 and is_grazing_speed:
            self.feeding_hold -= 1
            self.behavior = "Ăn cỏ (Grazing)"
            self.behavior_code = "feeding"
            self.feeding_counter += 1
            self.standing_counter = 0
            self.walking_counter = 0
            self.lying_counter = 0
            self.standing_debounce = 0
        else:
            self.feeding_debounce = max(0, self.feeding_debounce - 1)
            self.feeding_hold = 0
            if is_moving:
                self.behavior = "Đi lại (Walking)"
                self.behavior_code = "walking"
                self.walking_counter += 1
                self.standing_counter = 0
                self.lying_counter = 0
                self.standing_debounce = 0
            else:
                # Only transition from walking to standing after 5 consecutive stationary frames (prevents double-support stride flip)
                if self.behavior_code == "walking":
                    self.standing_debounce += 1
                    if self.standing_debounce >= 5:
                        self.behavior = "Đứng (Standing)"
                        self.behavior_code = "standing"
                        self.standing_counter += 1
                        self.walking_counter = 0
                        self.lying_counter = 0
                else:
                    self.behavior = "Đứng (Standing)"
                    self.behavior_code = "standing"
                    self.standing_counter += 1
                    self.walking_counter = 0
                    self.lying_counter = 0


        # 2. Back Arch Angle (Biomechanical Spine Curvature & 4-Level Mobility Scoring)
        is_grazing_or_eating = is_head_down or (self.behavior_code == "feeding")
        trunk_len = 50.0

        # Phân loại góc camera (View Orientation):
        # - Góc nhìn ngang/nghiêng thân (Side / Oblique Profile): Trục thân X rõ ràng (dx >= dy * 0.75 và aspect_ratio >= 0.90). Đủ điều kiện đo cong lưng và sải bước.
        # - Góc nhìn trực diện / chổng đít (Front-view / Rear-view): Trục thân bị co ngắn trong 2D (Foreshortening). Tuyệt đối không đo cong lưng 2D để tránh báo què giả!
        is_side_profile = False
        if neck_conf >= 0.20 and coccyx_conf >= 0.20:
            v_trunk = k[9, :2] - k[1, :2]
            trunk_len = max(30.0, float(np.linalg.norm(v_trunk)))
            dx = abs(float(v_trunk[0]))
            dy = abs(float(v_trunk[1]))
            is_side_profile = (dx >= dy * 0.75) and (aspect_ratio >= 0.90) and (trunk_len >= 30.0)

        if is_side_profile and spine_conf >= 0.20 and not is_grazing_or_eating and not is_truncated:
            v1 = k[1, :2] - k[2, :2]
            v2 = k[9, :2] - k[2, :2]
            n1 = float(np.linalg.norm(v1))
            n2 = float(np.linalg.norm(v2))
            if n1 > 10.0 and n2 > 10.0:
                cos_ang = np.dot(v1, v2) / (n1 * n2)
                raw_angle = float(np.degrees(np.arccos(np.clip(cos_ang, -1.0, 1.0))))

                if 105.0 <= raw_angle <= 180.0:
                    if abs(self.back_arch_angle - 176.0) < 1.0:
                        self.back_arch_angle = raw_angle
                    else:
                        self.back_arch_angle = 0.20 * raw_angle + 0.80 * self.back_arch_angle

            # Arch Tilt relative to straight horizontal baseline (% of horizontal span)
            dx_back = abs(float(k[9, 0] - k[2, 0]))
            dy_back = abs(float(k[9, 1] - k[2, 1]))
            raw_back_tilt = (dy_back / max(30.0, dx_back)) * 100.0
            if self.arch_height == 0.0:
                self.arch_height = raw_back_tilt
            else:
                self.arch_height = 0.20 * raw_back_tilt + 0.80 * self.arch_height
        elif not is_side_profile and not is_grazing_or_eating:
            # Góc nhìn trước/sau (chổng đít hoặc đối mặt camera): Tự động duy trì sống lưng thẳng tiêu chuẩn (170°)
            self.back_arch_angle = 0.10 * 172.0 + 0.90 * self.back_arch_angle
            self.arch_height = 0.90 * self.arch_height

        # 2b. Biomechanical Head Carriage (Keypoints 0: head_top, 1: neck, 2: spine)
        # Bò bình thường: đầu vươn cao, thẳng hàng với trục cơ thể (góc lệch nhỏ <= 48°, góc đỉnh cổ >= 132°).
        # Bò đau chân, còng gù lưng: đầu chúc gục xuống đất để giảm tải trọng móng đau (góc lệch lớn >= 54°, góc đỉnh cổ <= 125°).
        if head_conf >= 0.20 and neck_conf >= 0.20 and spine_conf >= 0.20:
            p0 = k[0, :2]
            p1 = k[1, :2]
            p2 = k[2, :2]
            v10 = p0 - p1  # vector cổ -> đầu
            v21 = p1 - p2  # vector vai -> cổ
            v12 = p2 - p1  # vector cổ -> vai
            n10 = float(np.linalg.norm(v10))
            n21 = float(np.linalg.norm(v21))
            if n10 >= 5.0 and n21 >= 5.0:
                # 1. Góc lệch hướng đầu (Head Deviation Angle): giữa hướng vai->cổ và cổ->đầu
                cos_dev = np.dot(v21, v10) / (n21 * n10)
                raw_dev_angle = float(np.degrees(np.arccos(np.clip(cos_dev, -1.0, 1.0))))

                # 2. Góc đỉnh cổ 0-1-2:
                cos_neck = np.dot(v10, v12) / (n10 * n21)
                raw_head_012 = float(np.degrees(np.arccos(np.clip(cos_neck, -1.0, 1.0))))

                # 3. Độ chúc đầu so với vai (% chiều dài thân)
                raw_drop_pct = float((p0[1] - p2[1]) / max(1.0, trunk_len) * 100.0)

                # EMA smoothing
                self.head_dev_angle = 0.20 * raw_dev_angle + 0.80 * self.head_dev_angle
                self.head_angle_012 = 0.20 * raw_head_012 + 0.80 * self.head_angle_012
                self.head_drop_pct = 0.20 * raw_drop_pct + 0.80 * self.head_drop_pct

        # Comprehensive Biomechanical Sound Posture:
        # Lưng phẳng/thả lỏng tự nhiên (back_arch_angle >= 148.0°) và đầu vươn cao bình thường
        is_sound_posture = (
            (self.back_arch_angle >= 148.0 and (self.head_dev_angle <= 55.0 or self.head_angle_012 >= 120.0) and self.arch_height < 7.5)
            or (self.back_arch_angle >= 156.0)
            or (not is_side_profile)
        )

        # 3. True Bilateral Stride Asymmetry (Left vs Right Stride Range)
        # Track relative horizontal position of hooves to spine over 25 frames
        limbs_idx = {"rf": 5, "lf": 8, "rh": 12, "lh": 15}
        knees_idx = {"rf": 4, "lf": 7, "rh": 11, "lh": 14}

        for limb_name, kidx in limbs_idx.items():
            if k[kidx, 2] >= 0.20 and spine_conf >= 0.20:
                self.limb_x_history[limb_name].append(float(k[kidx, 0] - k[2, 0]))
            elif k[knees_idx[limb_name], 2] >= 0.20 and spine_conf >= 0.20:
                # Fallback to knee flexion if hoof is occluded in bedding
                self.limb_x_history[limb_name].append(float(k[knees_idx[limb_name], 0] - k[2, 0]))

            if len(self.limb_x_history[limb_name]) > 25:
                self.limb_x_history[limb_name].pop(0)

        # Compute stride length (peak-to-peak forward reach relative to spine)
        rf_hist = self.limb_x_history["rf"]
        lf_hist = self.limb_x_history["lf"]
        rh_hist = self.limb_x_history["rh"]
        lh_hist = self.limb_x_history["lh"]

        front_stride_asym = 0.0
        rf_span = 0.0
        lf_span = 0.0
        if is_side_profile and len(rf_hist) >= 12 and len(lf_hist) >= 12:
            rf_span = float(np.max(rf_hist) - np.min(rf_hist))
            lf_span = float(np.max(lf_hist) - np.min(lf_hist))
            if rf_span > 10.0 and lf_span > 10.0:
                front_stride_asym = abs(rf_span - lf_span) / max(20.0, rf_span + lf_span)

        hind_stride_asym = 0.0
        rh_span = 0.0
        lh_span = 0.0
        if is_side_profile and len(rh_hist) >= 12 and len(lh_hist) >= 12:
            rh_span = float(np.max(rh_hist) - np.min(rh_hist))
            lh_span = float(np.max(lh_hist) - np.min(lh_hist))
            if rh_span > 10.0 and lh_span > 10.0:
                hind_stride_asym = abs(rh_span - lh_span) / max(20.0, rh_span + lh_span)

        if self.behavior_code == "walking" and is_side_profile and (front_stride_asym > 0.0 or hind_stride_asym > 0.0):
            raw_stride_asym = max(front_stride_asym, hind_stride_asym)
            self.step_asymmetry = 0.15 * raw_stride_asym + 0.85 * self.step_asymmetry
        elif self.behavior_code != "walking":
            self.step_asymmetry = 0.95 * self.step_asymmetry
        elif is_sound_posture:
            self.step_asymmetry = 0.96 * self.step_asymmetry

        # 4. Stance Time Asymmetry & Limping Leg Identification (Thuật toán 1 bước nhẹ 2 bước nặng)
        cand_limp_leg = "none"
        if prev_k is not None and self.behavior_code == "walking" and is_side_profile and self.net_velocity >= 1.0:
            walk_dx = float(k[2, 0] - prev_k[2, 0])
            walk_dir = 1.0 if walk_dx >= 0.0 else -1.0

            for limb_name, kidx in limbs_idx.items():
                if k[kidx, 2] >= 0.20 and prev_k[kidx, 2] >= 0.20:
                    rel_now = float(k[kidx, 0] - k[2, 0])
                    rel_prev = float(prev_k[kidx, 0] - prev_k[2, 0])
                    proj_speed = (rel_now - rel_prev) * walk_dir

                    if proj_speed < 0.20:
                        self._cur_stance_frames[limb_name] += 1
                        self._swing_debounce[limb_name] = 0
                        self._last_stance_x[limb_name] = float(k[kidx, 0])

                        # Real-time Tracking Up evaluation (bước chân sau giẫm đúng/khớp vào vị trí chân trước)
                        if limb_name == "rh" and self._last_stance_x.get("rf") is not None:
                            dx_r = (float(k[kidx, 0]) - self._last_stance_x["rf"]) * walk_dir
                            tu_r = dx_r / max(30.0, trunk_len)
                            self.tracking_up_ratio = 0.20 * tu_r + 0.80 * self.tracking_up_ratio
                        elif limb_name == "lh" and self._last_stance_x.get("lf") is not None:
                            dx_l = (float(k[kidx, 0]) - self._last_stance_x["lf"]) * walk_dir
                            tu_l = dx_l / max(30.0, trunk_len)
                            self.tracking_up_ratio = 0.20 * tu_l + 0.80 * self.tracking_up_ratio
                    else:
                        self._swing_debounce[limb_name] += 1
                        if self._swing_debounce[limb_name] >= 2:
                            if self._cur_stance_frames[limb_name] >= 3:
                                dur = float(self._cur_stance_frames[limb_name])
                                self._stance_dur_histories[limb_name].append(dur)
                                if len(self._stance_dur_histories[limb_name]) > 6:
                                    self._stance_dur_histories[limb_name].pop(0)
                                self._last_stance_durations[limb_name] = float(np.median(self._stance_dur_histories[limb_name]))
                            self._cur_stance_frames[limb_name] = 0

            self.tracking_up = (self.tracking_up_ratio >= -0.25)
            self.tracking_up_status = "Khớp bước chân trước (Tracking up)" if self.tracking_up else "Chân sau không giẫm tới vị trí chân trước (Under-tracking)"

            rf_d = self._last_stance_durations["rf"]
            lf_d = self._last_stance_durations["lf"]
            rh_d = self._last_stance_durations["rh"]
            lh_d = self._last_stance_durations["lh"]

            has_front_data = len(self._stance_dur_histories["rf"]) >= 2 and len(self._stance_dur_histories["lf"]) >= 2
            has_hind_data = len(self._stance_dur_histories["rh"]) >= 2 and len(self._stance_dur_histories["lh"]) >= 2

            front_diff = min(1.0, abs(rf_d - lf_d) / max(6.0, (rf_d + lf_d) * 0.5)) if has_front_data else 0.0
            hind_diff = min(1.0, abs(rh_d - lh_d) / max(6.0, (rh_d + lh_d) * 0.5)) if has_hind_data else 0.0

            if front_diff > 0.0 or hind_diff > 0.0:
                raw_stance_asym = max(front_diff, hind_diff)
                self.stance_asymmetry = 0.15 * raw_stance_asym + 0.85 * self.stance_asymmetry

                # Identify which leg is taking the short/light step (bước nhẹ nhấc sớm)
                if is_sound_posture or not is_side_profile:
                    cand_limp_leg = "none"
                    self.limping_leg = "none"
                    self._limp_leg_votes.clear()
                else:
                    # Chỉ xét chân què khi bò thực sự có biểu hiện né đau (cúi gục đầu hoặc lưng gù rõ rệt < 148°)
                    if (self.head_dev_angle >= 48.0 and self.head_angle_012 < 130.0) or self.back_arch_angle < 148.0:
                        if hind_diff >= 0.22 and hind_diff >= front_diff:
                            cand_limp_leg = "Sau Trái (LH)" if lh_d < rh_d else "Sau Phải (RH)"
                        elif front_diff >= 0.22:
                            cand_limp_leg = "Trước Trái (LF)" if lf_d < rf_d else "Trước Phải (RF)"

                    # Fallback to stride reach truncated leg if stride asymmetry is pronounced
                    if cand_limp_leg == "none" and ((self.head_dev_angle >= 48.0 and self.head_angle_012 < 130.0) or self.back_arch_angle < 148.0):
                        if hind_stride_asym >= 0.22 and hind_stride_asym >= front_stride_asym:
                            cand_limp_leg = "Sau Trái (LH)" if lh_span < rh_span else "Sau Phải (RH)"
                        elif front_stride_asym >= 0.22:
                            cand_limp_leg = "Trước Trái (LF)" if lf_span < rf_span else "Trước Phải (RF)"

            # Temporal Consensus Voting Filter for limping leg (Eliminates alternating leg false alarm)
            if cand_limp_leg != "none":
                self._limp_leg_votes.append(cand_limp_leg)
                if len(self._limp_leg_votes) > 15:
                    self._limp_leg_votes.pop(0)

            if len(self._limp_leg_votes) >= 4 and not is_sound_posture and is_side_profile:
                top_vote = max(set(self._limp_leg_votes), key=self._limp_leg_votes.count)
                if self._limp_leg_votes.count(top_vote) / len(self._limp_leg_votes) >= 0.60:
                    self.limping_leg = top_vote
                else:
                    self.limping_leg = "none"
            else:
                self.limping_leg = "none"
        elif self.behavior_code != "walking":
            self.stance_asymmetry = 0.95 * self.stance_asymmetry
            self.limping_leg = "none"
        elif is_sound_posture:
            self.stance_asymmetry = 0.96 * self.stance_asymmetry

        # 5. Head Bobbing & Cadence Jerk (Phân biệt gật đầu đều tự nhiên vs cúi-hất đầu né đau khi què)
        if head_conf >= 0.20 and spine_conf >= 0.20:
            rel_head_y = float(k[0, 1] - k[2, 1])
            self.head_y_history.append(rel_head_y)
            self.head_dev_history.append(float(self.head_dev_angle))
            if len(self.head_y_history) > 25:
                self.head_y_history.pop(0)
            if len(self.head_dev_history) > 25:
                self.head_dev_history.pop(0)

            if len(self.head_y_history) >= 6 and self.behavior_code == "walking" and is_side_profile and self.net_velocity >= 0.8:
                h_std = float(np.std(self.head_y_history))
                norm_bob = (h_std / max(1.0, trunk_len)) * 100.0
                self.head_bobbing = 0.20 * norm_bob + 0.80 * self.head_bobbing

                # Peak-to-peak amplitude (% chiều dài thân)
                raw_p2p = float(max(self.head_y_history) - min(self.head_y_history)) / max(1.0, trunk_len) * 100.0
                self.head_p2p_pct = 0.20 * raw_p2p + 0.80 * self.head_p2p_pct

                # Standard deviation of head deviation angle (độ dao động góc gập đầu)
                raw_dev_std = float(np.std(self.head_dev_history))
                self.head_dev_std = 0.20 * raw_dev_std + 0.80 * self.head_dev_std

                # Vertical acceleration variance (cadence jerkiness / nhịp đi nhấp nhô)
                if len(self.head_y_history) >= 6:
                    diffs = np.diff(self.head_y_history)
                    accel = np.diff(diffs)
                    raw_jerk = float(np.std(accel)) / max(1.0, trunk_len) * 100.0
                    self.cadence_jerk = 0.20 * raw_jerk + 0.80 * self.cadence_jerk

                # Phân biệt chuyển động đầu né đau:
                self.is_lame_head_bob = (
                    not is_sound_posture
                    and is_side_profile
                    and self.head_dev_angle >= 48.0
                    and (
                        (self.head_p2p_pct >= 12.0 and self.head_dev_std >= 6.0)
                        or (self.head_p2p_pct >= 16.0)
                        or (self.cadence_jerk >= 2.0 and self.head_angle_012 < 130.0)
                    )
                )
            else:
                self.head_bobbing = 0.90 * self.head_bobbing
                self.cadence_jerk = 0.90 * self.cadence_jerk
                self.head_p2p_pct = 0.90 * self.head_p2p_pct
                self.head_dev_std = 0.90 * self.head_dev_std
                self.is_lame_head_bob = False

        # 5b. Locomotion Jerk & Cadence Fluctuation (Phân biệt bò đi đều êm ái vs bước nhanh bước chậm, đi cà giật cà giật)
        # Chỉ đánh giá khi bò đang sải bước liên tục (net_velocity >= 1.2), KHÔNG đánh giá trong pha hãm tốc dừng lại!
        if self.behavior_code == "walking" and is_side_profile and self.net_velocity >= 0.8 and len(self.center_history) >= 2:
            cx, cy = self.center_history[-1]
            prev_cx, prev_cy = self.center_history[-2]
            inst_disp = float(np.hypot(cx - prev_cx, cy - prev_cy))
            norm_v = (inst_disp / max(1.0, trunk_len)) * 100.0
            self.walking_speed_history.append(norm_v)
            if len(self.walking_speed_history) > 25:
                self.walking_speed_history.pop(0)

            if len(self.walking_speed_history) >= 8:
                sp_arr = np.array(self.walking_speed_history)
                # 3-frame moving average to remove single-frame bounding box detector jitter
                smooth_sp = np.convolve(sp_arr, np.ones(3)/3.0, mode='valid')
                med_v = float(np.median(smooth_sp))

                # 1. Bước nhanh bước chậm: Biến thiên vận tốc giữa các sải chân (Speed Fluctuation Ratio)
                p90_10 = float(np.percentile(smooth_sp, 90) - np.percentile(smooth_sp, 10))
                raw_fluct = (p90_10 / max(0.75, med_v)) * 100.0
                self.speed_fluctuation_ratio = 0.20 * raw_fluct + 0.80 * self.speed_fluctuation_ratio

                # 2. Đi cà giật cà giật: Đạo hàm gia tốc cơ thể (Locomotion Jerk)
                if len(smooth_sp) >= 5:
                    diff_v = np.diff(smooth_sp)
                    diff_a = np.diff(diff_v)
                    raw_loco_jerk = float(np.mean(np.abs(diff_a)))
                    self.locomotion_jerk = 0.20 * raw_loco_jerk + 0.80 * self.locomotion_jerk

                # Phân loại dáng đi:
                self.is_jerky_gait = (
                    not is_sound_posture
                    and is_side_profile
                    and (
                        (self.locomotion_jerk >= 1.50 and self.speed_fluctuation_ratio >= 140.0)
                        or (self.locomotion_jerk >= 2.00 and self.speed_fluctuation_ratio >= 125.0)
                        or (self.speed_fluctuation_ratio >= 160.0 and (self.stance_asymmetry >= 0.16 or self.step_asymmetry >= 0.12))
                    )
                )
        else:
            self.locomotion_jerk = 0.90 * self.locomotion_jerk
            self.speed_fluctuation_ratio = 0.90 * self.speed_fluctuation_ratio
            self.is_jerky_gait = False

        # 6. Veterinary 4-Level Mobility Scoring Engine (DairyCo / AHDB / Dairy Australia Standard 0..3)
        if self.behavior_code == "walking":
            self.has_walking_history = True
            is_decisive_walk = (is_sound_posture or not is_side_profile) and not is_truncated
            self.is_decisive_walk = is_decisive_walk

            # Bò chỉ được xét khả năng què khi đang đi bước ở góc nhìn nghiêng/ngang ít nhất 6 frames
            is_claudication_eligible = (
                not is_truncated
                and is_side_profile
                and self.walking_counter >= 6
                and self.net_velocity >= 0.8
                and self.age >= 8
            )

            # Antalgic posture: cúi chúc gục đầu né đau KÈM lưng gù rõ rệt
            has_antalgic_posture = (
                (self.head_dev_angle >= 50.0 and self.head_angle_012 < 128.0 and self.back_arch_angle < 150.0)
                or (self.back_arch_angle < 144.0)
                or (self.arch_height >= 9.0)
            )

            # Dominant consensus on a specific limping leg (>= 60% votes trên ít nhất 5 votes)
            has_dominant_limp = (
                self.limping_leg != "none"
                and len(self._limp_leg_votes) >= 5
                and (self._limp_leg_votes.count(self.limping_leg) / len(self._limp_leg_votes) >= 0.60)
            )

            # Max asymmetry observed across step reach and stance timing
            max_asym = max(self.step_asymmetry, self.stance_asymmetry)

            # SCORE 3: Què rất nặng (Very lame - AHDB Score 3 / Sprecher 4-5)
            # Yêu cầu: Gù lưng rất nặng (<138°) ĐỒNG THỜI có chân đau hoặc lệch bước rõ (>=0.26) hoặc né đau / giật cục
            # HOẶC bất đối xứng sải bước cực đoan (max_asym >= 0.36) KÈM lưng gù (<144°)
            # HOẶC lưng gù cực đoan biến dạng (<128°)
            is_score_3 = (
                is_claudication_eligible
                and not is_decisive_walk
                and (
                    (self.back_arch_angle < 138.0 and (has_dominant_limp or max_asym >= 0.26 or self.is_lame_head_bob or self.locomotion_jerk >= 1.8))
                    or (max_asym >= 0.36 and (self.back_arch_angle < 144.0 or has_dominant_limp))
                    or (self.back_arch_angle < 128.0)
                )
            )

            # SCORE 2: Què rõ rệt (Lame - AHDB Score 2 / Sprecher 3)
            # Yêu cầu: Bắt buộc phải có bằng chứng TẬT BƯỚC rõ ràng (chân đau, lệch bước rõ, đầu gật né đau)
            # TUYỆT ĐỐI không phán đoán Score 2 chỉ vì một góc lưng hơi cong khi đi!
            is_score_2 = (
                is_claudication_eligible
                and not is_decisive_walk
                and not is_score_3
                and (
                    # Trường hợp 1: Có chân đau xác định (>=60% votes) kèm gù lưng hoặc lệch bước
                    (has_dominant_limp and (has_antalgic_posture or max_asym >= 0.20 or self.back_arch_angle < 148.0))
                    # Trường hợp 2: Lưng gù rõ (<148°) ĐỒNG THỜI sải bước ngắn/lệch rõ rệt (max_asym >= 0.20) hoặc đầu gật né đau
                    or (self.back_arch_angle < 148.0 and (max_asym >= 0.20 or self.is_lame_head_bob or (self.is_jerky_gait and max_asym >= 0.18)))
                    # Trường hợp 3: Bất đối xứng bước chân rất rõ ràng (max_asym >= 0.26) kèm lưng cong (<150°)
                    or (max_asym >= 0.26 and self.back_arch_angle < 150.0)
                )
            )

            # SCORE 1: Khuyết tật nhẹ / Khập khiễng nhẹ (Walks unevenly - AHDB Score 1)
            # Yêu cầu: Sải bước hơi lệch nhẹ (0.18 <= max_asym < 0.26)
            # HOẶC lưng hơi gù nhẹ khi đi (140° <= back_arch_angle < 148°) kèm lệch bước nhẹ (max_asym >= 0.14)
            # HOẶC lưng gù vừa (< 144°) nhưng chưa có tật bước nặng
            # HOẶC có dáng đi không đều / giật cục nhẹ (is_jerky_gait và max_asym >= 0.14)
            is_score_1 = (
                is_claudication_eligible
                and not is_decisive_walk
                and not is_score_3
                and not is_score_2
                and (
                    (0.18 <= max_asym < 0.26)
                    or (self.back_arch_angle < 148.0 and max_asym >= 0.14)
                    or (self.back_arch_angle < 144.0)
                    or (self.is_jerky_gait and max_asym >= 0.14)
                )
            )

            if is_decisive_walk or not is_claudication_eligible:
                self.recovery_counter += 1
                # Smooth temporal decay thay vì instant zeroing:
                self.lameness_alert_counter = max(0, self.lameness_alert_counter - 1)
                self.lameness_warn_counter = max(0, self.lameness_warn_counter - 1)
                self.score1_counter = max(0, self.score1_counter - 1)

                if self.recovery_counter >= 8:
                    self.confirmed_locomotion_score = 0
                    self.lameness_alert_counter = 0
                    self.lameness_warn_counter = 0
                    self.score1_counter = 0
                    self.lameness_hold_frames = 0
                    self.limping_leg = "none"
                    self.locomotion_score = 0
                    if not is_side_profile:
                        self.locomotion_label = "Điểm 0: Bình thường (Góc nhìn dọc)"
                        self.health_label = f"🟢 Điểm 0: Bình thường (Góc nhìn dọc {self.back_arch_angle:.0f}°)"
                    else:
                        self.locomotion_label = "Điểm 0: Bình thường (Đi dứt khoát)"
                        self.health_label = f"🟢 Điểm 0: Đi dứt khoát (Khớp bước, nhịp đều {self.back_arch_angle:.0f}°)"
                    self.health_status = "HEALTHY"
                    self.health_color = BOVINE_MOBILITY_STANDARDS[0]["color_bgr"]
                    self.health_score = 98.0
                    self.recommendation = BOVINE_MOBILITY_STANDARDS[0]["action"]
                    self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[0]["signs"])
            else:
                self.recovery_counter = 0
                if is_score_3:
                    inc3 = 2 if (self.back_arch_angle < 132.0 or max_asym >= 0.32) else 1
                    self.lameness_alert_counter = min(50, self.lameness_alert_counter + inc3)
                    self.lameness_hold_frames = 60
                else:
                    self.lameness_alert_counter = max(0, self.lameness_alert_counter - 1)

                if is_score_2:
                    inc2 = 2 if (has_dominant_limp or max_asym >= 0.22) else 1
                    self.lameness_warn_counter = min(50, self.lameness_warn_counter + inc2)
                    self.lameness_hold_frames = 50
                else:
                    self.lameness_warn_counter = max(0, self.lameness_warn_counter - 1)

                if is_score_1:
                    self.score1_counter = min(40, self.score1_counter + 1)
                    self.lameness_hold_frames = 40
                else:
                    self.score1_counter = max(0, self.score1_counter - 1)

                # Assign 4-Level Score with responsive sustained temporal requirements
                leg_info = f" [{self.limping_leg}]" if self.limping_leg != "none" else ""
                asym_info = f" | Lệch {self.stance_asymmetry*100:.0f}%" if self.stance_asymmetry > 0.18 else ""

                if self.lameness_alert_counter >= 7 or (self.confirmed_locomotion_score == 3 and self.lameness_hold_frames > 0):
                    self.locomotion_score = 3
                    self.confirmed_locomotion_score = 3
                    self.locomotion_label = f"Điểm 3: Què rất nặng (Very lame{leg_info})"
                    self.health_status = "ALERT_LAMENESS_SEVERE"
                    self.health_label = f"🔴 Điểm 3: Què rất nặng{leg_info}{asym_info}"
                    self.health_color = BOVINE_MOBILITY_STANDARDS[3]["color_bgr"]
                    self.health_score = max(25.0, min(48.0, 45.0 - (144.0 - self.back_arch_angle) * 1.5))
                    self.recommendation = BOVINE_MOBILITY_STANDARDS[3]["action"]
                    self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[3]["signs"])
                elif self.lameness_warn_counter >= 5 or (self.confirmed_locomotion_score == 2 and self.lameness_hold_frames > 0):
                    self.locomotion_score = 2
                    self.confirmed_locomotion_score = 2
                    self.locomotion_label = f"Điểm 2: Què rõ rệt (Lame{leg_info})"
                    self.health_status = "WARN_LAMENESS_MILD"
                    self.health_label = f"🟠 Điểm 2: Què rõ rệt{leg_info}{asym_info}"
                    self.health_color = BOVINE_MOBILITY_STANDARDS[2]["color_bgr"]
                    self.health_score = max(52.0, min(70.0, 68.0 - (152.0 - self.back_arch_angle) * 1.2))
                    self.recommendation = BOVINE_MOBILITY_STANDARDS[2]["action"]
                    self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[2]["signs"])
                elif self.score1_counter >= 5 or (self.confirmed_locomotion_score == 1 and self.lameness_hold_frames > 0):
                    self.locomotion_score = 1
                    self.confirmed_locomotion_score = 1
                    self.locomotion_label = "Điểm 1: Khập khiễng nhẹ (Walks unevenly)"
                    self.health_status = "WARN_LAMENESS_MILD"
                    self.health_label = f"🟡 Điểm 1: Khập khiễng nhẹ ({self.back_arch_angle:.0f}°)"
                    self.health_color = BOVINE_MOBILITY_STANDARDS[1]["color_bgr"]
                    self.health_score = max(75.0, min(86.0, 85.0 - (160.0 - self.back_arch_angle) * 0.8))
                    self.recommendation = BOVINE_MOBILITY_STANDARDS[1]["action"]
                    self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[1]["signs"])
                else:
                    self.locomotion_score = 0
                    self.confirmed_locomotion_score = 0
                    self.locomotion_label = "Điểm 0: Bình thường (Normal)"
                    self.health_status = "HEALTHY"
                    self.health_label = f"🟢 Điểm 0: Bình thường ({self.back_arch_angle:.0f}°)"
                    self.health_color = BOVINE_MOBILITY_STANDARDS[0]["color_bgr"]
                    self.health_score = 96.0
                    self.recommendation = BOVINE_MOBILITY_STANDARDS[0]["action"]
                    self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[0]["signs"])

            self.last_walking_score = self.locomotion_score

        elif self.behavior_code == "standing":
            # Tiêu chuẩn Thú y Quốc tế (AHDB / Zinpro / Dairy Australia):
            # 1. Nếu bò đã được xác nhận Què Cấp 2 hoặc Cấp 3 khi đang đi: duy trì trạng thái có đếm ngược hold_frames.
            # 2. Bò bình thường khi đứng có thể hơi thả lỏng cổ (146°-165°), KHÔNG ĐƯỢC phán đoán bừa là Què Cấp 2.
            leg_info = f" [{self.limping_leg}]" if self.limping_leg != "none" else ""

            if self.confirmed_locomotion_score == 3:
                self.lameness_hold_frames = max(0, self.lameness_hold_frames - 1)
                self.locomotion_score = 3
                self.locomotion_label = f"Điểm 3: Què rất nặng (Đang đứng yên{leg_info})"
                self.health_status = "ALERT_LAMENESS_SEVERE"
                self.health_label = f"🔴 Điểm 3: Què rất nặng (Đang đứng yên{leg_info})"
                self.health_color = BOVINE_MOBILITY_STANDARDS[3]["color_bgr"]
                self.health_score = max(25.0, min(48.0, 45.0 - (144.0 - self.back_arch_angle) * 1.5))
                self.recommendation = BOVINE_MOBILITY_STANDARDS[3]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[3]["signs"])
            elif self.confirmed_locomotion_score == 2:
                self.lameness_hold_frames = max(0, self.lameness_hold_frames - 1)
                self.locomotion_score = 2
                self.locomotion_label = f"Điểm 2: Què rõ rệt (Đang đứng yên{leg_info})"
                self.health_status = "WARN_LAMENESS_MILD"
                self.health_label = f"🟠 Điểm 2: Què rõ rệt (Đang đứng yên{leg_info})"
                self.health_color = BOVINE_MOBILITY_STANDARDS[2]["color_bgr"]
                self.health_score = max(52.0, min(70.0, 68.0 - (152.0 - self.back_arch_angle) * 1.2))
                self.recommendation = BOVINE_MOBILITY_STANDARDS[2]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[2]["signs"])
            elif self.confirmed_locomotion_score == 1:
                self.lameness_hold_frames = max(0, self.lameness_hold_frames - 1)
                self.locomotion_score = 1
                self.locomotion_label = "Điểm 1: Khập khiễng nhẹ (Đang đứng yên)"
                self.health_status = "WARN_LAMENESS_MILD"
                self.health_label = f"🟡 Điểm 1: Khập khiễng nhẹ (Đang đứng yên {self.back_arch_angle:.0f}°)"
                self.health_color = BOVINE_MOBILITY_STANDARDS[1]["color_bgr"]
                self.health_score = 80.0
                self.recommendation = BOVINE_MOBILITY_STANDARDS[1]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[1]["signs"])
            else:
                # Bò chưa từng xác nhận què: Chỉ khi góc lưng đứng yên cực kỳ gù biến dạng (< 132° và không ăn cỏ)
                if is_side_profile and self.back_arch_angle < 132.0 and not is_grazing_or_eating:
                    self.locomotion_score = 2
                    self.confirmed_locomotion_score = 2
                    self.locomotion_label = f"Điểm 2: Què rõ rệt (Đứng gù lưng nặng {self.back_arch_angle:.0f}°)"
                    self.health_status = "WARN_LAMENESS_MILD"
                    self.health_label = f"🟠 Điểm 2: Đứng gù lưng nặng ({self.back_arch_angle:.0f}°)"
                    self.health_color = BOVINE_MOBILITY_STANDARDS[2]["color_bgr"]
                    self.health_score = 65.0
                    self.recommendation = BOVINE_MOBILITY_STANDARDS[2]["action"]
                    self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[2]["signs"])
                elif is_side_profile and self.back_arch_angle < 144.0 and not is_grazing_or_eating:
                    self.locomotion_score = 1
                    self.locomotion_label = "Điểm 1: Khập khiễng nhẹ (Đứng gù nhẹ)"
                    self.health_status = "WARN_LAMENESS_MILD"
                    self.health_label = f"🟡 Điểm 1: Đứng gù nhẹ ({self.back_arch_angle:.0f}°)"
                    self.health_color = BOVINE_MOBILITY_STANDARDS[1]["color_bgr"]
                    self.health_score = 85.0
                    self.recommendation = BOVINE_MOBILITY_STANDARDS[1]["action"]
                    self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[1]["signs"])
                else:
                    self.lameness_alert_counter = 0
                    self.lameness_warn_counter = 0
                    self.score1_counter = 0
                    self.lameness_hold_frames = 0
                    self.is_jerky_gait = False
                    self.is_lame_head_bob = False
                    self.stance_asymmetry = 0.0

                    self.locomotion_score = 0
                    self.locomotion_label = "Điểm 0: Bình thường (Đang đứng yên)"
                    self.health_status = "HEALTHY"
                    if self.head_dev_angle >= 53.0 and not is_grazing_or_eating:
                        self.health_label = f"🟢 Điểm 0: Đang quan sát / đứng nghỉ ({self.back_arch_angle:.0f}°)"
                    else:
                        self.health_label = f"🟢 Điểm 0: Đang đứng yên ({self.back_arch_angle:.0f}°)"
                    self.health_color = BOVINE_MOBILITY_STANDARDS[0]["color_bgr"]
                    self.health_score = 96.0
                    self.recommendation = BOVINE_MOBILITY_STANDARDS[0]["action"]
                    self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[0]["signs"])

        elif self.behavior_code == "lying":
            leg_info = f" [{self.limping_leg}]" if self.limping_leg != "none" else ""
            if self.confirmed_locomotion_score == 3:
                self.locomotion_score = 3
                self.locomotion_label = f"Điểm 3: Què rất nặng (Đang nằm nghỉ{leg_info})"
                self.health_status = "ALERT_LAMENESS_SEVERE"
                self.health_label = f"🔴 Điểm 3: Què rất nặng (Đang nằm nghỉ{leg_info})"
                self.health_color = BOVINE_MOBILITY_STANDARDS[3]["color_bgr"]
                self.health_score = 45.0
                self.recommendation = BOVINE_MOBILITY_STANDARDS[3]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[3]["signs"])
            elif self.confirmed_locomotion_score == 2:
                self.locomotion_score = 2
                self.locomotion_label = f"Điểm 2: Què rõ rệt (Đang nằm nghỉ{leg_info})"
                self.health_status = "WARN_LAMENESS_MILD"
                self.health_label = f"🟠 Điểm 2: Què rõ rệt (Đang nằm nghỉ{leg_info})"
                self.health_color = BOVINE_MOBILITY_STANDARDS[2]["color_bgr"]
                self.health_score = 65.0
                self.recommendation = BOVINE_MOBILITY_STANDARDS[2]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[2]["signs"])
            elif self.confirmed_locomotion_score == 1:
                self.locomotion_score = 1
                self.locomotion_label = "Điểm 1: Khập khiễng nhẹ (Đang nằm nghỉ)"
                self.health_status = "WARN_LAMENESS_MILD"
                self.health_label = "🟡 Điểm 1: Khập khiễng nhẹ (Đang nằm nghỉ)"
                self.health_color = BOVINE_MOBILITY_STANDARDS[1]["color_bgr"]
                self.health_score = 82.0
                self.recommendation = BOVINE_MOBILITY_STANDARDS[1]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[1]["signs"])
            else:
                self.lameness_alert_counter = 0
                self.lameness_warn_counter = 0
                self.score1_counter = 0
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
            leg_info = f" [{self.limping_leg}]" if self.limping_leg != "none" else ""
            if self.confirmed_locomotion_score == 3:
                self.locomotion_score = 3
                self.locomotion_label = f"Điểm 3: Què rất nặng (Đang gặm cỏ{leg_info})"
                self.health_status = "ALERT_LAMENESS_SEVERE"
                self.health_label = f"🔴 Điểm 3: Què rất nặng (Đang gặm cỏ{leg_info})"
                self.health_color = BOVINE_MOBILITY_STANDARDS[3]["color_bgr"]
                self.health_score = 48.0
                self.recommendation = BOVINE_MOBILITY_STANDARDS[3]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[3]["signs"])
            elif self.confirmed_locomotion_score == 2:
                self.locomotion_score = 2
                self.locomotion_label = f"Điểm 2: Què rõ rệt (Đang gặm cỏ{leg_info})"
                self.health_status = "WARN_LAMENESS_MILD"
                self.health_label = f"🟠 Điểm 2: Què rõ rệt (Đang gặm cỏ{leg_info})"
                self.health_color = BOVINE_MOBILITY_STANDARDS[2]["color_bgr"]
                self.health_score = 68.0
                self.recommendation = BOVINE_MOBILITY_STANDARDS[2]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[2]["signs"])
            elif self.confirmed_locomotion_score == 1:
                self.locomotion_score = 1
                self.locomotion_label = "Điểm 1: Khập khiễng nhẹ (Đang gặm cỏ)"
                self.health_status = "WARN_LAMENESS_MILD"
                self.health_label = "🟡 Điểm 1: Khập khiễng nhẹ (Đang gặm cỏ)"
                self.health_color = BOVINE_MOBILITY_STANDARDS[1]["color_bgr"]
                self.health_score = 84.0
                self.recommendation = BOVINE_MOBILITY_STANDARDS[1]["action"]
                self.locomotion_signs = list(BOVINE_MOBILITY_STANDARDS[1]["signs"])
            else:
                self.lameness_alert_counter = 0
                self.lameness_warn_counter = 0
                self.score1_counter = 0
                self.locomotion_score = 0
                self.locomotion_label = "Điểm 0: Bình thường (Đang gặm cỏ)"
                self.health_status = "HEALTHY"
                self.health_label = "🟢 Đang gặm cỏ"
                self.health_color = (50, 255, 120)
                self.health_score = 98.0
                self.recommendation = "Gặm cỏ bình thường"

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
        std = BOVINE_MOBILITY_STANDARDS.get(self.locomotion_score, BOVINE_MOBILITY_STANDARDS[0])
        # Update willingness to walk according to Cornell behavior cue
        if self.behavior_code == "walking":
            if self.locomotion_score == 3:
                self.willingness_to_walk = "Miễn cưỡng, cần thúc giục (Needs encouragement)"
            elif self.locomotion_score == 2:
                self.willingness_to_walk = "Chậm chạp, rụt rè né tì lực (Reluctant / Favors limb)"
            elif self.locomotion_score == 1:
                self.willingness_to_walk = "Hơi cứng đờ nhưng vẫn tự do (Slightly stiff)"
            else:
                self.willingness_to_walk = "Tự do, dứt khoát (Moves freely & fluidly)"
        else:
            self.willingness_to_walk = "Đang đứng yên / nghỉ ngơi"

        return {
            "track_id": self.track_id,
            "display_name": self.display_name if self.is_eartag_locked else f"Bò #{self.track_id}",
            "eartag": self.eartag,
            "eartag_conf": round(self.eartag_conf, 2),
            "is_eartag_locked": self.is_eartag_locked,
            "mastitis_status": self.mastitis_status,
            "mastitis_conf": round(self.mastitis_conf, 2),
            "est_milk_yield_liters": round(self.est_milk_yield_liters, 1),
            "behavior": self.behavior,
            "behavior_code": self.behavior_code,
            "locomotion_score": self.locomotion_score,
            "locomotion_label": self.locomotion_label,
            "locomotion_signs": list(self.locomotion_signs),
            "farm_score": std.get("farm_score", 1),
            "farm_label": std.get("farm_label", "FARM 1: Lành lặn (Sound)"),
            "willingness_to_walk": self.willingness_to_walk,
            "cornell_etiologies": list(std.get("cornell_etiologies", [])),
            "cornell_treatment": std.get("cornell_treatment", ""),
            "tracking_up": self.tracking_up,
            "tracking_up_status": self.tracking_up_status,
            "health_score": round(self.health_score, 1),
            "health_status": self.health_status,
            "health_label": self.health_label,
            "health_color_hex": std["color_hex"],
            "back_arch_angle": round(self.back_arch_angle, 1),
            "head_angle_012": round(self.head_angle_012, 1),
            "head_dev_angle": round(self.head_dev_angle, 1),
            "head_p2p_pct": round(self.head_p2p_pct, 1),
            "is_lame_head_bob": self.is_lame_head_bob,
            "step_asymmetry": round(self.step_asymmetry, 2),
            "stance_asymmetry": round(self.stance_asymmetry, 2),
            "cadence_jerk": round(self.cadence_jerk, 2),
            "locomotion_jerk": round(self.locomotion_jerk, 2),
            "speed_fluctuation_ratio": round(self.speed_fluctuation_ratio, 1),
            "is_jerky_gait": self.is_jerky_gait,
            "head_bobbing": round(self.head_bobbing, 2),
            "limping_leg": self.limping_leg,
            "is_decisive_walk": self.is_decisive_walk,
            "recommendation": self.recommendation,
            "conditions": list(self.health_conditions),
            "heat_thi": self.heat_thi,
            "heat_risk_level": self.heat_risk_level,
            "heat_risk_label": self.heat_risk_label,
            "ambient_temperature_c": self.ambient_temperature_c,
            "ambient_humidity_pct": self.ambient_humidity_pct,
            "dwell_sec": {k: round(v, 1) for k, v in self.dwell_sec.items()},
            "box": [round(float(c), 1) for c in self.box],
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
        max_missed_frames: int = 60,
        iou_match_thresh: float = 0.28,
        center_dist_thresh: float = 0.42,
        alpha_box: float = 0.40,
        alpha_kpt: float = 0.60,
    ):
        self.max_missed_frames = max_missed_frames
        self.iou_match_thresh = iou_match_thresh
        self.center_dist_thresh = center_dist_thresh
        self.alpha_box = alpha_box
        self.tracks: dict[int, CowTrack] = {}
        self.external_to_local_id: dict[int, int] = {}
        self.next_track_id: int = 1
        self.kpt_smoother = KeypointSmoother(alpha=alpha_kpt, max_jump_px=120.0)
        self.ambient_temperature_c: float | None = None
        self.ambient_humidity_pct: float | None = None

    def set_environment(self, temperature_c: float | None, humidity_pct: float | None) -> None:
        self.ambient_temperature_c = temperature_c
        self.ambient_humidity_pct = humidity_pct
        for track in self.tracks.values():
            track.set_environment(temperature_c, humidity_pct)

    def reset(self) -> None:
        """Clears all active tracks and reset ID counter and ID mappings."""
        self.tracks.clear()
        self.external_to_local_id.clear()
        self.kpt_smoother.reset()
        self.next_track_id = 1

    def step(
        self,
        raw_boxes: np.ndarray,
        raw_confs: np.ndarray,
        raw_clses: np.ndarray | None = None,
        raw_track_ids: np.ndarray | None = None,
    ) -> list[CowTrack]:
        """Matches current detections to existing tracks, coasts missed tracks, and returns active continuous tracks with stable IDs."""
        num_dets = len(raw_boxes) if raw_boxes is not None else 0
        clses = raw_clses if raw_clses is not None and len(raw_clses) == num_dets else np.zeros(num_dets)
        t_ids = raw_track_ids if raw_track_ids is not None and len(raw_track_ids) == num_dets else [None] * num_dets

        matched_track_ids = set()
        matched_det_indices = set()

        # Step 1: Match by mapped explicit track IDs if available and already active
        for d_idx in range(num_dets):
            assigned_id = t_ids[d_idx]
            if assigned_id is not None and int(assigned_id) > 0:
                ext_id = int(assigned_id)
                local_id = self.external_to_local_id.get(ext_id)
                if local_id is not None and local_id in self.tracks and local_id not in matched_track_ids:
                    t_box = self.tracks[local_id].box
                    iou, ios, center_ratio = compute_box_metrics(raw_boxes[d_idx], t_box)
                    # Spatial plausibility guard: prevent teleportation / ID cross-jumping across distant cows
                    if iou >= 0.08 or ios >= 0.18 or center_ratio <= 0.65:
                        self.tracks[local_id].update(raw_boxes[d_idx], raw_confs[d_idx], clses[d_idx], alpha_box=self.alpha_box)
                        matched_track_ids.add(local_id)
                        matched_det_indices.add(d_idx)

        # Step 2: Match remaining detections to unmatched existing tracks via IoU & Center distance
        unmatched_dets = [d for d in range(num_dets) if d not in matched_det_indices]
        unmatched_tracks = [tid for tid in self.tracks if tid not in matched_track_ids]

        if unmatched_dets and unmatched_tracks:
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
                    if iou >= self.iou_match_thresh or (ios >= 0.35 and center_ratio <= self.center_dist_thresh) or (center_ratio <= 0.35):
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
                raw_id = t_ids[d_idx]
                if raw_id is not None:
                    self.external_to_local_id[int(raw_id)] = tid

        # Step 3: Register newly spawned detections (with strict anti-ghost suppression)
        for d_idx in range(num_dets):
            if d_idx not in matched_det_indices:
                d_box = raw_boxes[d_idx]

                # Check 3A: Suppress ghost duplicate detections on already-matched cows
                is_ghost_duplicate = False
                for mid in matched_track_ids:
                    iou, ios, center_ratio = compute_box_metrics(d_box, self.tracks[mid].box)
                    if iou >= 0.32 or ios >= 0.48 or (center_ratio <= 0.32 and iou >= 0.15):
                        is_ghost_duplicate = True
                        break
                if is_ghost_duplicate:
                    continue  # Discard ghost duplicate to prevent ID hijacking and lameness score collapse

                # Check 3B: Re-associate with any still-unmatched coasting track before creating new ID
                coasting_match_id = None
                best_coasting_score = -1.0
                for tid, trk in self.tracks.items():
                    if tid not in matched_track_ids:
                        iou, ios, center_ratio = compute_box_metrics(d_box, trk.box)
                        if iou >= 0.18 or (ios >= 0.30 and center_ratio <= 0.52) or center_ratio <= 0.38:
                            score = iou * 1.5 + (1.0 - center_ratio)
                            if score > best_coasting_score:
                                best_coasting_score = score
                                coasting_match_id = tid

                if coasting_match_id is not None:
                    self.tracks[coasting_match_id].update(raw_boxes[d_idx], raw_confs[d_idx], clses[d_idx], alpha_box=self.alpha_box)
                    matched_track_ids.add(coasting_match_id)
                    raw_id = t_ids[d_idx]
                    if raw_id is not None:
                        self.external_to_local_id[int(raw_id)] = coasting_match_id
                    continue

                raw_id = t_ids[d_idx]
                new_id = self.next_track_id
                self.next_track_id += 1

                new_track = CowTrack(new_id, raw_boxes[d_idx], raw_confs[d_idx], clses[d_idx])
                new_track.set_environment(self.ambient_temperature_c, self.ambient_humidity_pct)
                self.tracks[new_id] = new_track
                matched_track_ids.add(new_id)
                if raw_id is not None:
                    self.external_to_local_id[int(raw_id)] = new_id

        # Step 4: Coast unmatched existing tracks and prune dead ones
        dead_ids = []
        for tid, track in self.tracks.items():
            if tid not in matched_track_ids:
                track.coast()
                if track.missed_frames > self.max_missed_frames:
                    dead_ids.append(tid)

        for tid in dead_ids:
            del self.tracks[tid]
            # Clean up mappings pointing to dead track
            stale_ext = [k for k, v in self.external_to_local_id.items() if v == tid]
            for k in stale_ext:
                del self.external_to_local_id[k]

        # Return only currently active detected tracks to eliminate duplicate ghost skeletons
        active_list = [t for t in self.tracks.values() if t.missed_frames == 0]
        return sorted(active_list, key=lambda t: t.track_id)

    def get_active_tracks(self) -> list[CowTrack]:
        """Returns currently active tracks without stepping missed frames."""
        active_list = [t for t in self.tracks.values() if t.missed_frames == 0]
        return sorted(active_list, key=lambda t: t.track_id)


def constrain_keypoints_to_body(kpts: np.ndarray, box: np.ndarray, margin_ratio: float = 0.15) -> np.ndarray:
    """Strict Body Boundary Constraint:
    Clamps keypoints strictly within target cow bounding box + margin to prevent cross-cow limb jumping (Fast Vectorized).
    """
    if kpts is None or len(kpts) == 0:
        return kpts

    x1, y1, x2, y2 = box
    bw = max(10.0, float(x2 - x1)) * margin_ratio
    bh = max(10.0, float(y2 - y1)) * margin_ratio

    clamped = kpts.copy()
    clamped[:, 0] = np.clip(clamped[:, 0], x1 - bw, x2 + bw)
    clamped[:, 1] = np.clip(clamped[:, 1], y1 - bh, y2 + bh)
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
