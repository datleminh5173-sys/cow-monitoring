"""Kinematics & Biomechanics Analytics Engine for Cow Pose Estimation.

Computes:
- Leg joint angles (Root -> Knee -> Hoof) for all 4 limbs
- Spine curvature & back arch index (Neck -> Spine -> Coccyx)
- Automated Lameness Scoring (Scale 1 to 5) based on gait symmetry & back arch
- Posture & activity dwell time (Lying down, Standing, Walking, Feeding)
"""

from __future__ import annotations

import math
import time
from collections import deque
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple, Any

import numpy as np


def compute_angle_2d(p1: Tuple[float, float], p2: Tuple[float, float], p3: Tuple[float, float]) -> float:
    """Computes angle in degrees at vertex p2 between rays p2->p1 and p2->p3."""
    v1 = (p1[0] - p2[0], p1[1] - p2[1])
    v2 = (p3[0] - p2[0], p3[1] - p2[1])
    dot = v1[0] * v2[0] + v1[1] * v2[1]
    mag1 = math.hypot(v1[0], v1[1])
    mag2 = math.hypot(v2[0], v2[1])
    if mag1 * mag2 == 0:
        return 0.0
    cosine = max(-1.0, min(1.0, dot / (mag1 * mag2)))
    return math.degrees(math.acos(cosine))


@dataclass
class CowBiomechanics:
    track_id: int
    posture: str = "standing" # standing, lying, walking, feeding
    lameness_score: int = 1   # 1: Normal, 2: Mild, 3: Moderate, 4: Severe, 5: Extreme
    lameness_label: str = "Normal (Good Gait)"
    spine_arch_angle: float = 180.0
    rf_knee_angle: float = 160.0
    lf_knee_angle: float = 160.0
    rh_knee_angle: float = 150.0
    lh_knee_angle: float = 150.0
    gait_asymmetry_pct: float = 0.0
    speed_px_per_sec: float = 0.0
    dwell_time_sec: Dict[str, float] = field(default_factory=lambda: {
        "standing": 0.0, "lying": 0.0, "walking": 0.0, "feeding": 0.0
    })
    last_updated: float = field(default_factory=time.time)
    angle_history: deque = field(default_factory=lambda: deque(maxlen=30))


