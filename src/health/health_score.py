"""Compute composite health score per cow from multiple signals.

Combines lameness score, activity anomalies, feeding patterns, and visual
indicators into a single health index (0-100, where 100 = fully healthy).
"""

from __future__ import annotations
from dataclasses import dataclass


@dataclass
class HealthScore:
    cow_id: str
    score: float  # 0-100
    components: dict[str, float]
    risk_level: str  # 'healthy', 'monitor', 'check_required', 'urgent'
    contributing_signals: list[str]


class HealthScoreCalculator:
    WEIGHTS = {
        'lameness': 0.30,
        'feeding': 0.25,
        'activity': 0.20,
        'lying': 0.15,
        'visual': 0.10,
    }

    def compute(self, cow_id: str, components: dict[str, float]) -> HealthScore:
        weighted_sum = sum(
            components.get(k, 100.0) * w
            for k, w in self.WEIGHTS.items()
        )
        score = max(0.0, min(100.0, weighted_sum))
        if score >= 80: risk = 'healthy'
        elif score >= 60: risk = 'monitor'
        elif score >= 40: risk = 'check_required'
        else: risk = 'urgent'
        contributing = [k for k, v in components.items() if v < 70]
        return HealthScore(cow_id=cow_id, score=round(score, 1),
                           components=components, risk_level=risk,
                           contributing_signals=contributing)

