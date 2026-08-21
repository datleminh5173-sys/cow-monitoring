"""Safety controller â€” enforces safety rules before robot execution.

Rules: zone limits, speed caps, emergency stop, obstacle detection, fail-safe on disconnect.
"""

from __future__ import annotations


class SafetyController:
    def __init__(self, emergency_stop_enabled: bool = True, max_speed: float = 0.5):
        self.emergency_stop_enabled = emergency_stop_enabled
        self.max_speed = max_speed

    def validate_command(self, command) -> tuple[bool, str]:
        # Placeholder â€” all commands blocked until safety system is configured
        return False, 'Safety system not configured. All commands blocked.'

    def emergency_stop(self) -> None:
        print('[SAFETY] Emergency stop triggered')

