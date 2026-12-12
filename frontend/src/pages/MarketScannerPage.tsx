import { FormEvent, useState } from "react";
import { createApiClient } from "../api/client";
import {
  ErrorBanner,
  badgeClass,
  formatINR,
  formatSigned,
} from "../components/Formatters";
import { InfoTip } from "../components/ui/InfoTip";
import { SkeletonTable } from "../components/ui/Skeleton";
import type { UniverseScanResponse } from "../types/api";

interface MarketScannerPageProps {
  client: ReturnType<typeof createApiClient>;
  onOpenResearch: (ticker: string) => void;
}

const INDICES = ["NIFTY50", "NIFTYMIDCAP", "NIFTY500"];
const SECTORS = [
  "",
  "IT",
  "Banking",
  "NBFC",
  "Energy",
  "FMCG",
  "Auto",
  "Pharma",
  "Metals",
  "Power",
  "Infrastructure",
  "Consumer",
  "Consumer Tech",
  "Fintech",
  "Industrial",
  "Telecom",
  "Cement",
  "Mining",
  "Conglomerate",
  "Logistics",
  "Travel",
];

export function MarketScannerPage({
  client,
  onOpenResearch,
}: MarketScannerPageProps) {
  const [index, setIndex] = useState("NIFTY50");
  const [sector, setSector] = useState("");
  const [cap, setCap] = useState("");
  const [minScore, setMinScore] = useState(0.2);
  const [maxTickers, setMaxTickers] = useState(10);
  const [useMock, setUseMock] = useState(false);
  const [sortBy, setSortBy] = useState<"score" | "price" | "ticker">("score");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UniverseScanResponse | null>(null);

  async function handleScan(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await client.scanUniverse({
        index,
        sector: sector || undefined,
        cap: cap || undefined,
        min_score: minScore,
        max_tickers: maxTickers,
        use_mock: useMock,
      });
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  const sortedAlerts = result
    ? result.alerts.slice().sort((a, b) => {
        if (sortBy === "ticker") return a.ticker.localeCompare(b.ticker);
        if (sortBy === "price") return b.current_price - a.current_price;
        return Math.abs(b.score) - Math.abs(a.score);
      })
    : [];

  return (
    <div className="container main-content animate-in">
      <section className="route-hero">
        <header className="route-hero-head">
          <div>
            <div className="page-kicker">MARKET SCANNER</div>
            <h1 className="page-title">
              NSE screening &amp; signal scanner <InfoTip topic="OpportunityRadar" />
            </h1>
            <p className="page-desc">
              Screen multiple NSE stocks at once for momentum shifts, volume
              spikes and chart breakouts. Choose your index or sector filter
              below, then run the scan to rank active setups.
            </p>
          </div>
        </header>

        <form className="toolbar" style={{ marginBottom: 0 }} onSubmit={handleScan}>
          <div className="field">
            <label htmlFor="ms-index">Index</label>
            <select
              id="ms-index"
              className="select"
              value={index}
              onChange={(e) => setIndex(e.target.value)}
            >
              {INDICES.map((idx) => (
                <option key={idx} value={idx}>
                  {idx}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="ms-sector">Sector (Optional)</label>
            <select
              id="ms-sector"
              className="select"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
            >
              {SECTORS.map((s) => (
                <option key={s || "all"} value={s}>
                  {s || "All Sectors"}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="ms-cap">Market Cap</label>
            <select
              id="ms-cap"
              className="select"
              value={cap}
              onChange={(e) => setCap(e.target.value)}
            >
              <option value="">All Caps</option>
              <option value="large">Large Cap</option>
              <option value="mid">Mid Cap</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="ms-min-score">Min |Score|</label>
            <input
              id="ms-min-score"
              type="number"
              step="0.05"
              min={0}
              max={1}
              className="input num"
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              style={{ width: 95 }}
            />
          </div>

          <div className="field">
            <label htmlFor="ms-max-tickers">Max Tickers (1-50)</label>
            <input
              id="ms-max-tickers"
              type="number"
              min={1}
              max={50}
              className="input num"
              value={maxTickers}
              onChange={(e) =>
                setMaxTickers(Math.min(50, Math.max(1, Number(e.target.value) || 1)))
              }
              style={{ width: 105 }}
            />
          </div>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={useMock}
              onChange={(e) => setUseMock(e.target.checked)}
            />
            Backend Mock Mode
          </label>

          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Scanning..." : "Run Market Scan"}
          </button>
        </form>
      </section>

      <div className="compliance-banner">
        <strong>Prototype &amp; Compliance Notice:</strong> Screening signals are
        model-derived indicators for research exploration only (not SEBI-registered
        advice).
      </div>

      <section className="panel" aria-label="Scanner Results">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Scan Results</h2>
            <div className="panel-subtitle">
              Click any stock symbol to open its full Individual Stock Research page.
            </div>
          </div>
          {result && (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="panel-meta mono">
                {result.total_alerts} alerts / {result.tickers_scanned} scanned
              </span>
              <select
                aria-label="Sort scan results"
                className="select"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "score" | "price" | "ticker")
                }
              >
                <option value="score">Sort: Signal Strength</option>
                <option value="price">Sort: Price</option>
                <option value="ticker">Sort: Ticker A-Z</option>
              </select>
            </div>
          )}
        </div>

        {error && <ErrorBanner title="Scan Error" message={error} />}

        {loading && <SkeletonTable rows={6} />}

        {!loading && !result && !error && (
          <div className="empty-state">
            Configure your filters above and click <strong>Run Market Scan</strong>.
            Keep <code>Max Tickers</code> low (5–10) when using live Alpha Vantage
            free-tier data.
          </div>
        )}

        {!loading && result && (
          <div className="table-wrap">
            {sortedAlerts.length === 0 ? (
              <div className="empty-state" style={{ padding: 14 }}>
                No stocks met <code>min_score={minScore}</code> across{" "}
                {result.tickers_scanned} scanned tickers. Try lowering Min |Score|.
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Ticker</th>
                    <th>Sector</th>
                    <th>Cap</th>
                    <th>Signal</th>
                    <th className="num">Score</th>
                    <th className="num">Price</th>
                    <th>Key Driver</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedAlerts.map((alert) => (
                    <tr key={alert.ticker}>
                      <td className="mono">
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => onOpenResearch(alert.ticker)}
                        >
                          {alert.ticker}
                        </button>
                      </td>
                      <td>{alert.sector ?? "—"}</td>
                      <td>{alert.cap ?? "—"}</td>
                      <td>
                        <span className={badgeClass(alert.alert_type)}>
                          {alert.alert_type}
                        </span>
                      </td>
                      <td
                        className={`num ${
                          alert.score > 0
                            ? "pos"
                            : alert.score < 0
                              ? "neg"
                              : ""
                        }`}
                      >
                        {formatSigned(alert.score, 4)}
                      </td>
                      <td className="num">{formatINR(alert.current_price)}</td>
                      <td>{alert.details}</td>
                      <td className="mono">{alert.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
