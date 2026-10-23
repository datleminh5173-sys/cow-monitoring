"""Visualizer: High-Performance Multi-Layer HUD & Inference Overlay Renderer."""

from __future__ import annotations

import cv2
import numpy as np

from src.live_stream.config import (
    SKELETON_16,
    BONE_COLORS,
    JOINT_PALETTE,
    COW_COLORS,
    LiveConfig,
)
from src.live_stream.tracker import (
    constrain_keypoints_to_body,
    generate_cow_body_hull,
    compute_cow_obb,
    TrackSmoother,
)

class Visualizer:
    """Renders 4 distinct, harmonious layers on live video frames with zero visual clutter."""

    def __init__(self, smoother: TrackSmoother | None = None):
        self.smoother = smoother or TrackSmoother(alpha=0.40)
        self.confirmed_herd_size: int = 0
        self._count_history: list[int] = []
        self._confirm_window_size: int = 12

    def reset_counter(self) -> None:
        self.confirmed_herd_size = 0
        self._count_history.clear()
    def _render_ai_elements(
        self,
        canvas: np.ndarray,
        config: LiveConfig,
        boxes: np.ndarray,
        confs: np.ndarray,
        clses: np.ndarray | None,
        track_ids: np.ndarray | None,
        kpts: np.ndarray | None,
        masks: list | None,
        health_summaries: list[dict] | None = None,
        eartags: list | None = None,
        on_black_bg: bool = False
    ) -> np.ndarray:
        """Draws segmentation masks, 16-keypoint skeleton, bounding box tags, and Health/Disease HUD badges."""
        h, w = canvas.shape[:2]
        current_count = len(boxes)
        focus_id = getattr(config, "focused_cow_id", None)
        is_health_mode = getattr(config, "layer_health", True)
        is_behavior_mode = getattr(config, "layer_behavior", True)

        # Build fast lookup for health summaries
        health_by_tid = {}
        if health_summaries is not None and len(health_summaries) > 0:
            for hs in health_summaries:
                if isinstance(hs, dict) and "track_id" in hs:
                    health_by_tid[int(hs["track_id"])] = hs

        def get_cow_color_info(t_id: int, idx: int):
            h_sum = health_by_tid.get(t_id)
            if h_sum is None and health_summaries is not None and idx < len(health_summaries):
                h_sum = health_summaries[idx]

            if is_health_mode and h_sum is not None:
                loco_score = h_sum.get("locomotion_score", 0)
                h_status = h_sum.get("health_status", "HEALTHY")
                if loco_score == 3 or h_status == "ALERT_LAMENESS_SEVERE":
                    # 🔴 Điểm 3: Què rất nặng (Màu Đỏ)
                    return (40, 40, 255), (60, 60, 255), h_sum
                elif loco_score == 2 or h_status == "WARN_LAMENESS_MODERATE":
                    # 🟠 Điểm 2: Què rõ rệt (Màu Cam)
                    return (0, 140, 255), (0, 165, 255), h_sum
                elif loco_score == 1 or h_status == "WARN_LAMENESS_MILD":
                    # 🟡 Điểm 1: Khập khiễng nhẹ (Màu Vàng)
                    return (0, 215, 255), (0, 230, 255), h_sum
                elif "ALERT" in h_status:
                    # 🚨 Cảnh báo khác (nằm lâu/sốc nhiệt)
                    return (40, 40, 255), (60, 60, 255), h_sum
                else:
                    # 🟢 Điểm 0: Bình thường (Màu Xanh)
                    return (50, 255, 120), (80, 255, 140), h_sum

            # Default tracking identity color
            c_col = COW_COLORS[(t_id - 1) % len(COW_COLORS)] if config.enable_tracking else (0, 242, 254)
            return c_col, (255, 255, 255) if not on_black_bg else c_col, h_sum

        # 1. LAYER 1: INSTANCE SEGMENTATION POLYGON MASKS
        if config.layer_mask and current_count > 0:
            mask_overlay = canvas.copy()
            has_drawn_mask = False

            for i, box in enumerate(boxes):
                t_id = int(track_ids[i]) if track_ids is not None and i < len(track_ids) else (i + 1)
                if focus_id is not None and t_id != focus_id:
                    continue

                cow_color, border_color, _ = get_cow_color_info(t_id, i)

                if masks is not None and i < len(masks) and masks[i] is not None and len(masks[i]) > 2:
                    poly_pts = np.int32([masks[i]])
                    cv2.fillPoly(mask_overlay, poly_pts, cow_color)
                    cv2.polylines(canvas, poly_pts, True, border_color, 2 if focus_id == t_id else 1, cv2.LINE_AA)
                    has_drawn_mask = True
                elif config.mode in ["all_in_one", "pose"]:
                    cow_kpts = kpts[i] if kpts is not None and i < len(kpts) else None
                    body_hull = generate_cow_body_hull(box, cow_kpts, conf_kpt=config.conf_kpt)
                    cv2.fillPoly(mask_overlay, [body_hull], cow_color)
                    cv2.polylines(canvas, [body_hull], True, border_color, 2 if focus_id == t_id else 1, cv2.LINE_AA)
                    has_drawn_mask = True

            if has_drawn_mask:
                alpha = 0.55 if (focus_id is not None or on_black_bg) else (0.35 if is_health_mode else 0.28)
                cv2.addWeighted(mask_overlay, alpha, canvas, 1.0 - alpha, 0, canvas)

        # 2. LAYER 2: 16-KEYPOINT ANATOMICAL SKELETON
        if config.layer_skeleton and (config.mode in ["pose", "all_in_one"]) and kpts is not None and len(kpts) > 0:
            for cow_idx, raw_cow_kpts in enumerate(kpts):
                if cow_idx >= len(boxes):
                    continue

                t_id = int(track_ids[cow_idx]) if track_ids is not None and cow_idx < len(track_ids) else (cow_idx + 1)
                if focus_id is not None and t_id != focus_id:
                    continue

                cow_kpts = constrain_keypoints_to_body(raw_cow_kpts, boxes[cow_idx])
                eff_kpt_thresh = min(config.conf_kpt, 0.12)

                # Draw 15 Anatomical Bones
                for b_idx, (p1, p2) in enumerate(SKELETON_16):
                    if p1 < len(cow_kpts) and p2 < len(cow_kpts):
                        pt1_x, pt1_y, c1 = cow_kpts[p1]
                        pt2_x, pt2_y, c2 = cow_kpts[p2]
                        if c1 >= eff_kpt_thresh and c2 >= eff_kpt_thresh:
                            bone_col = BONE_COLORS[b_idx] if b_idx < len(BONE_COLORS) else (0, 255, 255)
                            if not on_black_bg:
                                cv2.line(canvas, (int(pt1_x), int(pt1_y)), (int(pt2_x), int(pt2_y)), (0, 0, 0), 5, cv2.LINE_AA)
                            else:
                                cv2.line(canvas, (int(pt1_x), int(pt1_y)), (int(pt2_x), int(pt2_y)), (bone_col[0]//3, bone_col[1]//3, bone_col[2]//3), 6, cv2.LINE_AA)
                            cv2.line(canvas, (int(pt1_x), int(pt1_y)), (int(pt2_x), int(pt2_y)), bone_col, 3, cv2.LINE_AA)

                # Draw 16 Joint Dots (Fast Sleek Glowing Nodes)
                for j_idx, (kx, ky, kc) in enumerate(cow_kpts):
                    if kc >= eff_kpt_thresh:
                        j_color = JOINT_PALETTE[j_idx % len(JOINT_PALETTE)]
                        cv2.circle(canvas, (int(kx), int(ky)), 5, j_color, -1, cv2.LINE_AA)
                        cv2.circle(canvas, (int(kx), int(ky)), 2, (255, 255, 255), -1, cv2.LINE_AA)

        # 3. LAYER 3: CLEAN TECH BOUNDING BOX, ID TAG, AND HEALTH HUD
        is_obb_mode = getattr(config, "layer_obb", False)
        if (is_obb_mode or config.layer_box or config.layer_id or is_health_mode) and current_count > 0:
            for i, (box, b_conf) in enumerate(zip(boxes, confs)):
                t_id = int(track_ids[i]) if track_ids is not None and i < len(track_ids) else (i + 1)
                if focus_id is not None and t_id != focus_id:
                    continue

                if config.enable_tracking:
                    smooth_box = self.smoother.update(t_id, box)
                else:
                    smooth_box = box

                smooth_box = np.nan_to_num(smooth_box, nan=0.0, posinf=float(w), neginf=0.0)
                x1, y1, x2, y2 = int(smooth_box[0]), int(smooth_box[1]), int(smooth_box[2]), int(smooth_box[3])
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(w - 1, x2), min(h - 1, y2)

                cow_color, border_color, h_sum = get_cow_color_info(t_id, i)
                cow_kpts = kpts[i] if kpts is not None and i < len(kpts) else None
                cow_mask = masks[i] if masks is not None and i < len(masks) else None

                # 3A. Optional Rotated OBB (Only if explicitly enabled)
                obb_angle_deg = 0.0
                if is_obb_mode:
                    obb_pts, obb_angle, (ocx, ocy), (ow, oh), head_pt = compute_cow_obb(smooth_box, cow_kpts, cow_mask, frame=canvas, conf_thresh=config.conf_kpt)
                    obb_angle_deg = obb_angle
                    pts_i32 = np.int32([obb_pts])

                    border_thick = 3 if focus_id == t_id else 2
                    if not on_black_bg:
                        cv2.polylines(canvas, pts_i32, True, (0, 0, 0), border_thick + 2, cv2.LINE_AA)
                    cv2.polylines(canvas, pts_i32, True, (0, 242, 254) if focus_id == t_id else cow_color, border_thick, cv2.LINE_AA)

                    # Draw 4 Rotated Corner Vertex Markers
                    for corner_pt in obb_pts:
                        c_x, c_y = int(corner_pt[0]), int(corner_pt[1])
                        cv2.circle(canvas, (c_x, c_y), 3, (255, 255, 255), -1, cv2.LINE_AA)
                        cv2.circle(canvas, (c_x, c_y), 4, cow_color, 1, cv2.LINE_AA)

                # 3B. Standard Axis-Aligned Box
                if config.layer_box and not is_obb_mode:
                    border_thick = 3 if focus_id == t_id else 2
                    if not on_black_bg:
                        cv2.rectangle(canvas, (x1, y1), (x2, y2), (0, 0, 0), border_thick + 2)
                    cv2.rectangle(canvas, (x1, y1), (x2, y2), (0, 242, 254) if focus_id == t_id else cow_color, border_thick)

                # Focus Target Header Banner
                if focus_id == t_id:
                    beh_desc = h_sum.get("behavior", "Dung").split("(")[0].strip() if h_sum else "Dung"
                    focus_banner = f"🎯 [TARGET FOCUS: COW #{t_id} | {beh_desc.upper()}]"
                    fb_y = max(18, y1 - 28)
                    (fb_w, fb_h), _ = cv2.getTextSize(focus_banner, cv2.FONT_HERSHEY_SIMPLEX, 0.44, 1)
                    cv2.rectangle(canvas, (x1, fb_y - 16), (x1 + fb_w + 14, fb_y + 4), (10, 20, 30), -1)
                    cv2.rectangle(canvas, (x1, fb_y - 16), (x1 + fb_w + 14, fb_y + 4), (0, 242, 254), 1)
                    cv2.putText(canvas, focus_banner, (x1 + 6, fb_y - 3), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (0, 242, 254), 1, cv2.LINE_AA)

                # ID Tag with OBB Angle Readout & Ear Tag ID
                tag_y1 = max(0, y1 - 22) if focus_id != t_id else max(0, y1 - 4)
                tag_y2 = tag_y1 + 20
                if config.layer_id:
                    cow_tag = h_sum.get("eartag") if (h_sum and isinstance(h_sum, dict)) else None
                    is_tag_locked = bool(h_sum.get("is_eartag_locked", False)) if (h_sum and isinstance(h_sum, dict)) else False
                    obb_str = f" [{abs(obb_angle_deg):.0f}°]" if is_obb_mode and abs(obb_angle_deg) > 0.5 else ""

                    # Locomotion Status Badge on Top Header (Instant visibility)
                    loco_badge = ""
                    beh_code = h_sum.get("behavior_code", "standing") if (h_sum and isinstance(h_sum, dict)) else "standing"
                    beh_ascii = {"walking": "Di lai", "standing": "Dung", "lying": "Nam", "feeding": "An co"}.get(beh_code, "Dung")
                    if is_health_mode and h_sum:
                        l_sc = h_sum.get("locomotion_score", 0)
                        h_st = h_sum.get("health_status", "HEALTHY")
                        if l_sc == 3 or h_st == "ALERT_LAMENESS_SEVERE":
                            loco_badge = f" | [!] QUE CAP 3 ({beh_ascii})"
                        elif l_sc == 2 or h_st == "WARN_LAMENESS_MODERATE":
                            loco_badge = f" | [!] QUE CAP 2 ({beh_ascii})"
                        elif l_sc == 1 or h_st == "WARN_LAMENESS_MILD":
                            loco_badge = f" | [~] DIEM 1-KHAP KHIENG ({beh_ascii})"
                        else:
                            loco_badge = f" | [OK] DIEM 0-KHOE ({beh_ascii})"
                    elif is_behavior_mode and h_sum:
                        loco_badge = f" | [{beh_ascii.upper()}]"

                    if cow_tag and is_tag_locked:
                        tag_text = f"Bo #{cow_tag} [LOCKED]{loco_badge}{obb_str}"
                        tag_border_color = (0, 230, 255)  # Gold border
                        tag_bg_color = (15, 25, 40)
                    elif cow_tag:
                        tag_text = f"Cow #{t_id} [TAG #{cow_tag}]{loco_badge}{obb_str}"
                        tag_border_color = cow_color
                        tag_bg_color = (15, 20, 30)
                    else:
                        tag_text = f"Cow #{t_id}{loco_badge}{obb_str}" if config.enable_tracking else f"Cow{loco_badge}{obb_str}"
                        tag_border_color = cow_color
                        tag_bg_color = (15, 20, 30)

                    (tw, th), _ = cv2.getTextSize(tag_text, cv2.FONT_HERSHEY_SIMPLEX, 0.40, 1)
                    tag_x2 = min(w - 1, x1 + tw + 12)

                    cv2.rectangle(canvas, (x1, tag_y1), (tag_x2, tag_y2), tag_bg_color, -1)
                    cv2.rectangle(canvas, (x1, tag_y1), (tag_x2, tag_y2), tag_border_color, 1)
                    if cow_tag and is_tag_locked:
                        cv2.circle(canvas, (x1 + 6, tag_y1 + 10), 3, (50, 255, 120), -1, cv2.LINE_AA)
                        cv2.putText(canvas, tag_text, (x1 + 12, tag_y1 + 14), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (255, 255, 255), 1, cv2.LINE_AA)
                    else:
                        cv2.putText(canvas, tag_text, (x1 + 5, tag_y1 + 14), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (255, 255, 255), 1, cv2.LINE_AA)

                # Realtime Health & Disease Diagnostic HUD Badge
                if is_health_mode and h_sum is not None:
                    h_score = h_sum.get("health_score", 95)
                    h_status = h_sum.get("health_status", "HEALTHY")
                    back_angle = h_sum.get("back_arch_angle", 170.0)

                    loco_score = h_sum.get("locomotion_score", 0)
                    limp_leg = h_sum.get("limping_leg", "none")
                    limp_str = f" [{limp_leg}]" if limp_leg != "none" else ""
                    stance_asym = h_sum.get("stance_asymmetry", 0.0)
                    is_jerky = h_sum.get("is_jerky_gait", False)
                    jerk_str = " | Ca giat" if is_jerky else ""
                    asym_str = f" (Lech {stance_asym*100:.0f}%){jerk_str}" if (stance_asym > 0.18 or is_jerky) else ""

                    if loco_score == 3 or h_status == "ALERT_LAMENESS_SEVERE":
                        badge_bg = (20, 20, 180)  # Red BGR
                        badge_txt = f"🔴 DIEM 3: QUE RAT NANG{limp_str}{asym_str} | {beh_ascii} | {h_score:.0f}pts"
                        badge_border = (50, 50, 255)
                    elif loco_score == 2 or h_status == "WARN_LAMENESS_MODERATE":
                        badge_bg = (10, 80, 180)  # Orange BGR
                        badge_txt = f"🟠 DIEM 2: QUE RO RET{limp_str}{asym_str} | {beh_ascii} | {h_score:.0f}pts"
                        badge_border = (0, 140, 255)
                    elif loco_score == 1 or h_status == "WARN_LAMENESS_MILD":
                        badge_bg = (10, 110, 140)  # Dark Gold BGR
                        badge_txt = f"🟡 DIEM 1: KHAP KHIENG NHE ({back_angle:.0f} deg) | {beh_ascii} | {h_score:.0f}pts"
                        badge_border = (0, 215, 255)
                    elif h_status == "ALERT_LETHARGY_LYING":
                        badge_bg = (120, 40, 20)  # Dark Amber
                        badge_txt = f"🚨 NAM BAT THUONG | Nam qua lau | {h_score:.0f}pts"
                        badge_border = (0, 165, 255)
                    else:
                        is_decisive = h_sum.get("is_decisive_walk", False)
                        if is_decisive:
                            badge_bg = (12, 65, 25)  # Vibrant Forest Green
                            badge_txt = f"🟢 DIEM 0: KHOE MANH | Di dut khoat ({back_angle:.0f} deg) | {h_score:.0f}pts"
                            badge_border = (50, 255, 120)
                        else:
                            badge_bg = (12, 50, 25)  # Dark Green
                            badge_txt = f"🟢 DIEM 0: KHOE MANH | {beh_ascii} ({back_angle:.0f} deg) | {h_score:.0f}pts"
                            badge_border = (50, 255, 120)

                    (htw, hth), _ = cv2.getTextSize(badge_txt, cv2.FONT_HERSHEY_SIMPLEX, 0.38, 1)
                    badge_y1 = min(h - 42, y2 + 4)
                    badge_y2 = badge_y1 + 18
                    badge_x2 = min(w - 1, x1 + htw + 12)

                    cv2.rectangle(canvas, (x1, badge_y1), (badge_x2, badge_y2), badge_bg, -1)
                    cv2.rectangle(canvas, (x1, badge_y1), (badge_x2, badge_y2), badge_border, 1)
                    cv2.putText(canvas, badge_txt, (x1 + 6, badge_y1 + 13), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (255, 255, 255), 1, cv2.LINE_AA)

                    # Sub-badge: Mastitis & Milk Yield HUD (If layer_mastitis is enabled)
                    if getattr(config, "layer_mastitis", True):
                        milk_val = float(h_sum.get("est_milk_yield_liters", 28.5))
                        mastitis_st = h_sum.get("mastitis_status", "healthy")
                        if mastitis_st == "mastitis":
                            m_bg = (20, 20, 160)
                            m_border = (50, 50, 255)
                            m_txt = f"WARN VIEM VU | Sua: {milk_val:.1f}L/d (-40%)"
                        else:
                            m_bg = (30, 50, 20)
                            m_border = (80, 220, 100)
                            m_txt = f"MILK: {milk_val:.1f}L/d | Vu: Khoe manh"

                        (mtw, mth), _ = cv2.getTextSize(m_txt, cv2.FONT_HERSHEY_SIMPLEX, 0.35, 1)
                        m_y1 = badge_y2 + 2
                        m_y2 = m_y1 + 16
                        m_x2 = min(w - 1, x1 + mtw + 10)
                        if m_y2 < h:
                            cv2.rectangle(canvas, (x1, m_y1), (m_x2, m_y2), m_bg, -1)
                            cv2.rectangle(canvas, (x1, m_y1), (m_x2, m_y2), m_border, 1)
                            cv2.putText(canvas, m_txt, (x1 + 5, m_y1 + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (255, 255, 255), 1, cv2.LINE_AA)

                # Realtime Behavior & Posture HUD Badge (Active when layer_behavior is ON and layer_health is OFF)
                elif is_behavior_mode and h_sum is not None:
                    beh_code = h_sum.get("behavior_code", "standing")
                    dwell_dict = h_sum.get("dwell_sec", {}) if isinstance(h_sum.get("dwell_sec"), dict) else {}
                    sec_spent = int(dwell_dict.get(beh_code, 0.0))
                    sec_str = f" ({sec_spent}s)" if sec_spent > 0 else ""

                    if beh_code == "feeding":
                        b_bg = (10, 110, 140)   # Gold / Amber
                        b_border = (0, 215, 255)
                        b_txt = f"AN CO / MANG{sec_str}"
                    elif beh_code == "lying":
                        is_long = h_sum.get("health_status") == "ALERT_LETHARGY_LYING"
                        b_bg = (120, 40, 20) if is_long else (90, 40, 60)
                        b_border = (0, 165, 255) if is_long else (200, 100, 160)
                        b_txt = f"NAM QUA LAU{sec_str}" if is_long else f"DANG NAM{sec_str}"
                    elif beh_code == "walking":
                        b_bg = (40, 80, 20)
                        b_border = (0, 242, 254)
                        b_txt = f"DI LAI{sec_str}"
                    else:
                        b_bg = (12, 65, 25)
                        b_border = (50, 255, 120)
                        b_txt = f"DANG DUNG{sec_str}"

                    (bt_w, bt_h), _ = cv2.getTextSize(b_txt, cv2.FONT_HERSHEY_SIMPLEX, 0.38, 1)
                    b_y1 = min(h - 42, y2 + 4)
                    b_y2 = b_y1 + 18
                    b_x2 = min(w - 1, x1 + bt_w + 14)

                    cv2.rectangle(canvas, (x1, b_y1), (b_x2, b_y2), b_bg, -1)
                    cv2.rectangle(canvas, (x1, b_y1), (b_x2, b_y2), b_border, 1)
                    cv2.putText(canvas, b_txt, (x1 + 6, b_y1 + 13), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (255, 255, 255), 1, cv2.LINE_AA)

                    # Sub-badge: Mastitis & Milk Yield HUD (If layer_mastitis is enabled)
                    if getattr(config, "layer_mastitis", True):
                        milk_val = float(h_sum.get("est_milk_yield_liters", 28.5))
                        mastitis_st = h_sum.get("mastitis_status", "healthy")
                        if mastitis_st == "mastitis":
                            m_bg = (20, 20, 160)
                            m_border = (50, 50, 255)
                            m_txt = f"WARN VIEM VU | Sua: {milk_val:.1f}L/d (-40%)"
                        else:
                            m_bg = (30, 50, 20)
                            m_border = (80, 220, 100)
                            m_txt = f"MILK: {milk_val:.1f}L/d | Vu: Khoe manh"

                        (mtw, mth), _ = cv2.getTextSize(m_txt, cv2.FONT_HERSHEY_SIMPLEX, 0.35, 1)
                        m_y1 = b_y2 + 2
                        m_y2 = m_y1 + 16
                        m_x2 = min(w - 1, x1 + mtw + 10)
                        if m_y2 < h:
                            cv2.rectangle(canvas, (x1, m_y1), (m_x2, m_y2), m_bg, -1)
                            cv2.rectangle(canvas, (x1, m_y1), (m_x2, m_y2), m_border, 1)
                            cv2.putText(canvas, m_txt, (x1 + 5, m_y1 + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (255, 255, 255), 1, cv2.LINE_AA)

        # 5. LAYER 5 (NEW): COW EAR TAG DETECTION BOXES & HUD BADGES
        if getattr(config, "layer_eartag", True) and eartags:
            for tag_info in eartags:
                t_box = tag_info.get("box") if isinstance(tag_info, dict) else tag_info
                if t_box is None:
                    continue
                t_conf = float(tag_info.get("conf", 0.0)) if isinstance(tag_info, dict) else 0.85
                tag_cow_id = tag_info.get("cow_id") if isinstance(tag_info, dict) else None
                if focus_id is not None and tag_cow_id is not None and tag_cow_id != focus_id:
                    continue

                tx1, ty1, tx2, ty2 = map(int, t_box)
                tx1 = max(0, min(w - 1, tx1))
                ty1 = max(0, min(h - 1, ty1))
                tx2 = max(0, min(w - 1, tx2))
                ty2 = max(0, min(h - 1, ty2))

                if tx2 <= tx1 or ty2 <= ty1:
                    continue

                # Vibrant Gold / Amber Tag Box (BGR: 0, 215, 255)
                tag_color = (0, 230, 255)
                tag_bg = (10, 20, 35)

                # 🏷️ Check if ear tag ID was successfully recognized by OCR
                tag_text = str(tag_info.get("tag_text", "")).strip() if isinstance(tag_info, dict) else ""
                ocr_conf = float(tag_info.get("ocr_conf", 0.0)) if isinstance(tag_info, dict) else 0.0
                is_locked = bool(tag_info.get("is_locked", False)) if isinstance(tag_info, dict) else False

                if is_locked and tag_text:
                    tag_color = (0, 242, 254)  # Cyan/Gold for locked verified ear tags
                    tag_bg = (10, 30, 25)
                elif tag_text:
                    tag_color = (0, 230, 255)
                    tag_bg = (10, 20, 35)
                else:
                    tag_color = (0, 180, 240)
                    tag_bg = (15, 20, 30)

                # High-contrast border with outer dark outline
                cv2.rectangle(canvas, (tx1 - 1, ty1 - 1), (tx2 + 1, ty2 + 1), (0, 0, 0), 1, cv2.LINE_AA)
                cv2.rectangle(canvas, (tx1, ty1), (tx2, ty2), tag_color, 2, cv2.LINE_AA)

                # Tag badge label: Show actual recognized number
                if tag_text:
                    conf_str = f" {ocr_conf:.0%}" if ocr_conf > 0 else ""
                    lock_str = " 🔒" if is_locked else ""
                    tag_label = f"TAG #{tag_text}{conf_str}{lock_str}"
                    font_scale = 0.38
                else:
                    tag_label = f"TAG {t_conf:.0%}" if t_conf > 0 else "TAG"
                    font_scale = 0.34

                (ttw, tth), _ = cv2.getTextSize(tag_label, cv2.FONT_HERSHEY_SIMPLEX, font_scale, 1)
                tb_y1 = max(0, ty1 - 18)
                tb_y2 = tb_y1 + 16
                tb_x2 = min(w - 1, tx1 + ttw + (16 if tag_text else 10))

                cv2.rectangle(canvas, (tx1, tb_y1), (tb_x2, tb_y2), tag_bg, -1)
                cv2.rectangle(canvas, (tx1, tb_y1), (tb_x2, tb_y2), tag_color, 1)

                # If OCR read succeeded, render glowing status indicator + text
                if tag_text:
                    dot_color = (50, 255, 120) if is_locked else (0, 230, 255)
                    cv2.circle(canvas, (tx1 + 6, tb_y1 + 8), 3, dot_color, -1, cv2.LINE_AA)
                    cv2.putText(canvas, tag_label, (tx1 + 13, tb_y1 + 12), cv2.FONT_HERSHEY_SIMPLEX, font_scale, (255, 255, 255), 1, cv2.LINE_AA)
                else:
                    cv2.putText(canvas, tag_label, (tx1 + 5, tb_y1 + 12), cv2.FONT_HERSHEY_SIMPLEX, font_scale, (240, 240, 240), 1, cv2.LINE_AA)

        return canvas

    def render(
        self,
        frame: np.ndarray,
        config: LiveConfig,
        boxes: np.ndarray,
        confs: np.ndarray,
        clses: np.ndarray | None = None,
        track_ids: np.ndarray | None = None,
        kpts: np.ndarray | None = None,
        masks: list | None = None,
        health_summaries: list[dict] | None = None,
        eartags: list | None = None,
    ) -> np.ndarray:
        """Renders video in Overlay, Split-Screen (Video + Black Screen 1:1), or Pure Black Canvas mode with Health Diagnostics."""
        h, w = frame.shape[:2]
        current_count = len(boxes)
        config.current_cow_count = current_count

        # Stable Herd Size Estimation:
        # Instead of accumulating track IDs indefinitely (which causes false counts up to 100+),
        # estimate confirmed herd size based on maximum sustained concurrent cow detections.
        if current_count > 0:
            self._count_history.append(current_count)
            if len(self._count_history) > 30:
                self._count_history.pop(0)

            for cand in range(current_count, self.confirmed_herd_size, -1):
                sustained = sum(1 for c in self._count_history if c >= cand)
                req_frames = min(len(self._count_history), self._confirm_window_size)
                if sustained >= req_frames:
                    self.confirmed_herd_size = max(self.confirmed_herd_size, cand)
                    break
            if self.confirmed_herd_size == 0:
                self.confirmed_herd_size = current_count

        config.total_unique_cows = max(current_count, self.confirmed_herd_size)

        view_mode = getattr(config, "view_mode", "overlay")

        # =========================================================================
        # OPTION 1: CHẾ ĐỘ 1 - VẼ TRỰC TIẾP LÊN VIDEO (OVERLAY)
        # =========================================================================
        if view_mode == "overlay":
            annotated = frame.copy()
            annotated = self._render_ai_elements(annotated, config, boxes, confs, clses, track_ids, kpts, masks, health_summaries=health_summaries, eartags=eartags, on_black_bg=False)
            self._draw_hud_banners(annotated, config, current_count, w, health_summaries=health_summaries)
            return annotated

        # =========================================================================
        # OPTION 2: CHẾ ĐỘ 2 - SONG SONG 1:1 (TRÁI: VIDEO GỐC | PHẢI: MÀN HÌNH ĐEN AI)
        # =========================================================================
        elif view_mode == "split_screen":
            # Left: Clean Raw Camera Feed
            left_view = frame.copy()
            cv2.rectangle(left_view, (10, 10), (220, 42), (10, 15, 25), -1)
            cv2.rectangle(left_view, (10, 10), (220, 42), (0, 242, 254), 1)
            cv2.putText(left_view, "📹 CAMERA GOC (RAW)", (18, 32), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (0, 242, 254), 1, cv2.LINE_AA)

            # Right: Black Canvas 1:1
            black_view = np.full_like(frame, (14, 10, 8), dtype=np.uint8)  # Sleek studio dark
            black_view = self._render_ai_elements(black_view, config, boxes, confs, clses, track_ids, kpts, masks, health_summaries=health_summaries, eartags=eartags, on_black_bg=True)
            
            cv2.rectangle(black_view, (10, 10), (330, 42), (10, 15, 25), -1)
            cv2.rectangle(black_view, (10, 10), (330, 42), (50, 255, 120), 1)
            cv2.putText(black_view, "🦴 AI HEALTH & POSE (1:1)", (18, 32), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (50, 255, 120), 1, cv2.LINE_AA)

            # Combine Side-by-Side horizontally (1:1 exact ratio)
            combined = np.hstack([left_view, black_view])
            total_w = w * 2

            # Tech Divider Line in center
            cv2.line(combined, (w, 0), (w, h), (0, 242, 254), 2, cv2.LINE_AA)

            # Top HUD & Cow Counter Card on combined frame
            self._draw_hud_banners(combined, config, current_count, total_w, health_summaries=health_summaries)
            return combined

        # =========================================================================
        # OPTION 3: TOÀN MÀN HÌNH ĐEN 1:1 (BLACK CANVAS ONLY)
        # =========================================================================
        else:
            black_canvas = np.full_like(frame, (14, 10, 8), dtype=np.uint8)
            black_canvas = self._render_ai_elements(black_canvas, config, boxes, confs, clses, track_ids, kpts, masks, health_summaries=health_summaries, eartags=eartags, on_black_bg=True)
            self._draw_hud_banners(black_canvas, config, current_count, w, health_summaries=health_summaries)
            return black_canvas

    def render_depth(
        self,
        depth_frame: np.ndarray,
        raw_frame: np.ndarray,
        config: LiveConfig
    ) -> np.ndarray:
        """Renders the depth estimation output with full HUD overlay, supporting side-by-side or fullscreen."""
        h, w = raw_frame.shape[:2]
        if depth_frame.shape[:2] != (h, w):
            depth_frame = cv2.resize(depth_frame, (w, h), interpolation=cv2.INTER_LINEAR)

        view_mode = getattr(config, "view_mode", "overlay")
        if view_mode == "split_screen":
            left_view = raw_frame.copy()
            cv2.rectangle(left_view, (10, 10), (220, 42), (10, 15, 25), -1)
            cv2.rectangle(left_view, (10, 10), (220, 42), (0, 242, 254), 1)
            cv2.putText(left_view, "📹 CAMERA GOC (RAW)", (18, 32), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (0, 242, 254), 1, cv2.LINE_AA)

            right_view = depth_frame.copy()
            cv2.rectangle(right_view, (10, 10), (330, 42), (10, 15, 25), -1)
            cv2.rectangle(right_view, (10, 10), (330, 42), (0, 242, 254), 1)
            cv2.putText(right_view, "🌊 YOLO26 DEPTH MAP (3D)", (18, 32), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (0, 242, 254), 1, cv2.LINE_AA)

            combined = np.hstack([left_view, right_view])
            cv2.line(combined, (w, 0), (w, h), (0, 242, 254), 2, cv2.LINE_AA)
            self._draw_hud_banners(combined, config, 0, w * 2)
            return combined
        else:
            annotated = depth_frame.copy()
            self._draw_hud_banners(annotated, config, 0, w)
            return annotated

    def _draw_hud_banners(self, canvas: np.ndarray, config: LiveConfig, current_count: int, width: int, health_summaries: list[dict] | None = None):
        """Renders the top info HUD, cow counter card, and farm health status summary."""
        # Suppress in-video banners by default so video canvas is clean and cows aren't obscured
        if not getattr(config, "show_hud_banner", False):
            return

        view_tag = "OVERLAY" if config.view_mode == "overlay" else ("SPLIT 1:1" if config.view_mode == "split_screen" else "BLACK CANVAS")
        mode_tag = "[4-IN-1 HYBRID]" if config.mode == "all_in_one" else ("[POSE]" if config.mode == "pose" else ("[DETECT]" if config.mode == "detect" else ("[SEGMENT]" if config.mode == "seg" else "[DEPTH 3D]")))
        m_name_clean = config.model_name.replace("🌟", "").replace("🦴", "").replace("🎯", "").replace("🔮", "").replace("🌊", "").replace("👑", "").split("(")[0].strip()
        filter_status = "ON" if config.enable_anti_duplicate else "OFF"
        
        focus_id = getattr(config, "focused_cow_id", None)
        focus_tag = f" | 🎯 FOCUS COW #{focus_id}" if focus_id is not None else ""
        spd_val = getattr(config, "playback_speed", 1.0)
        spd_tag = f" | ⚡ SPEED: {spd_val:.2f}x" if spd_val != 1.0 else ""
        top_banner = f"VIEW: {view_tag} | {mode_tag} | {m_name_clean} | FPS: {config.current_fps:.1f}{spd_tag} | NMS: {filter_status}{focus_tag}"
        b_len = len(top_banner) * 9 + 18
        
        # Center or right aligned banner
        b_x = max(240, (width - b_len) // 2)
        cv2.rectangle(canvas, (b_x, 10), (b_x + b_len, 40), (10, 15, 25) if focus_id is None else (25, 20, 10), -1)
        cv2.rectangle(canvas, (b_x, 10), (b_x + b_len, 40), (0, 242, 254) if focus_id is None else (0, 215, 255), 1 if focus_id is None else 2)
        cv2.putText(canvas, top_banner, (b_x + 8, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (0, 255, 255) if focus_id is None else (0, 242, 254), 1, cv2.LINE_AA)

        # Cow Counter Card (Top-Right)
        c_card_w = 260
        c_card_h = 88 if health_summaries else 72
        c_card_x1 = max(10, width - c_card_w - 12)
        c_card_y1 = 10

        cv2.rectangle(canvas, (c_card_x1, c_card_y1), (c_card_x1 + c_card_w, c_card_y1 + c_card_h), (12, 18, 30), -1)
        cv2.rectangle(canvas, (c_card_x1, c_card_y1), (c_card_x1 + c_card_w, c_card_y1 + c_card_h), (50, 255, 120), 2)

        cv2.putText(canvas, "COW MONITORING AI", (c_card_x1 + 10, c_card_y1 + 20), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (0, 242, 254), 1, cv2.LINE_AA)
        cv2.putText(canvas, f"In Frame: {current_count} cows", (c_card_x1 + 10, c_card_y1 + 43), cv2.FONT_HERSHEY_SIMPLEX, 0.54, (50, 255, 120), 2, cv2.LINE_AA)
        cv2.putText(canvas, f"Herd Size: {config.total_unique_cows} cows", (c_card_x1 + 10, c_card_y1 + 62), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (0, 242, 254), 1, cv2.LINE_AA)

        if health_summaries:
            healthy_c = sum(1 for h in health_summaries if h.get("health_status") == "HEALTHY")
            warn_c = sum(1 for h in health_summaries if "WARN" in h.get("health_status", ""))
            alert_c = sum(1 for h in health_summaries if "ALERT" in h.get("health_status", ""))
            h_stat_str = f"Health: {healthy_c} Normal | {warn_c} Warn | {alert_c} Alert"
            cv2.putText(canvas, h_stat_str, (c_card_x1 + 10, c_card_y1 + 80), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (0, 242, 254) if alert_c == 0 else (50, 50, 255), 1, cv2.LINE_AA)

