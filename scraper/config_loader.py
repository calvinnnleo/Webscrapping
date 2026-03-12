from __future__ import annotations

from pathlib import Path
import yaml  # type: ignore  # pip install pyyaml
from config_schema import SourcesRootConfig  # type: ignore


class ConfigLoadError(RuntimeError):
    pass


def load_sources_config(path: str | Path) -> SourcesRootConfig:
    p = Path(path)
    if not p.exists():
        raise ConfigLoadError(f"Config file not found: {p}")

    try:
        raw = yaml.safe_load(p.read_text(encoding="utf-8"))
    except Exception as e:
        raise ConfigLoadError(f"Failed to read YAML: {e}") from e

    try:
        return SourcesRootConfig.model_validate(raw)
    except Exception as e:
        raise ConfigLoadError(f"Config validation error: {e}") from e
