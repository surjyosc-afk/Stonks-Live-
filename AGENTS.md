# Agent Notes — Stonks

## Environment
- Python 3.12, Windows. Install deps with `pip install -r requirements.txt` (UTF-8, curated pins — do not re-freeze blindly).
- Market data: `fetch_nse_data()` prefers **Yahoo Finance** (`{ticker}.NS`) for 1d/1wk/1mo bars, falls back to Alpha Vantage (free tier: compact daily only, no adjusted/full). Intraday intervals go to Alpha Vantage only.
- `.env` needs `ALPHAVANTAGE_API_KEY`; `API_KEY` optional (enables `X-API-Key` auth when set). `FYERS_*` vars are unused placeholders — no FYERS client code exists.

## Commands
- Tests: `python -m pytest tests -q` (43 tests, fully offline; live-data tests skip without artefacts).
- API: `python -m uvicorn src.api.app:app --host 0.0.0.0 --port 8000`
- Notebook: `jupyter nbconvert --to notebook --execute --inplace notebooks/model_pipeline.ipynb --ExecutePreprocessor.kernel_name=python3` — the saved kernelspec (`venv311`/`stonks`) points to a nonexistent `.venv`; always pass `kernel_name=python3` headlessly.

## Conventions
- Training/feature engineering lives ONLY in `notebooks/model_pipeline.ipynb`; inference code in `src/` must reuse its exact feature columns (`EXPECTED_FEATURE_COLUMNS` in `src/features/feature_utils.py`).
- Root-level `helpers.py`, `feature_utils.py`, `finbert_sentiment.py`, `opportunity_radar.py`, `pattern_detection.py`, `predictor.py` are thin shims re-exporting `src/` — edit `src/`, never the shims.
- API security knobs are in `config/config.yaml` → `api:` (`cors_origins`, `require_api_key`, `rate_limit_per_minute`, `cache_ttl_seconds`); `CORS_ORIGINS`/`API_KEY` env vars override.
- Universe scans are rate-limit prone: always pass `max_tickers` for live scans; use `use_mock=true` for tests/demos.
- Filings endpoints are slow (~30s); responses are TTL-cached (`cache_ttl_seconds`).

## Known limitations
- LSTM is single-ticker, heuristic signals; backtesting is approximate (trailing-window pattern detection + forward returns), not a full simulation.
- Free-tier data limits mean model quality metrics (RMSE/MAPE) are indicative only.
- `datetime.utcnow()` deprecation warnings exist in `opportunity_radar.py` (cosmetic).
