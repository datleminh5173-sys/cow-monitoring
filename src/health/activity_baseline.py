"""Track per-cow activity baselines over time with persistent storage.

Monitors daily patterns: time feeding, time lying, distance walked, drinking events.
Compares current values against the cow's own 7-30 day history to detect anomalies.
Persists daily historical data into an SQLite database (data/health_records.db).
"""

from __future__ import annotations

import sqlite3
import time
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional

import numpy as np

DEFAULT_DB_PATH = Path("data/health_records.db")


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
    """Tracks daily activity and computes individualized baselines."""

    def __init__(
        self,
        history_days: int = 14,
        db_path: Optional[str | Path] = None,
    ) -> None:
        self.history_days = history_days
        self.db_path = Path(db_path) if db_path else DEFAULT_DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._history: dict[str, list[DailyActivity]] = defaultdict(list)
        self._dirty_activities: set[str] = set()
        self._last_flush_time: float = time.time()
        self._init_db()
        self._load_from_db()

    def _init_db(self) -> None:
        """Initializes SQLite schema for activity records."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS daily_activity (
                    cow_id TEXT,
                    date TEXT,
                    feeding_minutes REAL DEFAULT 0.0,
                    lying_minutes REAL DEFAULT 0.0,
                    walking_distance_m REAL DEFAULT 0.0,
                    drinking_events INTEGER DEFAULT 0,
                    standing_minutes REAL DEFAULT 0.0,
                    updated_at REAL,
                    PRIMARY KEY (cow_id, date)
                )
                """
            )
            conn.commit()

    def _load_from_db(self) -> None:
        """Pre-loads recent daily activity into in-memory cache."""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    SELECT cow_id, date, feeding_minutes, lying_minutes,
                           walking_distance_m, drinking_events, standing_minutes
                    FROM daily_activity
                    ORDER BY date ASC
                    """
                )
                for row in cursor.fetchall():
                    cid, d, f_min, l_min, w_m, d_ev, s_min = row
                    self._history[str(cid)].append(
                        DailyActivity(
                            cow_id=str(cid),
                            date=str(d),
                            feeding_minutes=float(f_min),
                            lying_minutes=float(l_min),
                            walking_distance_m=float(w_m),
                            drinking_events=int(d_ev),
                            standing_minutes=float(s_min),
                        )
                    )
        except Exception:
            pass

    def add_daily(self, activity: DailyActivity, persist: bool = True) -> None:
        """Adds or updates a daily record in memory and optionally persists immediately to SQLite."""
        cid = str(activity.cow_id)
        # Update or append in memory
        hist = self._history[cid]
        found = False
        for i, a in enumerate(hist):
            if a.date == activity.date:
                hist[i] = activity
                found = True
                break
        if not found:
            hist.append(activity)

        if len(hist) > self.history_days * 2:
            self._history[cid] = hist[-self.history_days :]

        if not persist:
            self._dirty_activities.add(cid)
            return

        self._write_activity_to_db(activity)

    def _write_activity_to_db(self, activity: DailyActivity) -> None:
        """Writes a single activity entry to SQLite."""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    INSERT INTO daily_activity
                    (cow_id, date, feeding_minutes, lying_minutes, walking_distance_m, drinking_events, standing_minutes, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(cow_id, date) DO UPDATE SET
                        feeding_minutes=excluded.feeding_minutes,
                        lying_minutes=excluded.lying_minutes,
                        walking_distance_m=excluded.walking_distance_m,
                        drinking_events=excluded.drinking_events,
                        standing_minutes=excluded.standing_minutes,
                        updated_at=excluded.updated_at
                    """,
                    (
                        activity.cow_id,
                        activity.date,
                        activity.feeding_minutes,
                        activity.lying_minutes,
                        activity.walking_distance_m,
                        activity.drinking_events,
                        activity.standing_minutes,
                        time.time(),
                    ),
                )
                conn.commit()
        except Exception:
            pass

    def flush(self) -> None:
        """Batch-writes all dirty memory activity records to SQLite in a single transaction (0ms lag)."""
        if not self._dirty_activities:
            return
        cids = list(self._dirty_activities)
        self._dirty_activities.clear()
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                for cid in cids:
                    if self._history[cid]:
                        latest = self._history[cid][-1]
                        cursor.execute(
                            """
                            INSERT INTO daily_activity
                            (cow_id, date, feeding_minutes, lying_minutes, walking_distance_m, drinking_events, standing_minutes, updated_at)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                            ON CONFLICT(cow_id, date) DO UPDATE SET
                                feeding_minutes=excluded.feeding_minutes,
                                lying_minutes=excluded.lying_minutes,
                                walking_distance_m=excluded.walking_distance_m,
                                drinking_events=excluded.drinking_events,
                                standing_minutes=excluded.standing_minutes,
                                updated_at=excluded.updated_at
                            """,
                            (
                                latest.cow_id,
                                latest.date,
                                latest.feeding_minutes,
                                latest.lying_minutes,
                                latest.walking_distance_m,
                                latest.drinking_events,
                                latest.standing_minutes,
                                time.time(),
                            ),
                        )
                conn.commit()
        except Exception:
            pass

    def record_seconds(
        self,
        cow_id: str | int,
        posture: str,
        seconds: float,
        date: Optional[str] = None,
    ) -> None:
        """Increment daily dwell time in memory with periodic 5-second asynchronous DB batch flushes."""
        date_str = date or time.strftime("%Y-%m-%d")
        cid = str(cow_id)
        # Get existing record for today or create new
        act: Optional[DailyActivity] = None
        for a in self._history[cid]:
            if a.date == date_str:
                act = a
                break

        if act is None:
            act = DailyActivity(cow_id=cid, date=date_str)
            self._history[cid].append(act)

        minutes = seconds / 60.0
        if posture == "feeding":
            act.feeding_minutes += minutes
        elif posture == "lying":
            act.lying_minutes += minutes
        elif posture == "walking":
            act.walking_distance_m += seconds * 0.8  # Approx 0.8 m/s
        elif posture == "standing":
            act.standing_minutes += minutes

        self.add_daily(act, persist=False)
        now = time.time()
        if now - self._last_flush_time >= 5.0:
            self.flush()
            self._last_flush_time = now

    def get_baseline(self, cow_id: str | int) -> dict[str, float]:
        """Returns the rolling 7-14 day average baseline for this cow."""
        history = self._history.get(str(cow_id), [])
        if not history:
            return {
                "feeding_minutes_avg": 240.0,  # Standard healthy dairy cow ~ 4 hours
                "lying_minutes_avg": 600.0,    # ~ 10-11 hours
                "walking_distance_avg": 2500.0,
                "standing_minutes_avg": 480.0,
                "drinking_events_avg": 8.0,
            }
        return {
            "feeding_minutes_avg": float(np.mean([h.feeding_minutes for h in history])),
            "lying_minutes_avg": float(np.mean([h.lying_minutes for h in history])),
            "walking_distance_avg": float(np.mean([h.walking_distance_m for h in history])),
            "standing_minutes_avg": float(np.mean([h.standing_minutes for h in history])),
            "drinking_events_avg": float(np.mean([h.drinking_events for h in history])),
        }

    def get_history(self, cow_id: str | int, days: int = 7) -> list[dict[str, Any]]:
        """Returns recent daily history for chart plotting."""
        records = self._history.get(str(cow_id), [])[-days:]
        return [
            {
                "date": r.date,
                "feeding_minutes": round(r.feeding_minutes, 1),
                "lying_minutes": round(r.lying_minutes, 1),
                "standing_minutes": round(r.standing_minutes, 1),
                "walking_distance_m": round(r.walking_distance_m, 1),
            }
            for r in records
        ]

