import { FormEvent, useEffect, useState } from "react";
import { createApiClient } from "../api/client";
import {
  ErrorBanner,
  badgeClass,
  formatINR,
  formatNum,
  formatSigned,
} from "../components/Formatters";
import { InfoTip } from "../components/ui/InfoTip";
import { SkeletonPanel } from "../components/ui/Skeleton";
import type {
  BacktestResponse,
  FilingsResponse,
  PatternResponse,
  PredictResponse,
  SignalResponse,
} from "../types/api";

interface StockResearchPageProps {
  client: ReturnType<typeof createApiClient>;
  initialTicker?: string;
  autoRun?: boolean;
  mode?: "workbench" | "detail";
  onBack?: () => void;
  onOpenDetail?: (ticker: string) => void;
}

type ResearchTab = "overview" | "forecast" | "patterns" | "filings";

const TAB_ORDER: Record<ResearchTab, number> = {
  overview: 0,
  forecast: 1,
  patterns: 2,
  filings: 3,
};

const PERIOD_OPTIONS = [
  { value: "1y", label: "1 Year (Recommended)" },
  { value: "2y", label: "2 Years" },
  { value: "5y", label: "5 Years" },
  { value: "6mo", label: "6 Months" },
  { value: "3mo", label: "3 Months (No LSTM)" },
];

const POPULAR_TICKERS = [
  "RELIANCE",
  "TCS",
  "HDFCBANK",
  "INFY",
  "ICICIBANK",
  "SBIN",
];

