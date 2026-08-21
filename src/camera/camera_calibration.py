"""Camera intrinsic/extrinsic calibration utilities."""

from __future__ import annotations
from pathlib import Path
from typing import Optional
import numpy as np
import yaml


class CameraCalibration:
    def __init__(self, calibration_file: Optional[str | Path] = None):
        self.intrinsic_matrix: Optional[np.ndarray] = None
        self.distortion_coeffs: Optional[np.ndarray] = None
        if calibration_file:
            self.load(Path(calibration_file))

    def load(self, path: Path) -> None:
        with path.open('r') as f:
            data = yaml.safe_load(f)
        if 'intrinsic_matrix' in data:
            self.intrinsic_matrix = np.array(data['intrinsic_matrix'], dtype=np.float64)
        if 'distortion_coeffs' in data:
            self.distortion_coeffs = np.array(data['distortion_coeffs'], dtype=np.float64)

