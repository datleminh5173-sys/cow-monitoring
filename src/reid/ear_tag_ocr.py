"""OCR for reading text/numbers on detected ear tags."""

from __future__ import annotations
import numpy as np


class EarTagOCR:
    def read(self, tag_crop: np.ndarray) -> str:
        """Read text from an ear tag crop image."""
        raise NotImplementedError('OCR pipeline not yet configured')

