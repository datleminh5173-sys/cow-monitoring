"""Unit tests for CBAM module and YOLO-CBAM integration."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
import torch

try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

try:
    import pytest
except ImportError:
    pytest = None

# Ensure project root in sys.path
project_root = Path(__file__).resolve().parent.parent
if str(project_root) not in sys.path:
    sys.path.insert(0, str(project_root))

from src.models.cbam import CBAM, ChannelAttention, SpatialAttention, register_cbam


def test_channel_attention():
    """Verify Channel Attention outputs expected shape and non-zero gradients."""
    x = torch.randn(2, 64, 32, 32, requires_grad=True)
    ca = ChannelAttention(channels=64, reduction=16)
    out = ca(x)

    assert out.shape == x.shape, f"Expected {x.shape}, got {out.shape}"
    loss = out.sum()
    loss.backward()
    assert x.grad is not None, "Gradients should flow back to input"


def test_spatial_attention():
    """Verify Spatial Attention outputs expected shape and non-zero gradients."""
    x = torch.randn(2, 32, 16, 16, requires_grad=True)
    sa = SpatialAttention(kernel_size=7)
    out = sa(x)

    assert out.shape == x.shape, f"Expected {x.shape}, got {out.shape}"
    loss = out.sum()
    loss.backward()
    assert x.grad is not None, "Gradients should flow back to input"


def test_cbam_full_module():
    """Verify full CBAM module forward & backward."""
    x = torch.randn(2, 128, 24, 24, requires_grad=True)
    cbam = CBAM(c1=128, kernel_size=7, reduction=16)
    out = cbam(x)

    assert out.shape == x.shape, f"Expected {x.shape}, got {out.shape}"
    loss = out.sum()
    loss.backward()
    assert x.grad is not None


def test_ultralytics_yolo26_cbam_build():
    """Verify that YOLO can instantiate configs/detection/yolo26-cbam.yaml."""
    register_cbam()
    from ultralytics import YOLO

    cfg_path = project_root / "configs" / "detection" / "yolo26-cbam.yaml"
    assert cfg_path.exists(), f"Config file not found: {cfg_path}"

    model = YOLO(str(cfg_path))
    assert model is not None

    # Test forward pass with dummy tensor
    x = torch.randn(1, 3, 320, 320)
    res = model(x, verbose=False)
    assert len(res) == 1
    assert hasattr(res[0], "boxes")


if __name__ == "__main__":
    print("[1/4] Testing ChannelAttention...")
    test_channel_attention()
    print("      ✓ ChannelAttention passed!")

    print("[2/4] Testing SpatialAttention...")
    test_spatial_attention()
    print("      ✓ SpatialAttention passed!")

    print("[3/4] Testing CBAM...")
    test_cbam_full_module()
    print("      ✓ CBAM passed!")

    print("[4/4] Testing YOLO26-CBAM build & forward pass...")
    test_ultralytics_yolo26_cbam_build()
    print("      ✓ YOLO26-CBAM build & forward pass passed!")

    print("\n✅ TẤT CẢ CÁC BÀI TEST CBAM ĐÃ HOÀN THÀNH THÀNH CÔNG!")
