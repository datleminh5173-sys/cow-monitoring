"""Generate structured health alerts with evidence links.

Each alert includes: cow/track ID, timestamp, triggering signals, severity,
confidence, thresholds used, and a path to the evidence clip.
"""

from __future__ import annotations
from dataclasses import dataclass, field
import time


@dataclass
class HealthAlert:
    alert_id: str
    cow_id: str
    camera_id: str
    timestamp: float
    alert_type: str  # 'lameness', 'reduced_feeding', 'low_activity', 'composite'
    severity: str  # 'monitor', 'check_required', 'urgent_check'
    message: str
    confidence: float
    health_score: float
    thresholds_used: dict = field(default_factory=dict)
    evidence_clip_path: str = ''
    acknowledged: bool = False
    acknowledged_by: str = ''


class AlertGenerator:
    def __init__(self, min_confidence: float = 0.5):
        self.min_confidence = min_confidence
        self._alert_counter = 0

    def generate(self, cow_id: str, camera_id: str,
                 alert_type: str, severity: str,
                 message: str, confidence: float,
                 health_score: float = 100.0,
                 evidence_path: str = '') -> HealthAlert | None:
        if confidence < self.min_confidence:
            return None
        self._alert_counter += 1
        return HealthAlert(
            alert_id=f'ALERT-{self._alert_counter:06d}',
            cow_id=cow_id, camera_id=camera_id,
            timestamp=time.time(), alert_type=alert_type,
            severity=severity, message=message,
            confidence=confidence, health_score=health_score,
            evidence_clip_path=evidence_path,
        )

