import numpy as np
import pandas as pd
import pytest

from src.backtesting.backtester import (
    _compute_stats,
    _forward_return,
    get_pattern_success_rates,
    run_full_backtest,
)


def test_compute_stats_empty():
    stats = _compute_stats([], "test_pattern")
    assert stats["total_signals"] == 0
    assert stats["verdict"] == "Insufficient data"


def test_compute_stats_mixed_returns():
    stats = _compute_stats([5.0, -2.0, 3.0, -1.0], "p")
    assert stats["total_signals"] == 4
    assert stats["win_rate"] == 50.0
    assert stats["avg_return"] == pytest.approx(1.25)
    assert stats["best_trade"] == 5.0
    assert stats["worst_trade"] == -2.0


def test_forward_return(ohlcv_df):
    df = ohlcv_df.copy()
    df.index = df.index.strftime("%Y-%m-%d")
    df.index = pd.to_datetime(df.index)
    ret = _forward_return(df, str(df.index[10].date()), holding_days=5)
    assert ret is not None
    expected = (df["Close"].iloc[15] - df["Close"].iloc[10]) / df["Close"].iloc[10] * 100
    assert ret == pytest.approx(round(expected, 4))


def test_forward_return_past_end_returns_none(ohlcv_df):
    df = ohlcv_df.copy()
    df.index = pd.to_datetime(df.index.strftime("%Y-%m-%d"))
    ret = _forward_return(df, str(df.index[-1].date()), holding_days=10)
    assert ret is None


def test_run_full_backtest_structure(ohlcv_df):
    df = ohlcv_df.copy()
    # give detectors the columns they may expect
    df["RSI"] = 50.0
    df["MACD"] = 0.0
    df["MACD_Signal"] = 0.0
    df["BB_Upper"] = df["Close"] * 1.05
    df["BB_Lower"] = df["Close"] * 0.95
    result = run_full_backtest(df, "TEST", holding_days=5)
    assert result["ticker"] == "TEST"
    assert result["holding_days"] == 5
    assert set(result["patterns"].keys()) == {
        "bullish_breakout",
        "bullish_reversal",
        "head_and_shoulders",
    }
    for stats in result["patterns"].values():
        assert "win_rate" in stats and "total_signals" in stats


def test_get_pattern_success_rates(ohlcv_df):
    df = ohlcv_df.copy()
    df["RSI"] = 50.0
    df["MACD"] = 0.0
    df["MACD_Signal"] = 0.0
    df["BB_Upper"] = df["Close"] * 1.05
    df["BB_Lower"] = df["Close"] * 0.95
    rates = get_pattern_success_rates(df, "TEST", holding_days=5)
    assert len(rates) == 3
    for r in rates:
        assert {"pattern", "win_rate_pct", "avg_return_pct",
                "total_signals", "verdict"} <= set(r.keys())
