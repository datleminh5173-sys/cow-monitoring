"""Detect health anomalies by comparing current metrics against baselines.

Signals: reduced feeding time, increased lying, reduced walking, lameness score change.
"""

from __future__ import annotations
from dataclasses import dataclass


@dataclass
class AnomalySignal:
    cow_id: str
    signal_type: str  # 'reduced_feeding', 'excessive_lying', 'reduced_walking', 'lameness_change'
    current_value: float
    baseline_value: float
    deviation_percent: float
    severity: str  # 'monitor', 'check_required', 'urgent_check'
    confidence: float


class AnomalyDetector:
    def __init__(self, thresholds: dict | None = None):
        self.thresholds = thresholds or {
            'feeding_drop_percent': 30.0,
            'lying_increase_percent': 40.0,
            'walking_drop_percent': 50.0,
        }

    def check(self, cow_id: str, current: dict, baseline: dict) -> list[AnomalySignal]:
        signals = []
        for metric, threshold_key in [
            ('feeding_minutes', 'feeding_drop_percent'),
            ('lying_minutes', 'lying_increase_percent'),
            ('walking_distance', 'walking_drop_percent'),
        ]:
            curr = current.get(metric, 0)
            base = baseline.get(f'{metric}_avg', 0)
            if base > 0:
                deviation = ((curr - base) / base) * 100
                threshold = self.thresholds.get(threshold_key, 30.0)
                if abs(deviation) > threshold:
                    signals.append(AnomalySignal(
                        cow_id=cow_id, signal_type=f'anomaly_{metric}',
                        current_value=curr, baseline_value=base,
                        deviation_percent=deviation,
                        severity='check_required' if abs(deviation) > threshold * 1.5 else 'monitor',
                        confidence=0.7,
                    ))
        return signals

