# Compliance, Prototype & Model Risk Disclosure

**Effective Date:** December 2026  
**Platform:** STONKS™ — NSE Equity Intelligence Workbench  
**Developers / Maintainers:** Ojyrus & HASHR

---

## 1. Prototype & Research-Only Status

STONKS™ is an **early-stage analytical and educational software prototype**. It is designed solely to demonstrate how quantitative indicators, machine-learning models, natural-language sentiment analysis, and exchange disclosures can be organized into an explainable research workflow.

- **Not SEBI-Registered:** Neither STONKS™ nor its authors (Ojyrus & HASHR) are registered with the Securities and Exchange Board of India (SEBI) as an Investment Adviser (IA) or Research Analyst (RA), nor with any other financial regulatory authority.
- **No Investment Advice:** Nothing displayed in the application, API responses, documentation, or example outputs constitutes personalized financial, investment, tax, or legal advice, or a solicitation to buy, sell, or hold any security.
- **No Brokerage or Order Execution:** STONKS™ does **not** connect to any broker, does **not** place or route orders, and does **not** execute real-time intraday trades.

---

## 2. Model & Methodology Limitations

Every automated output in STONKS™ is clearly separated from observed historical market prices and carries material limitations:

1. **PyTorch LSTM Price Forecasts (`/predict`):**
   - Trained on a single-ticker historical series (`model_pipeline.ipynb`) using a 60-bar lookback window.
   - Free-tier Alpha Vantage market data provides ~100 compact daily bars, meaning training/validation metrics (e.g., RMSE/MAPE) are **indicative only** and do not imply predictive accuracy.
   - Forecasts are statistical estimates, never guarantees of future prices.
2. **FinBERT Financial Sentiment (`/sentiment`):**
   - Uses `ProsusAI/finbert` to score positive, negative, and neutral probabilities in text.
   - Language tone does not guarantee market direction or price reaction.
3. **Algorithmic Pattern Detection & Backtesting (`/patterns`, `/backtest`):**
   - Backtesting evaluates trailing-window pattern detections against forward returns without transaction costs, slippage, taxes, liquidity constraints, or portfolio-level risk simulation.
   - Historical win rates are **not** a probability or guarantee of future returns.
4. **Corporate Filings (`/filings`):**
   - Relies on public NSE/BSE endpoints for bulk/block deals, insider trades, and announcements; availability and schemas depend on external exchange endpoints.
5. **Backend Mock Mode (`use_mock=true`):**
   - Generates deterministic synthetic OHLCV/sentiment data solely for offline demos and testing. Always verify that **Backend Mock Mode** is unchecked before inspecting live data.

---

## 3. User Responsibility

By using STONKS™, you acknowledge that all investment decisions carry risk of capital loss, that you will perform independent due diligence, and that you will consult a qualified, SEBI-registered financial professional before making any investment decision.
