"""Compute composite health score per cow from multiple signals.

Combines lameness locomotion score, activity dwell time, feeding patterns,
and environmental heat stress into a single clinical index (0-100, where 100 = fully healthy).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass
class HealthScore:
    cow_id: str
    score: float  # 0-100
    components: dict[str, float]
    risk_level: str  # 'healthy', 'monitor', 'check_required', 'urgent'
    contributing_signals: list[str]
    locomotion_score: int = 1


class HealthScoreCalculator:
    """Calculates weighted composite health index."""

    WEIGHTS = {
        "lameness": 0.35,  # Biomechanical gait & spine arch
        "feeding": 0.25,   # Feeding behavior & trough dwell time
        "activity": 0.20,  # Balanced mobility vs excessive lying
        "environment": 0.20, # Heat stress (THI)
    }

    def compute(
        self,
        cow_id: str | int,
        components: dict[str, float],
        locomotion_score: int = 1,
    ) -> HealthScore:
        """Computes composite health score from subcomponent indices (each 0-100)."""
        weighted_sum = sum(
            components.get(k, 100.0) * w for k, w in self.WEIGHTS.items()
        )
        score = max(0.0, min(100.0, weighted_sum))

        if score >= 85:
            risk = "healthy"
        elif score >= 68:
            risk = "monitor"
        elif score >= 45:
            risk = "check_required"
        else:
            risk = "urgent"

        contributing = [k for k, v in components.items() if v < 70]
        return HealthScore(
            cow_id=str(cow_id),
            score=round(score, 1),
            components={k: round(v, 1) for k, v in components.items()},
            risk_level=risk,
            contributing_signals=contributing,
            locomotion_score=locomotion_score,
        )

    def evaluate_track(self, track_summary: dict[str, Any]) -> HealthScore:
        """Evaluates health score from a live track health summary dictionary."""
        loco_score = track_summary.get("locomotion_score", 1)
        # Convert locomotion score (1-5) to 0-100 index
        loco_index = max(10.0, 100.0 - (loco_score - 1) * 22.5)

        # Feeding component
        behavior = track_summary.get("behavior_code", "standing")
        feeding_index = 95.0 if behavior == "feeding" else 85.0

        # Activity component (lying vs standing/walking)
        activity_index = 90.0
        if behavior == "lying":
            lying_cnt = track_summary.get("lying_counter", 0)
            if lying_cnt > 300:
                activity_index = 40.0
            else:
                activity_index = 85.0
        elif behavior == "walking":
            activity_index = 95.0

        # Environmental heat index
        heat_score = track_summary.get("heat_risk_score")
        env_index = 100.0 - (heat_score or 0.0)

        components = {
            "lameness": loco_index,
            "feeding": feeding_index,
            "activity": activity_index,
            "environment": env_index,
        }
        return self.compute(track_summary.get("track_id", 0), components, locomotion_score=loco_score)