export function StockResearchPage({
  client,
  initialTicker = "RELIANCE",
  autoRun = false,
  mode = "workbench",
  onBack,
  onOpenDetail,
}: StockResearchPageProps) {
  const [ticker, setTicker] = useState(initialTicker);
  const [period, setPeriod] = useState("1y");
  const [holdingDays, setHoldingDays] = useState(10);
  const [useMock, setUseMock] = useState(false);
  const [includeNews, setIncludeNews] = useState(true);
  const [includeBacktest, setIncludeBacktest] = useState(true);
  const [showOptions, setShowOptions] = useState(false);
  const [activeTab, setActiveTab] = useState<ResearchTab>("overview");
  const [tabDir, setTabDir] = useState<"slide-right" | "slide-left">("slide-right");

  function switchTab(next: ResearchTab) {
    setTabDir(TAB_ORDER[next] < TAB_ORDER[activeTab] ? "slide-left" : "slide-right");
    setActiveTab(next);
  }

  const [loading, setLoading] = useState(false);
  const [filingsLoading, setFilingsLoading] = useState(false);

  const [signals, setSignals] = useState<SignalResponse | null>(null);
  const [prediction, setPrediction] = useState<PredictResponse | null>(null);
  const [patterns, setPatterns] = useState<PatternResponse | null>(null);
  const [backtest, setBacktest] = useState<BacktestResponse | null>(null);
  const [filings, setFilings] = useState<FilingsResponse | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedLevelIdx, setSelectedLevelIdx] = useState<number | null>(null);

  async function runAnalysis(targetTicker: string) {
    const clean = targetTicker.trim().toUpperCase();
    if (!clean) return;
    setTicker(clean);
    setLoading(true);
    setErrors({});

    const nextErrors: Record<string, string> = {};

    const [sigRes, predRes, patRes, btRes] = await Promise.allSettled([
      client.getSignals(clean, {
        period,
        use_mock: useMock,
        include_news: includeNews,
      }),
      client.predict({ ticker: clean, period, use_mock: useMock }),
      client.getPatterns(clean, {
        period,
        use_mock: useMock,
        include_backtest: includeBacktest,
      }),
      client.getBacktest(clean, {
        period: period === "3mo" || period === "6mo" ? "1y" : period,
        holding_days: holdingDays,
        use_mock: useMock,
      }),
    ]);

    if (sigRes.status === "fulfilled") {
      setSignals(sigRes.value);
    } else {
      setSignals(null);
      nextErrors.signals =
        sigRes.reason instanceof Error ? sigRes.reason.message : "Failed";
    }

    if (predRes.status === "fulfilled") {
      setPrediction(predRes.value);
    } else {
      setPrediction(null);
      nextErrors.predict =
        predRes.reason instanceof Error ? predRes.reason.message : "Failed";
    }

    if (patRes.status === "fulfilled") {
      setPatterns(patRes.value);
    } else {
      setPatterns(null);
      nextErrors.patterns =
        patRes.reason instanceof Error ? patRes.reason.message : "Failed";
    }

    if (btRes.status === "fulfilled") {
      setBacktest(btRes.value);
    } else {
      setBacktest(null);
      nextErrors.backtest =
        btRes.reason instanceof Error ? btRes.reason.message : "Failed";
    }

    setErrors(nextErrors);
    setLoading(false);
  }

  useEffect(() => {
    if (autoRun && initialTicker) {
      void runAnalysis(initialTicker);
    }
  }, [autoRun, initialTicker]);

  async function loadFilings() {
    const clean = ticker.trim().toUpperCase();
    if (!clean) return;
    setFilingsLoading(true);
    switchTab("filings");
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.filings;
      return copy;
    });
    try {
      const res = await client.getFilings(clean);
      setFilings(res);
    } catch (err) {
      setFilings(null);
      setErrors((prev) => ({
        ...prev,
        filings: err instanceof Error ? err.message : "Failed to load filings",
      }));
    } finally {
      setFilingsLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runAnalysis(ticker);
  }

  const predDelta =
    prediction !== null
      ? prediction.predicted_price - prediction.current_price
      : null;
  const predDeltaPct =
    prediction !== null && prediction.current_price !== 0
      ? ((prediction.predicted_price - prediction.current_price) /
          prediction.current_price) *
        100
      : null;

  const ladderPoints: { label: string; price: number; color: string }[] = [];
  if (patterns) {
    patterns.support.forEach((p, idx) =>
      ladderPoints.push({ label: `S${idx + 1}`, price: p, color: "#42c99a" })
    );
    patterns.resistance.forEach((p, idx) =>
      ladderPoints.push({ label: `R${idx + 1}`, price: p, color: "#e47778" })
    );
  }
  if (signals) {
    ladderPoints.push({
      label: "Spot",
      price: signals.current_price,
      color: "#e8edf3",
    });
  } else if (prediction) {
    ladderPoints.push({
      label: "Spot",
      price: prediction.current_price,
      color: "#e8edf3",
    });
  }
  if (prediction) {
    ladderPoints.push({
      label: "LSTM",
      price: prediction.predicted_price,
      color: "#55c7f2",
    });
  }
  const ladderMin =
    ladderPoints.length > 0
      ? Math.min(...ladderPoints.map((pt) => pt.price))
      : 0;
  const ladderMax =
    ladderPoints.length > 0
      ? Math.max(...ladderPoints.map((pt) => pt.price))
      : 0;
  const ladderSpan = ladderMax - ladderMin;
  const sortedLadder = ladderPoints.slice().sort((a, b) => a.price - b.price);
  const activeLadderPoint =
    selectedLevelIdx !== null && sortedLadder[selectedLevelIdx]
      ? sortedLadder[selectedLevelIdx]
      : sortedLadder.find((pt) => pt.label === "Spot") ?? sortedLadder[0] ?? null;
  const spotPriceForLadder =
    signals?.current_price ?? prediction?.current_price ?? null;

  return (
    <div className="container main-content animate-in">
      <section className="route-hero">
        <header className="route-hero-head">
          <div>
            <div className="page-kicker">
              {mode === "detail"
                ? "INDIVIDUAL STOCK RESEARCH"
                : "STOCK WORKBENCH"}
            </div>
            <h1 className="page-title">
              {mode === "detail"
                ? `${ticker} company research`
                : "NSE equity research workstation"}
            </h1>
            <p className="page-desc">
              Analyze any NSE-listed stock across composite signals, PyTorch LSTM
              price estimation, technical chart patterns, historical backtests
              and corporate filings.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {mode === "detail" && onBack && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onBack}
              >
                &larr; Back to workbench
              </button>
            )}
            {mode === "workbench" && onOpenDetail && (signals || prediction) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onOpenDetail(ticker)}
              >
                Open dedicated research view &rarr;
              </button>
            )}
          </div>
        </header>

        {/* Primary Search Toolbar */}
        <form className="toolbar" onSubmit={handleSubmit}>
        <div className="field" style={{ flex: "1 1 200px", maxWidth: 260 }}>
          <label htmlFor="wb-ticker">NSE Stock Symbol</label>
          <input
            id="wb-ticker"
            list="nse-ticker-suggestions"
            className="input mono"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            placeholder="e.g. RELIANCE, TCS, INFY"
          />
          <datalist id="nse-ticker-suggestions">
            {POPULAR_TICKERS.map((sym) => (
              <option key={sym} value={sym} />
            ))}
          </datalist>
        </div>

        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Analyzing..." : "Analyze Ticker"}
        </button>

        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => void loadFilings()}
          disabled={filingsLoading}
        >
          {filingsLoading ? "Fetching Filings (~30s)..." : "Fetch Filings"}
        </button>

        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => setShowOptions((prev) => !prev)}
        >
          {showOptions ? "Hide Options" : "Options"}
        </button>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 6,
            width: "100%",
            paddingTop: 10,
            borderTop: "1px solid var(--border)",
          }}
        >
          <span className="panel-meta">Quick Select:</span>
          {POPULAR_TICKERS.map((sym) => (
            <button
              key={sym}
              type="button"
              className={`chip-btn ${ticker === sym ? "active" : ""}`}
              onClick={() => void runAnalysis(sym)}
            >
              {sym}
            </button>
          ))}
        </div>
      </form>
      </section>

      {showOptions && (
        <div className="toolbar" style={{ marginTop: -8 }}>
          <div className="field">
            <label htmlFor="wb-period">History Window</label>
            <select
              id="wb-period"
              className="select"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              {PERIOD_OPTIONS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="wb-holding">Backtest Hold (Days)</label>
            <input
              id="wb-holding"
              type="number"
              min={1}
              max={60}
              className="input num"
              value={holdingDays}
              onChange={(e) => setHoldingDays(Number(e.target.value) || 10)}
              style={{ width: 95 }}
            />
          </div>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={includeNews}
              onChange={(e) => setIncludeNews(e.target.checked)}
            />
            Include News Sentiment
          </label>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={includeBacktest}
              onChange={(e) => setIncludeBacktest(e.target.checked)}
            />
            Pattern Backtest
          </label>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={useMock}
              onChange={(e) => setUseMock(e.target.checked)}
            />
            Backend Mock Mode
          </label>
        </div>
      )}

      {period === "3mo" && (
        <div className="info-banner">
          <strong>Period note:</strong> LSTM forecasting requires at least 60
          bars after technical indicator warmup. Use <code>1 Year</code> or
          longer for live <code>/predict</code> estimates.
        </div>
      )}

      <div className="compliance-banner">
        <strong>Prototype &amp; Compliance Notice:</strong> STONKS™ is an
        early-stage research prototype (not SEBI-registered). All ML forecasts,
        sentiment scores, and backtest win rates are analytical estimates—not
        personalized investment advice or guaranteed returns.
      </div>

      {/* Progressive Disclosure Navigation */}
      <div className="subtabs" role="tablist" aria-label="Research Sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          className={`subtab ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => switchTab("overview")}
        >
          Overview &amp; Signal
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "forecast"}
          className={`subtab ${activeTab === "forecast" ? "active" : ""}`}
          onClick={() => switchTab("forecast")}
        >
          LSTM Forecast &amp; Price Map
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "patterns"}
          className={`subtab ${activeTab === "patterns" ? "active" : ""}`}
          onClick={() => switchTab("patterns")}
        >
          Chart Patterns &amp; Backtest
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "filings"}
          className={`subtab ${activeTab === "filings" ? "active" : ""}`}
          onClick={() => switchTab("filings")}
        >
          Corporate Filings
        </button>
      </div>

      {/* Content-shaped Skeleton Loader during fetch */}
      {loading && (
        <div className="grid-2">
          <SkeletonPanel rows={4} />
          <SkeletonPanel rows={4} />
        </div>
      )}

      {/* TAB 1: Overview & Signal */}
      {!loading && activeTab === "overview" && (
        <div key="tab-overview" className={`grid-2 ${tabDir}`}>
          <section className="panel" aria-label="Opportunity Radar">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  Opportunity Radar <InfoTip topic="OpportunityRadar" />
                </h2>
                <div className="panel-subtitle">
                  Combined signal across news sentiment, momentum, volume, and
                  chart patterns.
                </div>
              </div>
              {signals && (
                <span className={badgeClass(signals.alert_type)}>
                  {signals.alert_type}
                </span>
              )}
            </div>

            {errors.signals && (
              <ErrorBanner title="Signals Error" message={errors.signals} />
            )}

            {!signals && !errors.signals && (
              <div className="empty-state">
                Enter an NSE symbol and click <strong>Analyze Ticker</strong> to
                compute live Opportunity Radar signals.
              </div>
            )}

            {signals && (
              <>
                <div className="kpi-row">
                  <div className="kpi">
                    <div className="kpi-label">Composite Score</div>
                    <div
                      className={`kpi-value num ${
                        signals.score > 0
                          ? "pos"
                          : signals.score < 0
                            ? "neg"
                            : ""
                      }`}
                    >
                      {formatSigned(signals.score, 4)}
                    </div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Current Spot (Historical)</div>
                    <div className="kpi-value num">
                      {formatINR(signals.current_price)}
                    </div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">
                      LSTM Estimate <InfoTip topic="LSTM" />
                    </div>
                    <div className="kpi-value num">
                      {formatINR(signals.predicted_price)}
                    </div>
                  </div>
                </div>

                <p className="panel-meta">
                  <strong className="mono">{signals.ticker}</strong> &middot;{" "}
                  <span className="mono">{signals.timestamp}</span>
                </p>
                <p>{signals.details}</p>

                <h3 className="panel-meta">Component Drivers</h3>
                {Object.entries(signals.components).length === 0 ? (
                  <div className="empty-state">No component scores returned.</div>
                ) : (
                  Object.entries(signals.components).map(([name, val]) => {
                    const pct = Math.min(100, Math.abs(val) * 100);
                    return (
                      <div className="bar-row" key={name}>
                        <span className="mono">{name}</span>
                        <div className="bar-track">
                          <div
                            className={`bar-fill ${val >= 0 ? "pos" : "neg"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span
                          className={`num ${val > 0 ? "pos" : val < 0 ? "neg" : ""}`}
                          style={{ textAlign: "right" }}
                        >
                          {formatSigned(val, 4)}
                        </span>
                      </div>
                    );
                  })
                )}

                <h3 className="panel-meta" style={{ marginTop: 14 }}>
                  Triggered Signals ({signals.signals.length})
                </h3>
                {signals.signals.length === 0 ? (
                  <div className="empty-state">No individual signals triggered.</div>
                ) : (
                  <ul className="signal-list">
                    {signals.signals.map((sig, idx) => (
                      <li key={idx}>{sig}</li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>

          <section className="panel" aria-label="Quick Summary">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Research Summary</h2>
                <div className="panel-subtitle">
                  Plain-English breakdown of historical data vs. ML estimates.
                </div>
              </div>
            </div>

            {!signals && !prediction && !patterns && (
              <div className="empty-state">
                Run an analysis to view the structured summary, key support and
                resistance levels, and model disclaimers.
              </div>
            )}

            {(signals || prediction || patterns) && (
              <>
                <div className="kpi-row">
                  <div className="kpi">
                    <div className="kpi-label">
                      Support Floors <InfoTip topic="Support" />
                    </div>
                    <div className="kpi-value num pos">
                      {patterns ? patterns.support.length : "—"}
                    </div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">
                      Resistance Ceilings <InfoTip topic="Resistance" />
                    </div>
                    <div className="kpi-value num neg">
                      {patterns ? patterns.resistance.length : "—"}
                    </div>
                  </div>
                  <div className="kpi">
                    <div className="kpi-label">Backtest Patterns</div>
                    <div className="kpi-value num">
                      {backtest ? backtest.results.length : "—"}
                    </div>
                  </div>
                </div>

                {prediction && (
                  <div className="kpi" style={{ marginBottom: 12 }}>
                    <div className="kpi-label">
                      LSTM Implied Move (Model Estimate)
                    </div>
                    <div
                      className={`kpi-value num ${
                        (predDelta ?? 0) >= 0 ? "pos" : "neg"
                      }`}
                    >
                      {formatSigned(predDelta, 2)} ({formatSigned(predDeltaPct, 2)}%)
                    </div>
                  </div>
                )}

                <p className="disclaimer-note">
                  <strong>Model Uncertainty:</strong> Machine learning forecasts
                  and composite scores are statistical estimates based on
                  historical patterns. They are not investment advice or a
                  guarantee of future returns.
                </p>
              </>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: LSTM Forecast & Price Map */}
      {!loading && activeTab === "forecast" && (
        <section key="tab-forecast" className={`panel ${tabDir}`} aria-label="LSTM Price Forecast">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                PyTorch LSTM Next-Close Forecast <InfoTip topic="LSTM" />
              </h2>
              <div className="panel-subtitle">
                Model-generated next-close estimate using RSI{" "}
                <InfoTip topic="RSI" />, MACD <InfoTip topic="MACD" />, and
                Bollinger Band features.
              </div>
            </div>
            {prediction && (
              <span className="panel-meta mono">
                Window: {prediction.window_size} bars
              </span>
            )}
          </div>

          {errors.predict && (
            <ErrorBanner title="Prediction Error" message={errors.predict} />
          )}

          {!prediction && !errors.predict && (
            <div className="empty-state">
              Run analysis to generate the LSTM price estimate.
            </div>
          )}

          {prediction && (
            <>
              <div className="kpi-row">
                <div className="kpi">
                  <div className="kpi-label">Current Close (Historical)</div>
                  <div className="kpi-value num">
                    {formatINR(prediction.current_price)}
                  </div>
                </div>
                <div className="kpi">
                  <div className="kpi-label">Predicted Next Close (Model)</div>
                  <div className="kpi-value num">
                    {formatINR(prediction.predicted_price)}
                  </div>
                </div>
                <div className="kpi">
                  <div className="kpi-label">Implied Move</div>
                  <div
                    className={`kpi-value num ${
                      (predDelta ?? 0) >= 0 ? "pos" : "neg"
                    }`}
                  >
                    {formatSigned(predDelta, 2)} ({formatSigned(predDeltaPct, 2)}%)
                  </div>
                </div>
                <div className="kpi">
                  <div className="kpi-label">Scaled Output</div>
                  <div className="kpi-value num">
                    {formatNum(prediction.scaled_output, 6)}
                  </div>
                </div>
              </div>

              {ladderPoints.length >= 2 && ladderSpan > 0 && (
                <div className="ladder-box">
                  <div className="panel-meta">
                    Price level ladder — select a marker to inspect distance from spot
                  </div>
                  <div className="ladder-track" aria-label="Price level ladder">
                    {sortedLadder.map((pt, idx) => {
                      const leftPct = ((pt.price - ladderMin) / ladderSpan) * 100;
                      const isSelected = activeLadderPoint?.label === pt.label;
                      return (
                        <button
                          key={`${pt.label}-${idx}`}
                          type="button"
                          className={`ladder-marker-btn ${isSelected ? "selected" : ""}`}
                          style={{
                            left: `${Math.min(97, Math.max(3, leftPct))}%`,
                            backgroundColor: isSelected ? "#55c7f2" : pt.color,
                          }}
                          onClick={() => setSelectedLevelIdx(idx)}
                          onFocus={() => setSelectedLevelIdx(idx)}
                          aria-label={`${pt.label} at ${formatINR(pt.price)}`}
                          title={`${pt.label}: ${formatINR(pt.price)}`}
                        />
                      );
                    })}
                  </div>
                  <div className="chip-list" style={{ marginBottom: 8 }}>
                    {sortedLadder.map((pt, idx) => (
                      <button
                        key={`${pt.label}-tag-${idx}`}
                        type="button"
                        className={`chip-btn ${activeLadderPoint?.label === pt.label ? "active" : ""}`}
                        style={{ color: pt.color }}
                        onClick={() => setSelectedLevelIdx(idx)}
                      >
                        {pt.label}: {formatINR(pt.price)}
                      </button>
                    ))}
                  </div>
                  {activeLadderPoint && (
                    <div className="ladder-readout mono">
                      <span>
                        Selected: <strong>{activeLadderPoint.label}</strong> ({formatINR(activeLadderPoint.price)})
                      </span>
                      {spotPriceForLadder !== null && spotPriceForLadder !== 0 && (
                        <span>
                          vs Spot:{" "}
                          {formatSigned(
                            ((activeLadderPoint.price - spotPriceForLadder) /
                              spotPriceForLadder) *
                              100,
                            2
                          )}
                          %
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              <details className="details-box">
                <summary className="details-summary">
                  Technical Model Metadata
                </summary>
                <div className="kv-grid" style={{ marginTop: 10 }}>
                  {Object.entries(prediction.model_info).map(([k, v]) => (
                    <div className="kv-item" key={k}>
                      <span className="kv-key">{k}</span>
                      <span className="kv-val mono">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </details>
            </>
          )}
        </section>
      )}

      {/* TAB 3: Chart Patterns & Backtest */}
      {!loading && activeTab === "patterns" && (
        <div key="tab-patterns" className={tabDir}>
          <section className="panel" aria-label="Technical Patterns">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  Technical Chart Patterns <InfoTip topic="Support" />{" "}
                  <InfoTip topic="Resistance" />
                </h2>
                <div className="panel-subtitle">
                  Algorithmic detection of support floors, resistance ceilings,
                  breakouts, RSI trend reversals, and head-and-shoulders
                  formations.
                </div>
              </div>
              {patterns && (
                <span className="panel-meta mono">{patterns.ticker}</span>
              )}
            </div>

            {errors.patterns && (
              <ErrorBanner title="Patterns Error" message={errors.patterns} />
            )}

            {!patterns && !errors.patterns && (
              <div className="empty-state">
                Run analysis to detect chart patterns.
              </div>
            )}

            {patterns && (
              <>
                <div className="grid-2" style={{ marginBottom: 14 }}>
                  <div>
                    <div className="panel-meta" style={{ marginBottom: 6 }}>
                      Support Levels ({patterns.support.length})
                    </div>
                    {patterns.support.length === 0 ? (
                      <div className="empty-state">None detected</div>
                    ) : (
                      <div className="chip-list">
                        {patterns.support.map((lvl, idx) => (
                          <span className="chip pos" key={idx}>
                            {formatINR(lvl)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="panel-meta" style={{ marginBottom: 6 }}>
                      Resistance Levels ({patterns.resistance.length})
                    </div>
                    {patterns.resistance.length === 0 ? (
                      <div className="empty-state">None detected</div>
                    ) : (
                      <div className="chip-list">
                        {patterns.resistance.map((lvl, idx) => (
                          <span className="chip neg" key={idx}>
                            {formatINR(lvl)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid-2">
                  <div>
                    <h3 className="panel-meta">
                      Breakouts ({patterns.breakouts.length})
                    </h3>
                    {patterns.breakouts.length === 0 ? (
                      <div className="empty-state">No breakouts detected.</div>
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Type</th>
                              <th className="num">Price</th>
                              <th className="num">Level</th>
                              <th className="num">% Through</th>
                            </tr>
                          </thead>
                          <tbody>
                            {patterns.breakouts.map((b, i) => (
                              <tr key={i}>
                                <td className="mono">{b.date}</td>
                                <td>{b.type}</td>
                                <td className="num">{formatINR(b.price)}</td>
                                <td className="num">{formatINR(b.level)}</td>
                                <td className="num">
                                  {formatNum(b.pct_through, 2)}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="panel-meta">
                      Trend Reversals ({patterns.trend_reversals.length})
                    </h3>
                    {patterns.trend_reversals.length === 0 ? (
                      <div className="empty-state">
                        No trend reversals detected.
                      </div>
                    ) : (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Type</th>
                              <th className="num">Price</th>
                              <th className="num">RSI</th>
                            </tr>
                          </thead>
                          <tbody>
                            {patterns.trend_reversals.map((r, i) => (
                              <tr key={i}>
                                <td className="mono">{r.date}</td>
                                <td>{r.type}</td>
                                <td className="num">{formatINR(r.price)}</td>
                                <td className="num">{formatNum(r.rsi, 2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                <h3 className="panel-meta" style={{ marginTop: 14 }}>
                  Head &amp; Shoulders ({patterns.head_and_shoulders.length})
                </h3>
                {patterns.head_and_shoulders.length === 0 ? (
                  <div className="empty-state">
                    No head &amp; shoulders patterns detected.
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Signal Date</th>
                          <th>Pattern</th>
                          <th className="num">Left Shoulder</th>
                          <th className="num">Head</th>
                          <th className="num">Right Shoulder</th>
                          <th className="num">Neckline</th>
                        </tr>
                      </thead>
                      <tbody>
                        {patterns.head_and_shoulders.map((hs, i) => (
                          <tr key={i}>
                            <td className="mono">{hs.date}</td>
                            <td className="mono">{hs.signal_date}</td>
                            <td>{hs.pattern}</td>
                            <td className="num">{formatINR(hs.left_shoulder)}</td>
                            <td className="num">{formatINR(hs.head_price)}</td>
                            <td className="num">
                              {formatINR(hs.right_shoulder)}
                            </td>
                            <td className="num">{formatINR(hs.neckline)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>

          <section className="panel" aria-label="Pattern Backtest">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  Historical Pattern Backtest <InfoTip topic="Backtest" />
                </h2>
                <div className="panel-subtitle">
                  Win rates and average returns over a{" "}
                  {backtest?.holding_days ?? holdingDays}-day holding window.
                </div>
              </div>
            </div>

            {errors.backtest && (
              <ErrorBanner title="Backtest Error" message={errors.backtest} />
            )}

            {!backtest && !errors.backtest && (
              <div className="empty-state">
                Run analysis to evaluate historical pattern win rates.
              </div>
            )}

            {backtest && (
              <div className="table-wrap">
                {backtest.results.length === 0 ? (
                  <div className="empty-state">
                    No backtest results returned.
                  </div>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Pattern</th>
                        <th className="num">Win Rate</th>
                        <th className="num">Avg Return</th>
                        <th className="num">Signals</th>
                        <th>Verdict</th>
                      </tr>
                    </thead>
                    <tbody>
                      {backtest.results.map((row, idx) => (
                        <tr key={idx}>
                          <td className="mono">{row.pattern}</td>
                          <td className="num">
                            {formatNum(row.win_rate_pct, 1)}%
                          </td>
                          <td
                            className={`num ${
                              row.avg_return_pct > 0
                                ? "pos"
                                : row.avg_return_pct < 0
                                  ? "neg"
                                  : ""
                            }`}
                          >
                            {formatSigned(row.avg_return_pct, 2)}%
                          </td>
                          <td className="num">{row.total_signals}</td>
                          <td>{row.verdict}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: Corporate Filings */}
      {!loading && activeTab === "filings" && (
        <section key="tab-filings" className={`panel ${tabDir}`} aria-label="Corporate Filings">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Corporate Filings &amp; Insider Activity <InfoTip topic="Filings" />
              </h2>
              <div className="panel-subtitle">
                Bulk deals, block deals, insider trades, and BSE announcements.
              </div>
            </div>
            {filings && (
              <span className="panel-meta mono">
                Total: {filings.total_signals} &middot; Composite:{" "}
                {formatSigned(filings.composite_score, 4)}
              </span>
            )}
          </div>

          {errors.filings && (
            <ErrorBanner title="Filings Error" message={errors.filings} />
          )}

          {filingsLoading && <SkeletonPanel rows={4} />}

          {!filingsLoading && !filings && !errors.filings && (
            <div className="empty-state">
              Click <strong>Fetch Filings</strong> in the toolbar to load recent
              NSE/BSE filings (first call takes ~30s, then cached 5m).
            </div>
          )}

          {!filingsLoading && filings && (
            <div className="table-wrap">
              {filings.signals.length === 0 ? (
                <div className="empty-state">
                  No recent filings signals found for {filings.ticker}.
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th className="num">Score</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filings.signals.map((s, idx) => (
                      <tr key={idx}>
                        <td className="mono">{s.date}</td>
                        <td className="mono">{s.type}</td>
                        <td
                          className={`num ${
                            s.score > 0 ? "pos" : s.score < 0 ? "neg" : ""
                          }`}
                        >
                          {formatSigned(s.score, 2)}
                        </td>
                        <td>{s.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
