"""Convert estimated volume to weight using feed-type-specific density calibration.

Weight = Volume × Density

The density (kg/m³) varies significantly by feed type and moisture content:
  - TMR (Total Mixed Ration): ~350-550 kg/m³
  - Silage (ủ chua): ~500-700 kg/m³
  - Hay (cỏ khô): ~60-120 kg/m³
  - Concentrate (tinh): ~600-800 kg/m³

This module loads calibration curves and converts volume estimates to kg.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import numpy as np


@dataclass
class WeightEstimate:
    """Result of weight estimation."""

    weight_kg: float
    volume_liters: float
    density_kg_per_m3: float
    feed_type: str
    moisture_percent: float
    confidence: float
    calibration_source: str  # Which calibration curve was used


@dataclass
class DensityCalibration:
    """Density calibration for a specific feed type."""

    feed_type: str
    base_density_kg_m3: float  # Base density at reference moisture
    reference_moisture: float  # Reference moisture percent
    moisture_coefficient: float  # Density change per 1% moisture change
    min_density: float
    max_density: float


# Default calibrations for common feed types in Vietnamese dairy farms
DEFAULT_CALIBRATIONS: dict[str, DensityCalibration] = {
    "tmr": DensityCalibration(
        feed_type="TMR (Total Mixed Ration)",
        base_density_kg_m3=450.0,
        reference_moisture=45.0,
        moisture_coefficient=3.5,
        min_density=350.0,
        max_density=550.0,
    ),
    "silage": DensityCalibration(
        feed_type="Cỏ ủ chua (Silage)",
        base_density_kg_m3=600.0,
        reference_moisture=65.0,
        moisture_coefficient=5.0,
        min_density=500.0,
        max_density=700.0,
    ),
    "hay": DensityCalibration(
        feed_type="Cỏ khô / Rơm (Hay)",
        base_density_kg_m3=80.0,
        reference_moisture=12.0,
        moisture_coefficient=1.5,
        min_density=60.0,
        max_density=120.0,
    ),
    "concentrate": DensityCalibration(
        feed_type="Thức ăn tinh (Concentrate)",
        base_density_kg_m3=700.0,
        reference_moisture=12.0,
        moisture_coefficient=2.0,
        min_density=600.0,
        max_density=800.0,
    ),
    "elephant_grass": DensityCalibration(
        feed_type="Cỏ voi tươi (Elephant Grass)",
        base_density_kg_m3=280.0,
        reference_moisture=78.0,
        moisture_coefficient=4.0,
        min_density=200.0,
        max_density=400.0,
    ),
}


class WeightEstimator:
    """Convert volume to weight using density calibration.

    Parameters
    ----------
    calibration_file : str | Path | None
        Path to a JSON file with custom calibrations. If None, uses defaults.
    default_feed_type : str
        Default feed type key if not specified per-call.
    """

    def __init__(
        self,
        calibration_file: Optional[str | Path] = None,
        default_feed_type: str = "tmr",
    ) -> None:
        self.default_feed_type = default_feed_type
        self.calibrations = dict(DEFAULT_CALIBRATIONS)

        if calibration_file:
            self._load_custom_calibrations(Path(calibration_file))

    def _load_custom_calibrations(self, path: Path) -> None:
        """Load custom calibration overrides from JSON."""
        if not path.exists():
            return

        with path.open("r", encoding="utf-8") as f:
            data = json.load(f)

        for key, cal in data.items():
            self.calibrations[key] = DensityCalibration(**cal)

    def estimate(
        self,
        volume_m3: float,
        feed_type: Optional[str] = None,
        moisture_percent: Optional[float] = None,
        confidence: float = 1.0,
    ) -> WeightEstimate:
        """Estimate weight from volume.

        Parameters
        ----------
        volume_m3 : float
            Estimated feed volume in cubic meters.
        feed_type : str | None
            Feed type key (e.g. 'tmr', 'silage'). Uses default if None.
        moisture_percent : float | None
            Current moisture percentage. Uses reference if None.
        confidence : float
            Input confidence from volume estimation.

        Returns
        -------
        WeightEstimate
            Estimated weight in kg with metadata.
        """
        ft = feed_type or self.default_feed_type
        cal = self.calibrations.get(ft)

        if cal is None:
            # Fall back to TMR if unknown feed type
            cal = self.calibrations["tmr"]
            ft = "tmr"

        if moisture_percent is None:
            moisture_percent = cal.reference_moisture

        # Adjust density for moisture
        moisture_delta = moisture_percent - cal.reference_moisture
        density = cal.base_density_kg_m3 + moisture_delta * cal.moisture_coefficient
        density = np.clip(density, cal.min_density, cal.max_density)

        weight_kg = volume_m3 * density
        volume_liters = volume_m3 * 1000.0

        return WeightEstimate(
            weight_kg=round(float(weight_kg), 2),
            volume_liters=round(volume_liters, 2),
            density_kg_per_m3=round(float(density), 1),
            feed_type=cal.feed_type,
            moisture_percent=moisture_percent,
            confidence=confidence * 0.9,  # Slight reduction for density uncertainty
            calibration_source=f"calibration:{ft}",
        )

    def save_calibrations(self, path: str | Path) -> None:
        """Export current calibrations to JSON."""
        out = {}
        for key, cal in self.calibrations.items():
            out[key] = {
                "feed_type": cal.feed_type,
                "base_density_kg_m3": cal.base_density_kg_m3,
                "reference_moisture": cal.reference_moisture,
                "moisture_coefficient": cal.moisture_coefficient,
                "min_density": cal.min_density,
                "max_density": cal.max_density,
            }

        path = Path(path)
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8") as f:
            json.dump(out, f, indent=2, ensure_ascii=False)

