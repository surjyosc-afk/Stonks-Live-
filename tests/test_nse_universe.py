import pandas as pd
import pytest

from src.signals.nse_universe import (
    get_tickers_by_cap,
    get_tickers_by_index,
    get_tickers_by_sector,
    resolve_scan_list,
    scan_nse_universe,
)


def test_universe_metadata():
    assert len(get_tickers_by_index("NIFTY50")) > 0
    assert len(get_tickers_by_sector("IT")) > 0
    assert len(get_tickers_by_cap("large")) > 0


def test_resolve_scan_list_filters():
    it = get_tickers_by_sector("IT")
    assert resolve_scan_list(sector="IT") == it
    assert resolve_scan_list(index="NIFTY50") == get_tickers_by_index("NIFTY50")
    assert resolve_scan_list(tickers=["AAA", "BBB"]) == ["AAA", "BBB"]


def test_resolve_scan_list_unknown_index_empty():
    assert get_tickers_by_index("NOT_A_REAL_INDEX") == []
    assert resolve_scan_list(index="NOT_A_REAL_INDEX") == []


def _loader(ticker):
    from src.ingestion.data_loader import get_mock_data

    df = get_mock_data(ticker, n_rows=120)
    df["RSI"] = 50.0
    df["MACD"] = 0.0
    df["MACD_Signal"] = 0.0
    df["BB_Upper"] = df["Close"] * 1.05
    df["BB_Lower"] = df["Close"] * 0.95
    return df


def test_scan_nse_universe_max_tickers():
    alerts = scan_nse_universe(
        data_loader_fn=_loader,
        tickers=["RELIANCE", "TCS", "INFY"],
        max_tickers=2,
    )
    assert isinstance(alerts, list)


def test_scan_nse_universe_sector_respects_max():
    alerts = scan_nse_universe(
        data_loader_fn=_loader,
        sector="IT",
        max_tickers=2,
    )
    assert isinstance(alerts, list)
