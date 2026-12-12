from datetime import datetime, timedelta

import pandas as pd
import pytest

import src.filings.filings as filings


def _bulk_df():
    return pd.DataFrame([
        {"date": "2026-12-10", "symbol": "TEST", "name": "Test Co",
         "client": "Client A", "buy_sell": "B", "quantity": 1000, "price": 500.0},
        {"date": "2026-12-10", "symbol": "TEST", "name": "Test Co",
         "client": "Client B", "buy_sell": "S", "quantity": 2000, "price": 510.0},
        {"date": "2026-12-10", "symbol": "OTHER", "name": "Other",
         "client": "Client C", "buy_sell": "B", "quantity": 500, "price": 100.0},
    ])


def _insider_df():
    return pd.DataFrame([
        {"date": "2026-12-09", "symbol": "TEST", "name": "Test Co",
         "person": "Director X", "transaction_type": "Buy",
         "quantity": 5000, "price": 490.0, "post_holding_pct": 0.5},
    ])


def _announce_df():
    return pd.DataFrame([
        {"date": "2026-12-10", "symbol": "TEST", "headline": "Test declares dividend",
         "category": "Corp. Action"},
        {"date": "2026-12-10", "symbol": "TEST", "headline": "Unrelated update",
         "category": "Company Update"},
    ])


@pytest.fixture
def patched_filing_fetchers(monkeypatch):
    def fake_fetch(option_type, *args, **kwargs):
        if option_type == "bulk_deals":
            return _bulk_df()
        return filings._empty_bulk_df()

    monkeypatch.setattr(filings, "_fetch_large_deals", fake_fetch)
    monkeypatch.setattr(
        filings, "fetch_insider_trades", lambda **k: _insider_df()
    )
    monkeypatch.setattr(
        filings, "fetch_corporate_announcements", lambda **k: _announce_df()
    )


def test_generate_filing_signals(patched_filing_fetchers):
    signals = filings.generate_filing_signals("TEST")
    types = [s["type"] for s in signals]
    assert "bulk_block_deal" in types
    assert "insider_trade" in types
    assert "corporate_announcement" in types
    for s in signals:
        assert {"type", "description", "score", "date"} <= set(s.keys())


def test_generate_filing_signals_scores(patched_filing_fetchers):
    signals = filings.generate_filing_signals("TEST")
    deals = [s for s in signals if s["type"] == "bulk_block_deal"]
    # buy=+0.3, sell=-0.3, OTHER ticker excluded → 2 deal signals
    assert len(deals) == 2
    assert sorted(s["score"] for s in deals) == [-0.3, 0.3]
    insider = [s for s in signals if s["type"] == "insider_trade"]
    assert insider[0]["score"] == 0.4
    # dividend headline → +0.3, unrelated → 0.0
    ann = [s for s in signals if s["type"] == "corporate_announcement"]
    assert sorted(s["score"] for s in ann) == [0.0, 0.3]


def test_empty_fetch_schemas():
    assert list(filings._empty_bulk_df().columns) == [
        "date", "symbol", "name", "client", "buy_sell", "quantity", "price",
    ]
    assert "transaction_type" in filings._empty_insider_df().columns
