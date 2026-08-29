"""View a NumPy thermal array without converting it to an image file.

Usage:
    python scripts/view_npy.py path\to\sample.npy
"""

from __future__ import annotations

import argparse
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np


def normalize(values: np.ndarray) -> np.ndarray:
    values = np.asarray(values, dtype=np.float32)
    low = float(np.nanmin(values))
    high = float(np.nanmax(values))
    if high <= low:
        return np.zeros_like(values, dtype=np.float32)
    return (values - low) / (high - low)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path, help="Path to a .npy file")
    args = parser.parse_args()

    array = np.load(args.path, allow_pickle=False)
    print(
        f"file={args.path}\nshape={array.shape} dtype={array.dtype} "
        f"min={np.nanmin(array):.5f} max={np.nanmax(array):.5f}"
    )

    if array.ndim == 3 and array.shape[-1] in (3, 4):
        rgb = normalize(array)
        gray = normalize(array[..., :3].mean(axis=-1))
        figure, axes = plt.subplots(1, 2, figsize=(11, 5))
        axes[0].imshow(rgb)
        axes[0].set_title("Stored array")
        axes[1].imshow(gray, cmap="jet", vmin=0.0, vmax=1.0)
        axes[1].set_title("Thermal heatmap (blue → red)")
    else:
        figure, axis = plt.subplots(figsize=(7, 6))
        axis.imshow(normalize(array), cmap="jet", vmin=0.0, vmax=1.0)
        axis.set_title("Thermal heatmap (blue → red)")

    for axis in np.atleast_1d(axes if "axes" in locals() else axis):
        axis.axis("off")
    figure.suptitle(args.path.name)
    figure.tight_layout()
    plt.show()


if __name__ == "__main__":
    main()
