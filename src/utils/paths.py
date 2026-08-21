"""Project path constants and helpers."""

from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = PROJECT_ROOT / 'data'
MODELS_DIR = PROJECT_ROOT / 'models'
RUNS_DIR = PROJECT_ROOT / 'runs'
CONFIGS_DIR = PROJECT_ROOT / 'configs'
STORAGE_DIR = PROJECT_ROOT / 'storage'

