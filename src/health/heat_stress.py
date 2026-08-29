"""Heat-stress risk estimation from ambient conditions.

This module deliberately reports *risk*, not a veterinary diagnosis.  A camera
cannot measure a cow's core temperature; the THI calculation needs ambient
temperature and relative humidity from a sensor or manual input.
"""

from __future__ import annotations


def calculate_thi(temperature_c: float, humidity_pct: float) -> float:
    """Calculate the Temperature-Humidity Index used for dairy cattle."""
    temperature_c = float(temperature_c)
    humidity_pct = max(0.0, min(100.0, float(humidity_pct)))
    return (1.8 * temperature_c + 32.0) - (
        (0.55 - 0.0055 * humidity_pct) * (1.8 * temperature_c - 26.8)
    )


def classify_thi(thi: float) -> tuple[str, str, int]:
    """Return level, Vietnamese label and a 0-100 environmental risk score."""
    if thi < 68.0:
        return "normal", "Bình thường", 0
    if thi < 72.0:
        return "mild", "Nguy cơ nhẹ", 25
    if thi < 78.0:
        return "moderate", "Stress nhiệt vừa", 55
    if thi < 84.0:
        return "severe", "Stress nhiệt nặng", 80
    return "emergency", "Stress nhiệt khẩn cấp", 100

