"""Classify lameness severity from gait kinematics and keypoint features.

Supports the official 4-level Bovine Mobility Scoring System (Score 0 to 3):
- Điểm 0 (Màu Xanh): Bình thường (Normal)
- Điểm 1 (Màu Vàng): Khập khiễng nhẹ (Walks unevenly)
- Điểm 2 (Màu Cam): Què rõ rệt (Lame)
- Điểm 3 (Màu Đỏ): Què rất nặng (Very lame)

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
    locomotion_score: int  # 0 to 3 (Official Mobility Standard)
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
        0: ("normal", "🟢 Điểm 0: Bình thường (Normal)", "Không cần can thiệp, theo dõi định kỳ."),
        1: ("mild", "🟡 Điểm 1: Khập khiễng nhẹ (Walks unevenly)", "Ghi lại số tai/số hiệu bò, theo dõi sát và kiểm tra móng."),
        2: ("lame", "🟠 Điểm 2: Què rõ rệt (Lame)", "Bắt buộc tách đàn kiểm tra và điều trị trong vòng 24 giờ."),
        3: ("very_lame", "🔴 Điểm 3: Què rất nặng (Very lame)", "Can thiệp khẩn cấp ngay lập tức (gọi bác sĩ thú y), giữ bò ở gần chuồng/khu vắt sữa, không bắt đi xa."),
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
        """Evaluates 4-level bovine mobility score (0-3) from kinematic gait parameters."""
        score = 0
        conf = 0.88

        if posture == "walking":
            # SCORE 3: Què rất nặng (Very Lame - AHDB Score 3)
            # Lưng gù rất nặng (<=138°) ĐỒNG THỜI bất đối xứng sải bước nặng (>=0.30)
            # HOẶC bất đối xứng sải bước cực đoan (>=0.38)
            # HOẶC lưng biến dạng cực đoan (<128°)
            if (back_arch_angle <= 138.0 and step_asymmetry >= 0.30) or step_asymmetry >= 0.38 or back_arch_angle < 128.0:
                score = 3
                conf = 0.92
            # SCORE 2: Què rõ rệt (Lame / Clinical Lameness - AHDB Score 2)
            # Lưng gù rõ (<=148°) ĐỒNG THỜI sải bước ngắn/lệch rõ rệt (>=0.20)
            # HOẶC bất đối xứng sải bước rõ ràng (>=0.28)
            # HOẶC lưng gù sâu kèm lệch bước (back_arch_angle < 142.0 and step_asymmetry >= 0.16)
            elif (back_arch_angle <= 148.0 and step_asymmetry >= 0.20) or step_asymmetry >= 0.28 or (back_arch_angle < 142.0 and step_asymmetry >= 0.16):
                score = 2
                conf = 0.88
            # SCORE 1: Khuyết tật nhẹ / Khập khiễng nhẹ (Mildly Lame - AHDB Score 1)
            # Lưng hơi cong nhẹ khi đi (144° <= back_arch_angle <= 156° kèm lệch bước >=0.12)
            # HOẶC sải bước hơi không đều (0.16 <= step_asymmetry < 0.28)
            # HOẶC lưng hơi gù nhẹ (< 148.0) nhưng không có lệch bước nặng
            elif (back_arch_angle <= 156.0 and step_asymmetry >= 0.12) or (0.16 <= step_asymmetry < 0.28) or (back_arch_angle < 148.0):
                score = 1
                conf = 0.85
            # SCORE 0: Bình thường / Khỏe mạnh (Sound / Normal Mobility - AHDB Score 0)
            # Lưng phẳng (back_arch_angle > 150°), sải bước cân đối (step_asymmetry < 0.16)
            else:
                score = 0
                conf = 0.95

        elif posture == "standing":
            # Bò đứng yên: Bò bình thường khi đứng có thể hơi thả lỏng cổ (146°-165°)
            # Chỉ coi là què khi đứng nếu lưng gù cực kỳ biến dạng
            if back_arch_angle < 132.0:
                score = 3
                conf = 0.88
            elif back_arch_angle < 140.0:
                score = 2
                conf = 0.82
            elif back_arch_angle < 148.0:
                score = 1
                conf = 0.80
            else:
                score = 0
                conf = 0.95

        elif posture == "lying":
            score = 0
            conf = 0.70

        label, vi_label, rec = self.LOCOMOTION_LABELS.get(score, self.LOCOMOTION_LABELS[0])
        norm_score = score / 3.0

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