class KinematicsEngine:
    """Realtime biomechanics analyzer tracking limb flexion, spine curvature, and lameness."""

    def __init__(self):
        self.cows: Dict[int, CowBiomechanics] = {}
        self._last_positions: Dict[int, Tuple[float, float, float]] = {} # id -> (cx, cy, timestamp)

    def reset(self) -> None:
        self.cows.clear()
        self._last_positions.clear()

    def update(self, tracks: List[Any], frame_time: Optional[float] = None) -> Dict[int, CowBiomechanics]:
        now = frame_time or time.time()
        active_ids = set()

        for track in tracks:
            track_id = getattr(track, "track_id", None)
            if track_id is None:
                track_id = getattr(track, "id", None)
            if track_id is None:
                continue
            active_ids.add(track_id)

            kpts = getattr(track, "smoothed_kpts", None)
            if kpts is None:
                kpts = getattr(track, "kpts", None)
            if kpts is None or len(kpts) < 16:
                continue

            if track_id not in self.cows:
                self.cows[track_id] = CowBiomechanics(track_id=track_id)
            bio = self.cows[track_id]
            dt = max(0.01, now - bio.last_updated)
            bio.last_updated = now

            # 1. Compute Knee / Hock Angles
            # 16-kpt layout:
            # 0: head_top, 1: neck, 2: spine, 9: coccyx
            # 3,4,5: right_front (root, knee, hoof)
            # 6,7,8: left_front (root, knee, hoof)
            # 10,11,12: right_hind (root, knee, hoof)
            # 13,14,15: left_hind (root, knee, hoof)

            def get_pt(idx: int) -> Tuple[float, float, float]:
                pt = kpts[idx]
                return float(pt[0]), float(pt[1]), float(pt[2]) if len(pt) > 2 else 1.0

            # Front Right
            p3, p4, p5 = get_pt(3), get_pt(4), get_pt(5)
            if p3[2] > 0.25 and p4[2] > 0.25 and p5[2] > 0.25:
                bio.rf_knee_angle = compute_angle_2d((p3[0], p3[1]), (p4[0], p4[1]), (p5[0], p5[1]))

            # Front Left
            p6, p7, p8 = get_pt(6), get_pt(7), get_pt(8)
            if p6[2] > 0.25 and p7[2] > 0.25 and p8[2] > 0.25:
                bio.lf_knee_angle = compute_angle_2d((p6[0], p6[1]), (p7[0], p7[1]), (p8[0], p8[1]))

            # Hind Right
            p10, p11, p12 = get_pt(10), get_pt(11), get_pt(12)
            if p10[2] > 0.25 and p11[2] > 0.25 and p12[2] > 0.25:
                bio.rh_knee_angle = compute_angle_2d((p10[0], p10[1]), (p11[0], p11[1]), (p12[0], p12[1]))

            # Hind Left
            p13, p14, p15 = get_pt(13), get_pt(14), get_pt(15)
            if p13[2] > 0.25 and p14[2] > 0.25 and p15[2] > 0.25:
                bio.lh_knee_angle = compute_angle_2d((p13[0], p13[1]), (p14[0], p14[1]), (p15[0], p15[1]))

            # 2. Compute Spine Arch Angle (Neck -> Spine -> Coccyx)
            p0, p1, p2, p9 = get_pt(0), get_pt(1), get_pt(2), get_pt(9)
            if p1[2] > 0.25 and p2[2] > 0.25 and p9[2] > 0.25:
                bio.spine_arch_angle = compute_angle_2d((p1[0], p1[1]), (p2[0], p2[1]), (p9[0], p9[1]))

            # 3. Calculate Speed & Movement
            bbox = getattr(track, "box", None)
            if bbox is None:
                bbox = getattr(track, "bbox", None)
            if bbox is not None:
                if len(bbox) == 4:
                    cx, cy = (float(bbox[0]) + float(bbox[2])) / 2.0, (float(bbox[1]) + float(bbox[3])) / 2.0
                else:
                    cx, cy = float(bbox[0]), float(bbox[1])

                if track_id in self._last_positions:
                    prev_x, prev_y, prev_t = self._last_positions[track_id]
                    dist_px = math.hypot(cx - prev_x, cy - prev_y)
                    bio.speed_px_per_sec = dist_px / max(0.01, now - prev_t)
                self._last_positions[track_id] = (cx, cy, now)

            # 4. Determine Posture (Lying, Standing, Walking, Feeding)
            trk_beh = getattr(track, "behavior_code", None)
            if trk_beh in ("lying", "standing", "walking", "feeding"):
                bio.posture = trk_beh
            elif p2[2] > 0.25 and (p5[2] > 0.25 or p8[2] > 0.25 or p12[2] > 0.25 or p15[2] > 0.25):
                visible_hoof_ys = [p[1] for p in (p5, p8, p12, p15) if p[2] > 0.25]
                avg_hoof_y = sum(visible_hoof_ys) / len(visible_hoof_ys) if visible_hoof_ys else p2[1] + 100
                body_height = avg_hoof_y - p2[1]
                if body_height < 75.0: # Cow is lying down
                    bio.posture = "lying"
                else:
                    # Tiêu chuẩn Thú y cho hành vi Ăn cỏ: Mõm/đầu chạm sâu xuống mặt cỏ (ngang hoặc thấp hơn đầu gối trước)
                    front_knees_y = [p[1] for p in (p4, p7) if p[2] > 0.20]
                    min_knee_y = min(front_knees_y) if front_knees_y else (p2[1] + body_height * 0.68)
                    is_grazing = (
                        p0[2] > 0.20 and p2[2] > 0.20 and
                        (p0[1] >= min_knee_y - body_height * 0.03) and ((p0[1] - p2[1]) >= body_height * 0.15) and
                        bio.speed_px_per_sec < 70.0
                    )
                    if is_grazing:
                        bio.posture = "feeding"
                    elif bio.speed_px_per_sec > 45.0:
                        bio.posture = "walking"
                    else:
                        bio.posture = "standing"
            else:
                bio.posture = "walking" if bio.speed_px_per_sec > 45.0 else "standing"

            bio.dwell_time_sec[bio.posture] = bio.dwell_time_sec.get(bio.posture, 0.0) + dt

            # 5. Evaluate 4-Level Mobility Score (DairyCo / AHDB Standard 0..3)
            hind_diff = abs(bio.rh_knee_angle - bio.lh_knee_angle)
            front_diff = abs(bio.rf_knee_angle - bio.lf_knee_angle)
            bio.gait_asymmetry_pct = max(0.0, min(100.0, (hind_diff / max(1.0, bio.rh_knee_angle)) * 100.0))

            track_loco = getattr(track, "locomotion_score", None)
            track_label = getattr(track, "locomotion_label", None)
            if track_loco is not None:
                bio.lameness_score = int(track_loco)
                bio.lameness_label = str(track_label) if track_label else f"Score {track_loco}"
            elif bio.posture in ("standing", "walking"):
                if bio.spine_arch_angle < 136.0 or bio.gait_asymmetry_pct > 30.0:
                    bio.lameness_score = 3  # Score 3: Severely Impaired
                    bio.lameness_label = "Score 3: Què nặng (Severely Impaired)"
                elif bio.spine_arch_angle < 146.0 or bio.gait_asymmetry_pct > 20.0:
                    bio.lameness_score = 2  # Score 2: Impaired / Lame
                    bio.lameness_label = "Score 2: Què rõ (Lame)"
                elif (bio.posture == "walking" and bio.spine_arch_angle < 152.0) or bio.gait_asymmetry_pct > 12.0:
                    bio.lameness_score = 1  # Score 1: Imperfect / Early risk
                    bio.lameness_label = "Score 1: Chớm đau / Nghi ngờ (Imperfect)"
                else:
                    bio.lameness_score = 0  # Score 0: Good Mobility
                    bio.lameness_label = "Score 0: Khỏe mạnh (Good Mobility)"
            else:
                # When lying down, preserve previous standing score
                pass

            bio.angle_history.append({
                "t": now,
                "rf": round(bio.rf_knee_angle, 1),
                "lf": round(bio.lf_knee_angle, 1),
                "rh": round(bio.rh_knee_angle, 1),
                "lh": round(bio.lh_knee_angle, 1),
                "spine": round(bio.spine_arch_angle, 1),
                "score": bio.lameness_score,
            })

        # Purge inactive cows (> 30 seconds away)
        stale_ids = [cid for cid, b in self.cows.items() if now - b.last_updated > 30.0]
        for cid in stale_ids:
            del self.cows[cid]
            if cid in self._last_positions:
                del self._last_positions[cid]

        return self.cows

    def get_summary(self) -> Dict[str, Any]:
        """Returns herd health & biomechanics summary for Dashboard."""
        if not self.cows:
            return {
                "active_cows": 0,
                "healthy_cows": 0,
                "mild_lameness": 0,
                "moderate_lameness": 0,
                "severe_lameness": 0,
                "avg_spine_arch": 180.0,
                "cows": [],
            }

        scores = [c.lameness_score for c in self.cows.values()]
        return {
            "active_cows": len(self.cows),
            "healthy_cows": sum(1 for s in scores if s == 1),
            "mild_lameness": sum(1 for s in scores if s == 2),
            "moderate_lameness": sum(1 for s in scores if s == 3),
            "severe_lameness": sum(1 for s in scores if s >= 4),
            "avg_spine_arch": round(sum(c.spine_arch_angle for c in self.cows.values()) / len(self.cows), 1),
            "cows": [
                {
                    "track_id": c.track_id,
                    "posture": c.posture,
                    "score": c.lameness_score,
                    "label": c.lameness_label,
                    "spine_arch": round(c.spine_arch_angle, 1),
                    "rf_angle": round(c.rf_knee_angle, 1),
                    "lf_angle": round(c.lf_knee_angle, 1),
                    "rh_angle": round(c.rh_knee_angle, 1),
                    "lh_angle": round(c.lh_knee_angle, 1),
                    "asymmetry_pct": round(c.gait_asymmetry_pct, 1),
                    "dwell_sec": {k: round(v, 1) for k, v in c.dwell_time_sec.items()},
                }
                for c in sorted(self.cows.values(), key=lambda x: x.track_id)
            ],
        }
