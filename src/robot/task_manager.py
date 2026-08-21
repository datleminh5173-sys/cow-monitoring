"""Manage robot task queue and execution lifecycle.

Task states: created -> approved -> running -> succeeded/failed/cancelled
"""

from __future__ import annotations
from collections import deque


class TaskManager:
    def __init__(self):
        self._queue: deque = deque()
        self._history: list = []

    def enqueue(self, command) -> None:
        self._queue.append(command)

    def dequeue(self):
        return self._queue.popleft() if self._queue else None

    def pending_count(self) -> int:
        return len(self._queue)

