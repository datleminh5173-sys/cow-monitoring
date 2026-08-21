"""Build structured robot commands from feed decisions."""

from __future__ import annotations
from dataclasses import dataclass
import time


@dataclass
class RobotCommand:
    command_id: str
    action: str  # 'push_feed', 'add_feed', 'collect_leftover', 'stop'
    target_zone: str
    parameters: dict
    created_at: float
    status: str = 'created'  # created/approved/running/succeeded/failed/cancelled
    approved_by: str = ''


class CommandBuilder:
    _counter = 0

    @classmethod
    def build(cls, action: str, target_zone: str = '', **params) -> RobotCommand:
        cls._counter += 1
        return RobotCommand(
            command_id=f'CMD-{cls._counter:06d}',
            action=action, target_zone=target_zone,
            parameters=params, created_at=time.time(),
        )

