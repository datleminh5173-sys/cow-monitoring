"""Track per-cow activity baselines over time.

Monitors daily patterns: time feeding, time lying, distance walked, drinking events.
Compares current values against the cow's own 7-30 day history to detect anomalies.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from collections import defaultdict
import numpy as np


@dataclass
class DailyActivity:
    cow_id: str
    date: str
    feeding_minutes: float = 0.0
    lying_minutes: float = 0.0
    walking_distance_m: float = 0.0
    drinking_events: int = 0
    standing_minutes: float = 0.0


class ActivityBaselineTracker:
    def __init__(self, history_days: int = 14):
        self.history_days = history_days
        self._history: dict[str, list[DailyActivity]] = defaultdict(list)

    def add_daily(self, activity: DailyActivity) -> None:
        history = self._history[activity.cow_id]
        history.append(activity)
        if len(history) > self.history_days:
            history.pop(0)

    def get_baseline(self, cow_id: str) -> dict[str, float]:
        history = self._history.get(cow_id, [])
        if not history:
            return {}
        return {
            'feeding_minutes_avg': float(np.mean([h.feeding_minutes for h in history])),
            'lying_minutes_avg': float(np.mean([h.lying_minutes for h in history])),
            'walking_distance_avg': float(np.mean([h.walking_distance_m for h in history])),
            'drinking_events_avg': float(np.mean([h.drinking_events for h in history])),
        }

