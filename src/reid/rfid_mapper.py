"""Map RFID readings to cow identities and camera timestamps."""

from __future__ import annotations
from pathlib import Path


class RFIDMapper:
    def __init__(self, mapping_file: str | Path | None = None):
        self.mapping_file = mapping_file
        self._mapping: dict[str, str] = {}

    def load(self) -> None:
        raise NotImplementedError('RFID mapping not yet configured')

    def lookup(self, rfid_tag: str) -> str | None:
        return self._mapping.get(rfid_tag)

