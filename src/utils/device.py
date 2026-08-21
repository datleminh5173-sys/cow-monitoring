"""GPU/CUDA device utilities."""

import os


def setup_gpu(device: str = '0') -> str:
    os.environ['PYTORCH_CUDA_ALLOC_CONF'] = 'expandable_segments:True'
    os.environ['CUDA_VISIBLE_DEVICES'] = device
    return device


def get_device_info() -> dict:
    try:
        import torch
        if torch.cuda.is_available():
            return {
                'available': True,
                'name': torch.cuda.get_device_name(0),
                'memory_gb': round(torch.cuda.get_device_properties(0).total_mem / 1e9, 1),
            }
    except ImportError:
        pass
    return {'available': False, 'name': 'CPU', 'memory_gb': 0}

