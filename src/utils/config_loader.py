"""Load YAML configuration files with defaults and overrides."""

from pathlib import Path
import yaml


def load_config(path: str | Path, defaults: dict | None = None) -> dict:
    config = dict(defaults or {})
    path = Path(path)
    if path.exists():
        with path.open('r', encoding='utf-8') as f:
            loaded = yaml.safe_load(f) or {}
        config.update(loaded)
    return config

