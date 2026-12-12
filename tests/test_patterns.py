import numpy as np
import pandas as pd

from src.technicals.pattern_detection import (
    find_support_resistance,
    get_all_patterns,
    detect_breakouts,
    detect_trend_reversals,
    detect_head_and_shoulders,
)


def test_find_support_resistance_returns_levels(ohlcv_df):
    df = ohlcv_df.copy()
    df["RSI"] = 50.0
    df["MACD"] = 0.0
    df["MACD_Signal"] = 0.0
    df["BB_Upper"] = df["Close"] * 1.05
    df["BB_Lower"] = df["Close"] * 0.95
    sr = find_support_resistance(df)
    assert "support" in sr and "resistance" in sr
    assert isinstance(sr["support"], list)
    assert isinstance(sr["resistance"], list)
    for lvl in sr["support"] + sr["resistance"]:
        assert isinstance(lvl, float)


def test_get_all_patterns_keys(ohlcv_df):
    df = ohlcv_df.copy()
    df["RSI"] = 50.0
    df["MACD"] = 0.0
    df["MACD_Signal"] = 0.0
    df["BB_Upper"] = df["Close"] * 1.05
    df["BB_Lower"] = df["Close"] * 0.95
    result = get_all_patterns(df)
    assert set(result.keys()) == {
        "support_resistance",
        "breakouts",
        "trend_reversals",
        "head_and_shoulders",
    }
    assert isinstance(result["breakouts"], list)
    assert isinstance(result["trend_reversals"], list)


def test_detectors_accept_minimal_ohlcv(ohlcv_df):
    """Detectors should not crash on plain OHLCV data."""
    assert isinstance(detect_breakouts(ohlcv_df), list)
    assert isinstance(detect_trend_reversals(ohlcv_df), list)
    assert isinstance(detect_head_and_shoulders(ohlcv_df), list)
