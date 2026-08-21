"""Rule-based decision engine for feed management actions.

Combines feed level, accessibility, time context, and historical patterns to
produce actionable recommendations:

  - add_feed: Trough is empty or below threshold → refill needed
  - push_feed: Feed exists but pushed out of cow reach → push toward cows
  - collect_leftover: Feed has been sitting too long, quality degraded → remove
  - no_action: Feed level and accessibility are acceptable

All decisions must have a confidence score, cooldown period, and support
manual override (approval before execution).

Reference: roadmap_chi_tiet.md Stage 11 — Feed accessibility và decision engine
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field
from typing import Optional

from src.feed.accessibility_map import AccessibilityMap
from src.feed.weight_estimator import WeightEstimate


@dataclass
class FeedDecision:
    """A recommended action for feed management."""

    action: str  # 'add_feed', 'push_feed', 'collect_leftover', 'no_action'
    priority: str  # 'urgent', 'normal', 'low', 'info'
    reason: str
    confidence: float  # 0-1
    camera_id: str
    trough_id: str
    timestamp: float
    feed_level_kg: float
    accessibility_ratio: float
    cooldown_seconds: int  # Minimum time before re-triggering same action
    requires_approval: bool  # Must human approve before robot executes?
    metadata: dict = field(default_factory=dict)


class FeedDecisionEngine:
    """Rule-based decision engine for feed management.

    Parameters
    ----------
    refill_threshold_kg : float
        Below this weight → recommend add_feed.
    push_threshold_ratio : float
        If accessibility ratio drops below this → recommend push_feed.
    stale_feed_hours : float
        Feed older than this many hours → recommend collect_leftover.
    cooldown_add_feed : int
        Cooldown in seconds between add_feed decisions.
    cooldown_push_feed : int
        Cooldown in seconds between push_feed decisions.
    require_approval : bool
        If True, all action decisions require human approval.
    """

    def __init__(
        self,
        refill_threshold_kg: float = 5.0,
        push_threshold_ratio: float = 0.50,
        stale_feed_hours: float = 8.0,
        cooldown_add_feed: int = 1800,
        cooldown_push_feed: int = 900,
        require_approval: bool = True,
    ) -> None:
        self.refill_threshold_kg = refill_threshold_kg
        self.push_threshold_ratio = push_threshold_ratio
        self.stale_feed_hours = stale_feed_hours
        self.cooldown_add_feed = cooldown_add_feed
        self.cooldown_push_feed = cooldown_push_feed
        self.require_approval = require_approval

        # Track last decision per trough to enforce cooldowns
        self._last_decisions: dict[str, tuple[str, float]] = {}

    def decide(
        self,
        weight: WeightEstimate,
        accessibility: AccessibilityMap,
        camera_id: str = "",
        trough_id: str = "default",
        feed_placed_time: Optional[float] = None,
    ) -> FeedDecision:
        """Evaluate current feed state and produce a decision.

        Parameters
        ----------
        weight : WeightEstimate
            Current estimated weight from weight_estimator.
        accessibility : AccessibilityMap
            Current accessibility analysis.
        camera_id : str
            Camera identifier.
        trough_id : str
            Trough identifier.
        feed_placed_time : float | None
            Unix timestamp when feed was last placed. None if unknown.

        Returns
        -------
        FeedDecision
            Recommended action with rationale.
        """
        now = time.time()
        trough_key = f"{camera_id}:{trough_id}"

        # Check for stale feed first (highest priority safety concern)
        if feed_placed_time is not None:
            hours_since_placed = (now - feed_placed_time) / 3600.0
            if hours_since_placed > self.stale_feed_hours and weight.weight_kg > 1.0:
                if self._check_cooldown(trough_key, "collect_leftover", now, 3600):
                    return self._make_decision(
                        action="collect_leftover",
                        priority="normal",
                        reason=(
                            f"Thức ăn đã để {hours_since_placed:.1f} giờ "
                            f"(ngưỡng: {self.stale_feed_hours}h), "
                            f"còn {weight.weight_kg:.1f} kg. Cần thu gom để tránh hỏng."
                        ),
                        confidence=min(0.9, weight.confidence),
                        camera_id=camera_id,
                        trough_id=trough_id,
                        timestamp=now,
                        feed_level_kg=weight.weight_kg,
                        accessibility_ratio=accessibility.accessibility_ratio,
                        cooldown_seconds=3600,
                    )

        # Check if trough needs refill
        if weight.weight_kg < self.refill_threshold_kg:
            priority = "urgent" if weight.weight_kg < self.refill_threshold_kg * 0.3 else "normal"
            if self._check_cooldown(trough_key, "add_feed", now, self.cooldown_add_feed):
                return self._make_decision(
                    action="add_feed",
                    priority=priority,
                    reason=(
                        f"Lượng thức ăn còn {weight.weight_kg:.1f} kg "
                        f"(ngưỡng tối thiểu: {self.refill_threshold_kg} kg). "
                        f"Cần bổ sung TMR."
                    ),
                    confidence=weight.confidence,
                    camera_id=camera_id,
                    trough_id=trough_id,
                    timestamp=now,
                    feed_level_kg=weight.weight_kg,
                    accessibility_ratio=accessibility.accessibility_ratio,
                    cooldown_seconds=self.cooldown_add_feed,
                )

        # Check if feed needs pushing closer to cows
        if accessibility.needs_push and accessibility.accessibility_ratio < self.push_threshold_ratio:
            if self._check_cooldown(trough_key, "push_feed", now, self.cooldown_push_feed):
                return self._make_decision(
                    action="push_feed",
                    priority="normal",
                    reason=(
                        f"Còn {weight.weight_kg:.1f} kg thức ăn nhưng "
                        f"chỉ {accessibility.accessibility_ratio * 100:.0f}% nằm trong "
                        f"tầm với của bò (ngưỡng: {self.push_threshold_ratio * 100:.0f}%). "
                        f"Cần đẩy thức ăn lại gần."
                    ),
                    confidence=weight.confidence * 0.85,
                    camera_id=camera_id,
                    trough_id=trough_id,
                    timestamp=now,
                    feed_level_kg=weight.weight_kg,
                    accessibility_ratio=accessibility.accessibility_ratio,
                    cooldown_seconds=self.cooldown_push_feed,
                )

        # No action needed
        return self._make_decision(
            action="no_action",
            priority="info",
            reason=(
                f"Mức thức ăn bình thường: {weight.weight_kg:.1f} kg, "
                f"tỷ lệ tiếp cận: {accessibility.accessibility_ratio * 100:.0f}%."
            ),
            confidence=weight.confidence,
            camera_id=camera_id,
            trough_id=trough_id,
            timestamp=now,
            feed_level_kg=weight.weight_kg,
            accessibility_ratio=accessibility.accessibility_ratio,
            cooldown_seconds=0,
        )

    def _make_decision(self, **kwargs) -> FeedDecision:
        """Create a FeedDecision and record it for cooldown tracking."""
        decision = FeedDecision(
            requires_approval=self.require_approval and kwargs["action"] != "no_action",
            **kwargs,
        )

        trough_key = f"{kwargs['camera_id']}:{kwargs['trough_id']}"
        self._last_decisions[trough_key] = (kwargs["action"], kwargs["timestamp"])

        return decision

    def _check_cooldown(self, trough_key: str, action: str, now: float, cooldown: int) -> bool:
        """Check if cooldown has elapsed for this action on this trough."""
        if trough_key not in self._last_decisions:
            return True

        last_action, last_time = self._last_decisions[trough_key]
        if last_action == action and (now - last_time) < cooldown:
            return False

        return True

