"""Feed Monitoring Subsystem Orchestrator.

Integrates RGB-D depth processing, baseline subtraction, volume/weight calculation,
accessibility analysis, and robot push decision engine with SQLite persistence.
"""

from __future__ import annotations

import os
import sqlite3
import threading
import time
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

import cv2
import numpy as np

from src.camera.rgbd_camera import RGBDCamera
from src.feed.accessibility_map import AccessibilityMap, FeedAccessibilityMapper
from src.feed.decision_engine import FeedDecision, FeedDecisionEngine
from src.feed.depth_alignment import AlignedFrame
from src.feed.depth_filter import DepthFilter
from src.feed.empty_trough_baseline import EmptyTroughBaseline
from src.feed.volume_estimator import VolumeEstimate, VolumeEstimator
from src.feed.weight_estimator import WeightEstimate, WeightEstimator


@dataclass
class FeedStatusResult:
    """Current snapshot of feed bunk telemetry."""

    timestamp: float
    timestamp_str: str
    camera_id: str
    trough_id: str
    feed_type: str
    density_kg_m3: float
    moisture_percent: float
    volume_m3: float
    volume_liters: float
    mean_height_cm: float
    max_height_cm: float
    weight_kg: float
    accessible_kg: float
    out_of_reach_kg: float
    accessibility_ratio: float
    recommended_action: str
    action_priority: str
    action_reason: str
    action_approved: bool
    confidence: float
    measurement_id: Optional[int] = None


