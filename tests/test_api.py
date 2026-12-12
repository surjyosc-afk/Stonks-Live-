import pytest
from fastapi.testclient import TestClient

from src.api.app import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_sentiment_mock():
    r = client.post("/sentiment", json={"texts": ["great earnings"], "use_mock": True})
    assert r.status_code == 200
    body = r.json()
    assert "composite_signal" in body
    assert "signal_label" in body


def test_sentiment_empty_texts_rejected():
    r = client.post("/sentiment", json={"texts": []})
    assert r.status_code == 400


def test_signals_mock():
    r = client.get("/signals/TEST?use_mock=true&include_news=false")
    assert r.status_code == 200
    body = r.json()
    assert body["ticker"] == "TEST"


def test_patterns_mock():
    r = client.get("/patterns/TEST?use_mock=true&include_backtest=false")
    assert r.status_code == 200
    body = r.json()
    assert "support" in body and "resistance" in body


def test_universe_scan_mock_respects_max_tickers():
    r = client.get("/universe/scan?use_mock=true&max_tickers=2")
    assert r.status_code == 200
    body = r.json()
    assert body["tickers_scanned"] <= 2


def test_universe_sector_mock():
    r = client.get("/universe/sector/IT?use_mock=true&max_tickers=2")
    assert r.status_code == 200
    body = r.json()
    assert body["total_stocks"] <= 2


def test_backtest_mock():
    r = client.get("/backtest/TEST?use_mock=true&period=1y&holding_days=5")
    assert r.status_code == 200
    body = r.json()
    assert "patterns" in body or "results" in body or "ticker" in body
