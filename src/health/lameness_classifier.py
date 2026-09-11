"""Classify lameness severity from gait kinematics and keypoint features.

Supports the international 5-point Sprecher Locomotion Scoring system:
- Score 1: Normal (Flat back standing & walking, symmetric gait)
- Score 2: Mildly Lame (Flat back standing, slightly arched walking)
- Score 3: Moderately Lame (Arched back standing & walking, short strides)
- Score 4: Lame (Obvious arch, limping, reluctant to bear weight on limb)
- Score 5: Severely Lame (Extreme pain, refusing to bear weight, severe distress)

IMPORTANT: All predictions carry a 'clinically_validated=False' flag to indicate
they are computer-vision risk indicators and require on-farm veterinary verification.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional

import numpy as np


@dataclass
class LamenessPrediction:
    track_id: int
    locomotion_score: int  # 1 to 5 (Sprecher Scale)
    label: str  # 'normal', 'mild', 'moderate', 'severe', 'extreme'
    vietnamese_label: str
    score_normalized: float  # 0.0 (healthy) to 1.0 (most severe)
    confidence: float
    back_arch_angle: float
    step_asymmetry: float
    recommendation: str
    clinically_validated: bool = False  # Always False until confirmed by veterinarian


class LamenessClassifier:
    """Classifies locomotion score (1-5) and lameness risk."""

    LOCOMOTION_LABELS = {
        1: ("normal", "🟢 Bình thường (Dáng đi chuẩn)", "Khỏe mạnh, di chuyển đều đặn"),
        2: ("mild", "🟡 Nghi ngờ què nhẹ (Lưng hơi cong)", "Theo dõi dáng đi và bề mặt nền chuồng trong 24h"),
        3: ("moderate", "🟠 Què vừa (Lưng cong, bước chân ngắn)", "Kiểm tra móng và khớp; bổ sung đệm lót"),
        4: ("severe", "🔴 Què nặng (Đi cà nhắc rõ rệt)", "Cần bác sĩ thú y gọt móng/điều trị giảm đau ngay"),
        5: ("extreme", "⛔ Rất nặng (Không thể tì chân/Nằm liệt)", "Can thiệp khẩn cấp; cách ly ô chuồng bệnh"),
    }

    def __init__(self, model_path: Optional[str | Path] = None) -> None:
        self.model_path = Path(model_path) if model_path else None
        self._baseline_model: Optional[dict[str, Any]] = None
        if self.model_path and self.model_path.exists():
            try:
                self._baseline_model = json.loads(self.model_path.read_text(encoding="utf-8"))
            except Exception:
                self._baseline_model = None

    def evaluate_biomechanics(
        self,
        back_arch_angle: float,
        step_asymmetry: float,
        posture: str = "walking",
        arch_height: float = 0.0,
        velocity: float = 1.5,
        track_id: int = 0,
    ) -> LamenessPrediction:
        """Evaluates lameness locomotion score (1-5) from kinematic gait parameters."""
        score = 1
        conf = 0.85

        if posture == "walking":
            if back_arch_angle < 145.0 or (step_asymmetry > 0.48 and arch_height > 15.0):
                score = 5 if back_arch_angle < 138.0 else 4
                conf = 0.90
            elif back_arch_angle < 155.0 or step_asymmetry > 0.38 or arch_height > 10.0:
                score = 3
                conf = 0.85
            elif back_arch_angle < 165.0 or step_asymmetry > 0.25:
                score = 2
                conf = 0.80
            else:
                score = 1
                conf = 0.92

        elif posture == "standing":
            if back_arch_angle < 142.0 and arch_height > 16.0:
                score = 4
                conf = 0.80
            elif back_arch_angle < 152.0 and arch_height > 10.0:
                score = 3
                conf = 0.75
            else:
                score = 1
                conf = 0.88

        elif posture == "lying":
            score = 1
            conf = 0.60

        label, vi_label, rec = self.LOCOMOTION_LABELS[score]
        norm_score = (score - 1) / 4.0

        return LamenessPrediction(
            track_id=track_id,
            locomotion_score=score,
            label=label,
            vietnamese_label=vi_label,
            score_normalized=round(norm_score, 2),
            confidence=round(conf, 2),
            back_arch_angle=round(back_arch_angle, 1),
            step_asymmetry=round(step_asymmetry, 2),
            recommendation=rec,
            clinically_validated=False,
        )

    def predict(self, features: np.ndarray, track_id: int = 0) -> LamenessPrediction:
        """Fallback prediction from raw feature vector or baseline model."""
        if features is None or len(features) < 2:
            return self.evaluate_biomechanics(176.0, 0.05, track_id=track_id)

        if len(features) >= 5:
            step_sym = float(features[1]) if len(features) > 1 else 0.05
            back_angle = float(features[4]) if len(features) > 4 else 175.0
            return self.evaluate_biomechanics(back_angle, step_sym, track_id=track_id)

        return self.evaluate_biomechanics(176.0, 0.05, track_id=track_id)
