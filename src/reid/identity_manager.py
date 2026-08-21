"""Manage persistent cow identities across sessions and cameras.

Combines ear tag, RFID, and visual re-id signals to maintain a cow registry.
"""

from __future__ import annotations
from dataclasses import dataclass


@dataclass
class CowIdentity:
    cow_id: str
    display_name: str
    rfid_tag: str = ''
    ear_tag_text: str = ''
    status: str = 'active'


class IdentityManager:
    def __init__(self):
        self._registry: dict[str, CowIdentity] = {}

    def register(self, cow_id: str, **kwargs) -> CowIdentity:
        identity = CowIdentity(cow_id=cow_id, display_name=cow_id, **kwargs)
        self._registry[cow_id] = identity
        return identity

    def lookup(self, cow_id: str) -> CowIdentity | None:
        return self._registry.get(cow_id)

    def count(self) -> int:
        return len(self._registry)

