import { FormEvent, useState } from "react";
import { createApiClient } from "../api/client";
import {
  ErrorBanner,
  badgeClass,
  formatINR,
  formatSigned,
} from "../components/Formatters";
import { SkeletonPanel } from "../components/ui/Skeleton";
import type { SectorSummaryResponse } from "../types/api";

interface UniverseSectorsPageProps {
  client: ReturnType<typeof createApiClient>;
  onOpenResearch: (ticker: string) => void;
}

const SECTORS = [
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

export function UniverseSectorsPage({
  client,
  onOpenResearch,
}: UniverseSectorsPageProps) {
  const [sectorTarget, setSectorTarget] = useState("IT");
  const [maxTickers, setMaxTickers] = useState(10);
  const [useMock, setUseMock] = useState(false);
  const [filterText, setFilterText] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SectorSummaryResponse | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await client.getSectorSummary(sectorTarget, {
        max_tickers: maxTickers,
        use_mock: useMock,
      });
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error ? err.message : "Failed to load sector summary"
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredPicks = result
    ? result.top_picks.filter(
        (p) =>
          !filterText.trim() ||
          p.ticker.toLowerCase().includes(filterText.trim().toLowerCase()) ||
          p.details.toLowerCase().includes(filterText.trim().toLowerCase())
      )
    : [];

  return (
    <div className="container main-content animate-in">
      <section className="route-hero">
        <header className="route-hero-head">
          <div>
            <div className="page-kicker">UNIVERSE &amp; SECTORS</div>
            <h1 className="page-title">NSE sector breadth &amp; top picks</h1>
            <p className="page-desc">
              Explore how an entire NSE sector is behaving—bullish vs. bearish
              stock counts, average sector signal score and top-ranked setups.
            </p>
          </div>
        </header>

        <form className="toolbar" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="us-sector">NSE Sector</label>
          <select
            id="us-sector"
            className="select"
            value={sectorTarget}
            onChange={(e) => setSectorTarget(e.target.value)}
          >
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="us-max">Max Tickers (1-50)</label>
          <input
            id="us-max"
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
          {loading ? "Analyzing Sector..." : "Get Sector Summary"}
        </button>
      </form>
      </section>

      {error && <ErrorBanner title="Sector Error" message={error} />}

      {loading && <SkeletonPanel rows={4} />}

      {!loading && !result && !error && (
        <div className="panel">
          <div className="empty-state">
            Select an NSE sector above and click{" "}
            <strong>Get Sector Summary</strong> to inspect sector breadth and
            top picks.
          </div>
        </div>
      )}

      {!loading && result && (
        <section className="panel" aria-label="Sector Summary">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">{result.sector} Sector Overview</h2>
              <div className="panel-subtitle">
                Market breadth across {result.total_stocks} evaluated stock(s).
              </div>
            </div>
            <span className={badgeClass(result.sentiment)}>
              {result.sentiment}
            </span>
          </div>

          <div className="kpi-row">
            <div className="kpi">
              <div className="kpi-label">Sector</div>
              <div className="kpi-value">{result.sector}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Stocks Evaluated</div>
              <div className="kpi-value num">{result.total_stocks}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Bullish (BUY)</div>
              <div className="kpi-value num pos">{result.bullish_count}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Bearish (SELL)</div>
              <div className="kpi-value num neg">{result.bearish_count}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Average Score</div>
              <div
                className={`kpi-value num ${
                  result.avg_score > 0
                    ? "pos"
                    : result.avg_score < 0
                      ? "neg"
                      : ""
                }`}
              >
                {formatSigned(result.avg_score, 4)}
              </div>
            </div>
          </div>

          {result.total_stocks > 0 && (
            <div style={{ marginBottom: 14 }}>
              <div className="panel-meta">
                Sector Breadth Distribution ({result.bullish_count} Bullish /{" "}
                {Math.max(
                  0,
                  result.total_stocks - result.bullish_count - result.bearish_count
                )}{" "}
                Neutral / {result.bearish_count} Bearish)
              </div>
              <div className="breadth-track" aria-label="Sector breadth distribution">
                <div
                  className="breadth-pos"
                  style={{
                    width: `${(result.bullish_count / result.total_stocks) * 100}%`,
                  }}
                />
                <div
                  className="breadth-neu"
                  style={{
                    width: `${
                      (Math.max(
                        0,
                        result.total_stocks -
                          result.bullish_count -
                          result.bearish_count
                      ) /
                        result.total_stocks) *
                      100
                    }%`,
                  }}
                />
                <div
                  className="breadth-neg"
                  style={{
                    width: `${(result.bearish_count / result.total_stocks) * 100}%`,
                  }}
                />
              </div>
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 10,
            }}
          >
            <h3 className="panel-meta" style={{ margin: 0 }}>
              Top Ranked Picks ({filteredPicks.length})
            </h3>
            <input
              className="input"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter picks by ticker or reason..."
              aria-label="Filter sector picks"
              style={{ width: 240 }}
            />
          </div>

          {filteredPicks.length === 0 ? (
            <div className="empty-state">No matching picks in this sector.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ticker</th>
                    <th>Signal</th>
                    <th className="num">Score</th>
                    <th className="num">Price</th>
                    <th>Signal Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPicks.map((pick) => (
                    <tr key={pick.ticker}>
                      <td className="mono">
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => onOpenResearch(pick.ticker)}
                        >
                          {pick.ticker}
                        </button>
                      </td>
                      <td>
                        <span className={badgeClass(pick.alert_type)}>
                          {pick.alert_type}
                        </span>
                      </td>
                      <td
                        className={`num ${
                          pick.score > 0 ? "pos" : pick.score < 0 ? "neg" : ""
                        }`}
                      >
                        {formatSigned(pick.score, 4)}
                      </td>
                      <td className="num">{formatINR(pick.current_price)}</td>
                      <td>{pick.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
