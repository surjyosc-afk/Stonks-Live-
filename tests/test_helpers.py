import pytest

from src.utils.helpers import (
    get_date_range,
    resolve_path,
    validate_ohlcv_columns,
    ensure_dir,
    get_config,
)


def test_get_date_range_valid():
    rng = get_date_range("1y")
    assert rng["start"] < rng["end"]
    assert len(rng["start"]) == 10 and len(rng["end"]) == 10


def test_get_date_range_invalid():
    with pytest.raises(ValueError):
        get_date_range("banana")


def test_validate_ohlcv_columns():
    assert validate_ohlcv_columns(["Open", "High", "Low", "Close", "Volume"])
    assert not validate_ohlcv_columns(["Open", "High", "Low", "Close"])


def test_resolve_path():
    p = resolve_path("config/config.yaml")
    assert p.is_absolute()
    assert p.exists()


def test_ensure_dir(tmp_path):
    d = ensure_dir(str(tmp_path / "a" / "b"))
    assert d.is_dir()


def test_get_config_has_api_section():
    cfg = get_config()
    assert "api" in cfg
