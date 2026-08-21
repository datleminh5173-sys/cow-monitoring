"""Time and timestamp utilities."""

import time
from datetime import datetime


def now_iso() -> str:
    return datetime.now().isoformat()

def now_unix() -> float:
    return time.time()

def format_duration(seconds: float) -> str:
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    return f'{h:02d}:{m:02d}:{s:02d}'

