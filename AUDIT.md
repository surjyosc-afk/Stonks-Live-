# Stonks — Audit Report: What Works, What Doesn't, What's Needed

_Date: 2026-12-12_

## ✅ What works (verified)

| Component | Status | Evidence |
|---|---|---|
| Test suite | ✅ 43/43 passing, fully offline | `python -m pytest tests -q` (~18–35s) |
| Notebook pipeline | ✅ Executes end-to-end | 16 cells, 0 errors; saves `lstm_model.pt`, `scaler.pkl`, CSVs |
| LSTM inference | ✅ Produces predictions | `predict_next_price()` on processed data; `/predict` live verified |
| FinBERT sentiment | ✅ Batched, fast | 30 texts in ~2.9s; `/sentiment` verified |
| Pattern detection | ✅ S/R, breakouts, reversals, H&S | `/patterns` live verified on RELIANCE |
| Opportunity radar | ✅ Composite scoring | `/signals` mock + live verified |
| Universe scanning | ✅ Filters + `max_tickers` | sector/index/cap filters, unknown index → `[]` |
| Backtesting | ✅ Runs, returns stats | `/backtest` verified; ~0.18s on 220 bars |
| Filings signals | ✅ Parses live NSE/BSE data | bulk deals (877 rows), block deals, insider trades, BSE announcements |
| API | ✅ 9 endpoints + hardening | auth (401/200 verified), rate limit (429 verified), CORS config, TTL cache |
| Data ingestion | ✅ Alpha Vantage primary | Live fetch verified: `RELIANCE.BSE` → 100 rows; Yahoo gated OFF by default |
| Config/docs | ✅ | `config.yaml` knobs, README, AGENTS.md, requirements.txt (UTF-8, pinned) |

## ⚠️ What works but with limitations

| Component | Limitation |
|---|---|
| LSTM model | Trained on ~100 compact AV bars (free tier) — metrics (RMSE/MAPE) are indicative only, not meaningful accuracy |
| `/predict` on short histories | Needs ≥60 feature rows after indicator dropna; very short periods can 500 |
| Universe live scans | AV free tier = 25 req/day; a 50-ticker scan uses ~2 days of quota. Mitigated by `max_tickers` + cache |
| Filings endpoints | Work but slow (~30s first call; cached after). Depend on unofficial NSE/BSE endpoints |
| Backtester | Approximate: trailing-window detection + forward returns; no costs/slippage/portfolio sim |
| Root `*.py` files | Intentional thin shims to `src/` — do not add logic there |

## ❌ What doesn't work / is broken

| Item | Detail |
|---|---|
| FYERS integration | **Not implemented** — `.env` has placeholder `FYERS_*` vars but zero client code exists |
| Full-history daily data | AV free tier rejects `outputsize=full`/adjusted endpoints → capped at ~100 bars unless premium key or `allow_yahoo_fallback: true` |
| Real-time data | None — daily/intraday bars only, no WebSocket/feed |
| Model validation | No walk-forward / out-of-sample rigor; single train/test split |

## 🔧 What's required (to fix the gaps)

1. **Better data** — premium AV key, another market-data provider, or set `data.allow_yahoo_fallback: true` for deeper history.
2. **Model rigor** — time-series-aware splits, walk-forward validation, possibly multi-ticker training (notebook changes).
3. **Backtest realism** — transaction costs, slippage, portfolio-level simulation (`backtester.py`).
4. **Filings resilience** — response-schema validation + alerting for when NSE/BSE endpoints change.
5. **Rate-limit budgeting** — persisted cache or request budgeting for live universe scans.
6. **CI** — GitHub Action running `pytest tests -q`.
7. **Cleanup** — fix `datetime.utcnow()` deprecation (`opportunity_radar.py`), `dropna(inplace=True)` (`app.py:271`), delete stray `{src...` artifact dirs.

## 🚫 What isn't needed

- **No changes required** to `finbert_sentiment.py`, `model_pipeline.ipynb`, `predictor.py`, `pattern_detection.py`, `nse_universe.py`, `opportunity_radar.py` for correct operation — they run as verified.
- **No new dependencies** needed for current functionality.
- **FYERS** can be ignored/removed from `.env` unless real-time data is actually wanted.
- **Yahoo Finance** stays disabled by default per requirement; it's an opt-in fallback only.
