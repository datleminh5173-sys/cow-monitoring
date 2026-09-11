"""Generate structured health alerts with evidence links and SQLite persistence.

Each alert includes: cow/track ID, timestamp, triggering signals, severity,
confidence, thresholds used, recommendation, and a path to the evidence clip.
Includes an acknowledgement / validation workflow for farm staff.
"""

from __future__ import annotations

import json
import sqlite3
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Optional

DEFAULT_DB_PATH = Path("data/health_records.db")


@dataclass
class HealthAlert:
    alert_id: str
    cow_id: str
    camera_id: str
    timestamp: float
    alert_type: str  # 'lameness', 'reduced_feeding', 'prolonged_lying', 'heat_stress', 'composite'
    severity: str  # 'monitor', 'check_required', 'urgent_check'
    message: str
    recommendation: str = ""
    confidence: float = 0.8
    health_score: float = 100.0
    thresholds_used: dict = field(default_factory=dict)
    evidence_clip_path: str = ""
    status: str = "pending"  # 'pending', 'confirmed_true', 'false_alarm'
    acknowledged_by: str = ""
    acknowledged_at: float = 0.0

    def to_dict(self) -> dict[str, Any]:
        d = asdict(self)
        d["timestamp_str"] = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(self.timestamp))
        return d


class AlertGenerator:
    """Generates, deduplicates, and stores clinical health alerts."""

    def __init__(
        self,
        min_confidence: float = 0.4,
        cooldown_seconds: float = 60.0,
        db_path: Optional[str | Path] = None,
    ) -> None:
        self.min_confidence = min_confidence
        self.cooldown_seconds = cooldown_seconds
        self.db_path = Path(db_path) if db_path else DEFAULT_DB_PATH
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._last_alert_time: dict[str, float] = {}  # key: f"{cow_id}_{alert_type}" -> timestamp
        self._alert_counter = int(time.time()) % 1000000
        self._init_db()

    def _init_db(self) -> None:
        """Initializes SQLite schema for health alerts."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS health_alerts (
                    alert_id TEXT PRIMARY KEY,
                    cow_id TEXT,
                    camera_id TEXT,
                    timestamp REAL,
                    alert_type TEXT,
                    severity TEXT,
                    message TEXT,
                    recommendation TEXT,
                    confidence REAL,
                    health_score REAL,
                    thresholds_json TEXT,
                    evidence_clip_path TEXT,
                    status TEXT DEFAULT 'pending',
                    acknowledged_by TEXT DEFAULT '',
                    acknowledged_at REAL DEFAULT 0.0
                )
                """
            )
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_alerts_cow ON health_alerts(cow_id)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_alerts_status ON health_alerts(status)")
            conn.commit()

    def generate(
        self,
        cow_id: str | int,
        camera_id: str = "CAM-01",
        alert_type: str = "lameness",
        severity: str = "check_required",
        message: str = "",
        confidence: float = 0.8,
        health_score: float = 60.0,
        recommendation: str = "",
        thresholds: Optional[dict] = None,
        evidence_path: str = "",
    ) -> Optional[HealthAlert]:
        """Creates an alert with cooldown throttling against duplicates."""
        if confidence < self.min_confidence:
            return None

        cid = str(cow_id)
        dedup_key = f"{cid}_{alert_type}_{severity}"
        now = time.time()
        last_t = self._last_alert_time.get(dedup_key, 0.0)

        # Suppress repeated alert within cooldown period
        if now - last_t < self.cooldown_seconds:
            return None

        self._last_alert_time[dedup_key] = now
        self._alert_counter += 1
        alert_id = f"ALT-{int(now) % 10000:04d}-{self._alert_counter:04d}"

        alert = HealthAlert(
            alert_id=alert_id,
            cow_id=cid,
            camera_id=camera_id,
            timestamp=now,
            alert_type=alert_type,
            severity=severity,
            message=message,
            recommendation=recommendation,
            confidence=round(confidence, 2),
            health_score=round(health_score, 1),
            thresholds_used=thresholds or {},
            evidence_clip_path=evidence_path,
            status="pending",
        )

        self._save_to_db(alert)
        return alert

    def _save_to_db(self, alert: HealthAlert) -> None:
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    INSERT INTO health_alerts
                    (alert_id, cow_id, camera_id, timestamp, alert_type, severity,
                     message, recommendation, confidence, health_score, thresholds_json,
                     evidence_clip_path, status, acknowledged_by, acknowledged_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        alert.alert_id,
                        alert.cow_id,
                        alert.camera_id,
                        alert.timestamp,
                        alert.alert_type,
                        alert.severity,
                        alert.message,
                        alert.recommendation,
                        alert.confidence,
                        alert.health_score,
                        json.dumps(alert.thresholds_used),
                        alert.evidence_clip_path,
                        alert.status,
                        alert.acknowledged_by,
                        alert.acknowledged_at,
                    ),
                )
                conn.commit()
        except Exception as e:
            print(f"⚠️ [AlertGenerator] DB save error: {e}")

    def get_recent_alerts(
        self,
        limit: int = 50,
        status: Optional[str] = None,
        cow_id: Optional[str | int] = None,
    ) -> list[dict[str, Any]]:
        """Retrieves alerts matching criteria."""
        query = "SELECT * FROM health_alerts"
        params: list[Any] = []
        conditions = []

        if status:
            conditions.append("status = ?")
            params.append(status)
        if cow_id:
            conditions.append("cow_id = ?")
            params.append(str(cow_id))

        if conditions:
            query += " WHERE " + " AND ".join(conditions)

        query += " ORDER BY timestamp DESC LIMIT ?"
        params.append(limit)

        results = []
        try:
            with sqlite3.connect(self.db_path) as conn:
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                cursor.execute(query, params)
                for row in cursor.fetchall():
                    d = dict(row)
                    d["timestamp_str"] = time.strftime(
                        "%Y-%m-%d %H:%M:%S", time.localtime(d["timestamp"])
                    )
                    results.append(d)
        except Exception as e:
            print(f"⚠️ [AlertGenerator] DB query error: {e}")

        return results

    def acknowledge(
        self,
        alert_id: str,
        status: str = "confirmed_true",
        user: str = "Staff",
    ) -> bool:
        """Staff verification of alert (confirmed_true or false_alarm)."""
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    UPDATE health_alerts
                    SET status = ?, acknowledged_by = ?, acknowledged_at = ?
                    WHERE alert_id = ?
                    """,
                    (status, user, time.time(), alert_id),
                )
                conn.commit()
                return cursor.rowcount > 0
        except Exception as e:
            print(f"⚠️ [AlertGenerator] Acknowledge error: {e}")
            return False

    def get_counts(self) -> dict[str, int]:
        """Returns counts by status."""
        counts = {"pending": 0, "confirmed_true": 0, "false_alarm": 0, "total": 0}
        try:
            with sqlite3.connect(self.db_path) as conn:
                cursor = conn.cursor()
                cursor.execute("SELECT status, count(*) FROM health_alerts GROUP BY status")
                for st, cnt in cursor.fetchall():
                    counts[st] = cnt
                    counts["total"] += cnt
        except Exception:
            pass
        return counts

