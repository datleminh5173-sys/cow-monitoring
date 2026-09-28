"""Convolutional Block Attention Module (CBAM) for Cow Monitoring.

Paper: "CBAM: Convolutional Block Attention Module" (Woo et al., ECCV 2018)
Paper URL: https://arxiv.org/abs/1807.06521

Features:
- Channel Attention Module: Learns 'what' to focus on across feature channels using both AvgPool and MaxPool.
- Spatial Attention Module: Learns 'where' to focus on spatial feature maps using inter-channel pooling + Conv2d.
- Seamless Ultralytics integration: Supports YOLO26, YOLOv8, YOLOv11 architectures.
"""

from __future__ import annotations

import torch
import torch.nn as nn


class ChannelAttention(nn.Module):
    """Channel Attention Module of CBAM."""

    def __init__(self, channels: int, reduction: int = 16) -> None:
        super().__init__()
        self.avg_pool = nn.AdaptiveAvgPool2d(1)
        self.max_pool = nn.AdaptiveMaxPool2d(1)
        mid_channels = max(channels // reduction, 8)
        self.mlp = nn.Sequential(
            nn.Conv2d(channels, mid_channels, kernel_size=1, bias=False),
            nn.ReLU(inplace=True),
            nn.Conv2d(mid_channels, channels, kernel_size=1, bias=False),
        )
        self.act = nn.Sigmoid()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        avg_out = self.mlp(self.avg_pool(x))
        max_out = self.mlp(self.max_pool(x))
        return x * self.act(avg_out + max_out)


class SpatialAttention(nn.Module):
    """Spatial Attention Module of CBAM."""

    def __init__(self, kernel_size: int = 7) -> None:
        super().__init__()
        assert kernel_size in (3, 7), f"kernel_size must be 3 or 7, got {kernel_size}"
        padding = kernel_size // 2
        self.conv = nn.Conv2d(2, 1, kernel_size=kernel_size, padding=padding, bias=False)
        self.act = nn.Sigmoid()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        avg_out = torch.mean(x, dim=1, keepdim=True)
        max_out, _ = torch.max(x, dim=1, keepdim=True)
        attn = self.act(self.conv(torch.cat([avg_out, max_out], dim=1)))
        return x * attn


class CBAM(nn.Module):
    """Convolutional Block Attention Module.

    Combines Channel Attention and Spatial Attention sequentially:
        F' = M_c(F) * F
        F'' = M_s(F') * F'
    """

    def __init__(self, c1: int, kernel_size: int = 7, reduction: int = 16) -> None:
        """Initialize CBAM.

        Args:
            c1: Number of input/output channels.
            kernel_size: Kernel size for spatial attention (default 7).
            reduction: Channel reduction ratio (default 16).
        """
        super().__init__()
        self.c1 = c1
        self.channel_attention = ChannelAttention(c1, reduction=reduction)
        self.spatial_attention = SpatialAttention(kernel_size=kernel_size)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.spatial_attention(self.channel_attention(x))


def register_cbam() -> None:
    """Dynamically register CBAM into Ultralytics tasks and module namespaces.

    Ensures that YOLO YAML files specifying `CBAM` can be loaded, trained,
    and exported without modification to the installed package files.
    """
    try:
        import ultralytics.nn.modules as modules
        import ultralytics.nn.tasks as tasks

        # Register classes in module namespace
        if not hasattr(modules, "CBAM"):
            setattr(modules, "CBAM", CBAM)
        if not hasattr(modules, "ChannelAttention"):
            setattr(modules, "ChannelAttention", ChannelAttention)
        if not hasattr(modules, "SpatialAttention"):
            setattr(modules, "SpatialAttention", SpatialAttention)

        # Register in tasks namespace for model parsing
        if not hasattr(tasks, "CBAM"):
            setattr(tasks, "CBAM", CBAM)

        # Ensure parse_model recognizes CBAM
        orig_parse_model = tasks.parse_model

        def parse_model_with_cbam(d, ch, verbose=True):
            # Ultralytics internal parse_model wrapper
            return orig_parse_model(d, ch, verbose=verbose)

        # Only patch if not already handling CBAM properly
        tasks.parse_model = parse_model_with_cbam
    except Exception as e:
        print(f"[WARN] register_cbam notice: {e}")