class FeedMonitor:
    """End-to-end feed monitoring orchestrator."""

    def __init__(
        self,
        db_path: str | Path = "data/health_records.db",
        camera_id: str = "CAM-RGBD-01",
        trough_id: str = "TROUGH-01",
        default_feed_type: str = "tmr",
        backend: str = "auto",
        pixel_size_m: float = 0.0025,
    ) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.camera_id = camera_id
        self.trough_id = trough_id
        self.feed_type = default_feed_type
        self.moisture_percent: Optional[float] = None
        self.pixel_size_m = pixel_size_m

        # Component instances
        self.camera = RGBDCamera(camera_id=camera_id, backend=backend)
        self.baseline_manager = EmptyTroughBaseline(storage_dir=self.db_path.parent / "empty_trough")
        self.depth_filter = DepthFilter()
        self.volume_estimator = VolumeEstimator(pixel_size_m=pixel_size_m)
        self.weight_estimator = WeightEstimator(default_feed_type=default_feed_type)
        self.accessibility_mapper = FeedAccessibilityMapper(pixel_size_m=pixel_size_m)
        self.decision_engine = FeedDecisionEngine()

        self._lock = threading.Lock()
        self._last_saved_time = 0.0
        self._last_result: Optional[FeedStatusResult] = None
        self._baseline_cache: Optional[np.ndarray] = None

        self._init_db()
        self._load_or_create_baseline()

    def _init_db(self) -> None:
        """Create feed_measurements table if not exists."""
        with sqlite3.connect(str(self.db_path)) as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS feed_measurements (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp REAL NOT NULL,
                    timestamp_str TEXT NOT NULL,
                    camera_id TEXT NOT NULL,
                    trough_id TEXT NOT NULL,
                    volume_m3 REAL NOT NULL,
                    volume_liters REAL NOT NULL,
                    weight_kg REAL NOT NULL,
                    feed_type TEXT NOT NULL,
                    density_kg_m3 REAL NOT NULL,
                    accessibility_ratio REAL NOT NULL,
                    accessible_kg REAL NOT NULL,
                    out_of_reach_kg REAL NOT NULL,
                    recommended_action TEXT NOT NULL,
                    action_priority TEXT NOT NULL,
                    action_reason TEXT NOT NULL,
                    action_status TEXT DEFAULT 'pending',
                    approved_by TEXT DEFAULT '',
                    confidence REAL NOT NULL
                )
                """
            )
            cursor.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_feed_timestamp ON feed_measurements(timestamp)
                """
            )
            conn.commit()

    def _load_or_create_baseline(self) -> None:
        """Loads saved baseline or initializes default synthesized baseline."""
        baseline = self.baseline_manager.load(self.camera_id, self.trough_id)
        if baseline is not None:
            self._baseline_cache = baseline
        else:
            # Create a default baseline plane matching standard camera height (1.65m)
            default_baseline = np.full((480, 640), 1.65, dtype=np.float32)
            self.baseline_manager.save(default_baseline, self.camera_id, self.trough_id)
            self._baseline_cache = default_baseline

    def calibrate_baseline(self, depth_frame: Optional[np.ndarray] = None) -> bool:
        """Calibrate empty trough baseline using current or provided depth frame."""
        with self._lock:
            if depth_frame is None:
                aligned = self.camera.read_aligned_frame()
                if aligned is None:
                    return False
                depth_frame = aligned.depth

            cleaned = self.depth_filter.filter(depth_frame)
            self.baseline_manager.save(cleaned, self.camera_id, self.trough_id)
            self._baseline_cache = cleaned
            return True

    def set_feed_type(self, feed_type: str, moisture: Optional[float] = None) -> None:
        """Set active feed type and optional custom moisture percent."""
        with self._lock:
            if feed_type in self.weight_estimator.calibrations:
                self.feed_type = feed_type
            if moisture is not None:
                self.moisture_percent = float(moisture)

    def process_frame(
        self,
        aligned_frame: Optional[AlignedFrame] = None,
        feed_mask: Optional[np.ndarray] = None,
        save_db_interval: float = 5.0,
    ) -> FeedStatusResult:
        """Execute the full RGB-D feed volume, weight, accessibility and decision workflow.

        Parameters
        ----------
        aligned_frame : AlignedFrame | None
            If None, reads a fresh frame from the camera.
        feed_mask : np.ndarray | None
            Optional binary mask from YOLO segmenter.
        save_db_interval : float
            Minimum seconds between SQLite persistence records.

        Returns
        -------
        FeedStatusResult
        """
        if aligned_frame is None:
            aligned_frame = self.camera.read_aligned_frame()

        if aligned_frame is None:
            # Return last cached result or default zero
            with self._lock:
                if self._last_result is not None:
                    return self._last_result
                now = time.time()
                return FeedStatusResult(
                    timestamp=now,
                    timestamp_str=datetime.fromtimestamp(now).strftime("%Y-%m-%d %H:%M:%S"),
                    camera_id=self.camera_id,
                    trough_id=self.trough_id,
                    feed_type=self.feed_type,
                    density_kg_m3=450.0,
                    moisture_percent=45.0,
                    volume_m3=0.0,
                    volume_liters=0.0,
                    mean_height_cm=0.0,
                    max_height_cm=0.0,
                    weight_kg=0.0,
                    accessible_kg=0.0,
                    out_of_reach_kg=0.0,
                    accessibility_ratio=1.0,
                    recommended_action="no_action",
                    action_priority="info",
                    action_reason="Chưa có dữ liệu camera",
                    action_approved=False,
                    confidence=0.0,
                )

        h, w = aligned_frame.depth.shape[:2]

        # 1. Clean depth map
        depth_clean = self.depth_filter.filter(aligned_frame.depth)

        # 2. Get baseline
        if self._baseline_cache is None or self._baseline_cache.shape != depth_clean.shape:
            self._load_or_create_baseline()
            if self._baseline_cache is None or self._baseline_cache.shape != depth_clean.shape:
                self._baseline_cache = np.full(depth_clean.shape, 1.65, dtype=np.float32)

        # 3. Create trough ROI mask if not provided
        trough_mask = np.zeros((h, w), dtype=np.uint8)
        y_min, y_max = int(h * 0.25), int(h * 0.85)
        x_min, x_max = int(w * 0.10), int(w * 0.90)
        trough_mask[y_min:y_max, x_min:x_max] = 1

        # 4. Compute feed height map
        height_map = self.baseline_manager.compute_feed_height(
            current_depth=depth_clean,
            baseline=self._baseline_cache,
            feed_mask=feed_mask,
        )
        # Constrain feed height within trough region
        height_map[trough_mask == 0] = 0.0

        if feed_mask is None:
            feed_mask = (height_map > 0.01).astype(np.uint8)

        # 5. Estimate Volume
        vol_est: VolumeEstimate = self.volume_estimator.estimate(
            height_map=height_map,
            feed_mask=feed_mask,
        )

        # 6. Estimate Weight
        weight_est: WeightEstimate = self.weight_estimator.estimate(
            volume_m3=vol_est.volume_m3,
            feed_type=self.feed_type,
            moisture_percent=self.moisture_percent,
            confidence=vol_est.confidence,
        )

        # 7. Analyze Accessibility
        access_map: AccessibilityMap = self.accessibility_mapper.analyze(
            feed_mask=feed_mask,
            trough_mask=trough_mask,
            height_map=height_map,
            cow_edge="top",
            density_kg_m3=weight_est.density_kg_per_m3,
        )

        # 8. Feed Decision Engine
        decision: FeedDecision = self.decision_engine.decide(
            weight=weight_est,
            accessibility=access_map,
            camera_id=self.camera_id,
            trough_id=self.trough_id,
        )

        now = aligned_frame.timestamp or time.time()
        now_str = datetime.fromtimestamp(now).strftime("%Y-%m-%d %H:%M:%S")

        result = FeedStatusResult(
            timestamp=now,
            timestamp_str=now_str,
            camera_id=self.camera_id,
            trough_id=self.trough_id,
            feed_type=weight_est.feed_type,
            density_kg_m3=weight_est.density_kg_per_m3,
            moisture_percent=weight_est.moisture_percent,
            volume_m3=vol_est.volume_m3,
            volume_liters=vol_est.volume_liters,
            mean_height_cm=round(vol_est.mean_height_m * 100.0, 1),
            max_height_cm=round(vol_est.max_height_m * 100.0, 1),
            weight_kg=weight_est.weight_kg,
            accessible_kg=round(access_map.accessible_feed_kg, 2),
            out_of_reach_kg=round(access_map.out_of_reach_feed_kg, 2),
            accessibility_ratio=round(access_map.accessibility_ratio, 3),
            recommended_action=decision.action,
            action_priority=decision.priority,
            action_reason=decision.reason,
            action_approved=not decision.requires_approval,
            confidence=round(weight_est.confidence, 2),
        )

        # 9. Periodic DB Persistence
        with self._lock:
            self._last_result = result
            if now - self._last_saved_time >= save_db_interval:
                measurement_id = self._save_measurement(result)
                result.measurement_id = measurement_id
                self._last_saved_time = now

        return result

    def _save_measurement(self, res: FeedStatusResult) -> Optional[int]:
        """Save measurement snapshot to SQLite."""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    INSERT INTO feed_measurements (
                        timestamp, timestamp_str, camera_id, trough_id,
                        volume_m3, volume_liters, weight_kg, feed_type,
                        density_kg_m3, accessibility_ratio, accessible_kg,
                        out_of_reach_kg, recommended_action, action_priority,
                        action_reason, action_status, confidence
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        res.timestamp,
                        res.timestamp_str,
                        res.camera_id,
                        res.trough_id,
                        res.volume_m3,
                        res.volume_liters,
                        res.weight_kg,
                        res.feed_type,
                        res.density_kg_m3,
                        res.accessibility_ratio,
                        res.accessible_kg,
                        res.out_of_reach_kg,
                        res.recommended_action,
                        res.action_priority,
                        res.action_reason,
                        "approved" if res.action_approved else "pending",
                        res.confidence,
                    ),
                )
                conn.commit()
                return cursor.lastrowid
        except Exception as e:
            print(f"⚠️ [FeedMonitor] DB save error: {e}", flush=True)
            return None

    def get_status(self) -> Dict[str, Any]:
        """Get latest feed metrics as JSON-serializable dict."""
        with self._lock:
            if self._last_result is None:
                # Trigger one evaluation
                self.process_frame()
            if self._last_result is not None:
                return asdict(self._last_result)
            return {}

    def get_history(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Retrieve recent feed measurements for charting."""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                cursor.execute(
                    """
                    SELECT * FROM feed_measurements
                    WHERE camera_id = ? AND trough_id = ?
                    ORDER BY timestamp DESC LIMIT ?
                    """,
                    (self.camera_id, self.trough_id, limit),
                )
                rows = cursor.fetchall()
                history = [dict(row) for row in rows]
                history.reverse()  # Chronological order
                return history
        except Exception as e:
            print(f"⚠️ [FeedMonitor] History query error: {e}", flush=True)
            return []

    def approve_action(self, measurement_id: int, user: str = "Admin") -> bool:
        """Approve a pending recommended robot feed action."""
        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    UPDATE feed_measurements
                    SET action_status = 'approved', approved_by = ?
                    WHERE id = ?
                    """,
                    (user, measurement_id),
                )
                conn.commit()
                return cursor.rowcount > 0
        except Exception:
            return False
