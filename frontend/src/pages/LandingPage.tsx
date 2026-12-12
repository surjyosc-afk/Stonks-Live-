import { FormEvent, useState } from "react";
import { ParticleWaveCanvas } from "../components/ParticleWaveCanvas";
import type { HealthResponse } from "../types/api";

export type AppRoute =
  | { page: "home" }
  | { page: "workbench"; ticker?: string }
  | { page: "scanner" }
  | { page: "universe" }
  | { page: "sentiment" }
  | { page: "research"; ticker: string };

interface LandingPageProps {
  health: HealthResponse | null;
  healthError: string | null;
  onNavigate: (route: AppRoute) => void;
}

const PREVIEW_TABS = [
  {
    id: "workbench",
    label: "Stock Workbench",
    title: "Multi-layer NSE Equity Research",
    desc: "Combines Opportunity Radar signals, PyTorch LSTM next-close estimates, support/resistance levels, historical backtesting, and corporate filings.",
    route: { page: "workbench" } as AppRoute,
    cta: "Open Stock Workbench",
  },
  {
    id: "scanner",
    label: "Market Scanner",
    title: "Screen NIFTY50 & Midcap Setups",
    desc: "Filter NSE stocks by index, sector, market cap, and composite score threshold to find active momentum and breakout candidates.",
    route: { page: "scanner" } as AppRoute,
    cta: "Open Market Scanner",
  },
  {
    id: "universe",
    label: "Universe & Sectors",
    title: "Sector Breadth & Top Picks",
    desc: "Compare bullish vs. bearish counts and average signal scores across Indian market sectors in structured tables.",
    route: { page: "universe" } as AppRoute,
    cta: "Explore Sectors",
  },
  {
    id: "sentiment",
    label: "FinBERT NLP",
    title: "Financial News Tone Classification",
    desc: "Score earnings releases and headlines into calibrated positive, negative, and neutral probabilities with ProsusAI/finbert.",
    route: { page: "sentiment" } as AppRoute,
    cta: "Open FinBERT Terminal",
  },
];

export function LandingPage({
  health,
  healthError,
  onNavigate,
}: LandingPageProps) {
  const [searchTicker, setSearchTicker] = useState("");
  const [previewTab, setPreviewTab] = useState("workbench");
  const [previewDir, setPreviewDir] = useState<"slide-right" | "slide-left">("slide-right");

  const activePreview =
    PREVIEW_TABS.find((t) => t.id === previewTab) ?? PREVIEW_TABS[0];

  function handleSelectPreview(nextId: string) {
    const prevIdx = PREVIEW_TABS.findIndex((t) => t.id === previewTab);
    const nextIdx = PREVIEW_TABS.findIndex((t) => t.id === nextId);
    setPreviewDir(nextIdx < prevIdx ? "slide-left" : "slide-right");
    setPreviewTab(nextId);
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const clean = searchTicker.trim().toUpperCase();
    if (!clean) {
      onNavigate({ page: "workbench" });
      return;
    }
    onNavigate({ page: "research", ticker: clean });
  }

  return (
    <div>
      {/* Section 1: AgroTrade-inspired Particle-Mesh Wave Hero */}
      <section className="agro-hero">
        <ParticleWaveCanvas />
        <div className="agro-hero-scrim" />

        <div className="agro-hero-inner">
          <div className="agro-hero-content animate-in">
            <div className="page-kicker">
              STONKS™ · BY OJYRUS &amp; HASHR
            </div>

            <h1 className="agro-title">
              Financial intelligence.
              <br />
              <span className="agro-title-accent">Without the noise.</span>
            </h1>

            <p className="agro-sub">
              Your explainable research partner for Indian equities—combining
              PyTorch LSTM forecasting, FinBERT news sentiment, technical
              pattern detection, and corporate filings.
            </p>

            <form className="hero-search-row" onSubmit={handleSearch}>
              <input
                className="input mono"
                value={searchTicker}
                onChange={(e) => setSearchTicker(e.target.value.toUpperCase())}
                placeholder="Search NSE ticker (e.g. RELIANCE, TCS, INFY)"
                aria-label="Search NSE ticker"
              />
              <button type="submit" className="btn">
                Research stock
              </button>
            </form>

            <div className="hero-cta-group">
              <button
                type="button"
                className="btn"
                onClick={() => onNavigate({ page: "workbench" })}
              >
                Explore Stock Workbench
              </button>
              <a
                href="#discover"
                className="btn btn-secondary"
                style={{ textDecoration: "none" }}
              >
                Discover STONKS
              </a>
            </div>

            <div className="hero-footnote mono">
              {health
                ? `FastAPI Engine Online (v${health.version})`
                : healthError
                  ? "FastAPI Engine Offline (:8000)"
                  : "Checking backend..."}
              {" · "}100% live backend calculations
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Open Typographic Stat Callout (No Card Boxes) */}
      <section id="discover" className="open-stats-band">
        <div className="container">
          <h2 className="big-statement">
            Platform architecture
            <br />
            <span className="big-statement-accent">built for clarity</span>
          </h2>

          <div className="stat-trio">
            <div className="stat-item">
              <div className="stat-top">
                <span className="stat-num">9</span>
                <span className="mono" style={{ color: "var(--accent-light)", fontSize: 13 }}>
                  ENDPOINTS
                </span>
              </div>
              <span className="stat-label">
                Live FastAPI routes covering forecasting, sentiment, patterns,
                backtesting, filings and universe scans
              </span>
            </div>

            <div className="stat-item">
              <div className="stat-top">
                <span className="stat-num">60</span>
                <span className="mono" style={{ color: "var(--accent-light)", fontSize: 13 }}>
                  BAR WINDOW
                </span>
              </div>
              <span className="stat-label">
                Lookback sequence processed by the 2-layer PyTorch LSTM model
                with technical indicators
              </span>
            </div>

            <div className="stat-item">
              <div className="stat-top">
                <span className="stat-num">50</span>
                <span className="mono" style={{ color: "var(--accent-light)", fontSize: 13 }}>
                  NSE EQUITIES
                </span>
              </div>
              <span className="stat-label">
                Nifty 50 &amp; Midcap universe constituents indexed by sector and
                market-cap tier
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Embedded Interactive Product Showcase */}
      <section className="silk-band">
        <div className="container silk-inner">
          <h2 className="big-statement" style={{ marginBottom: 14 }}>
            Inside the STONKS™ terminal
          </h2>
          <p className="band-sub" style={{ color: "var(--text-secondary)" }}>
            Switch between the four core research modules below or jump straight
            into live analysis.
          </p>

          <div className="showcase-frame">
            <div className="showcase-tabs" role="tablist" aria-label="Platform Modules">
              {PREVIEW_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={previewTab === t.id}
                  className={`showcase-tab ${previewTab === t.id ? "active" : ""}`}
                  onClick={() => handleSelectPreview(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div key={previewTab} className={`showcase-body ${previewDir}`}>
              <div>
                <div className="page-kicker">{activePreview.label}</div>
                <h3
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 22,
                    margin: "0 0 10px",
                  }}
                >
                  {activePreview.title}
                </h3>
                <p style={{ color: "var(--text-muted)", margin: "0 0 18px" }}>
                  {activePreview.desc}
                </p>
                <button
                  type="button"
                  className="btn"
                  onClick={() => onNavigate(activePreview.route)}
                >
                  {activePreview.cta} &rarr;
                </button>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Analytical Layer</th>
                      <th>Source / Model</th>
                      <th>Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="mono">Opportunity Radar</td>
                      <td>Signals + Momentum + Volume</td>
                      <td>Composite BUY / WATCH / SELL score</td>
                    </tr>
                    <tr>
                      <td className="mono">LSTM Forecast</td>
                      <td>PyTorch 2-layer LSTM</td>
                      <td>Next-close model estimate</td>
                    </tr>
                    <tr>
                      <td className="mono">Pattern Topology</td>
                      <td>Support, Resistance, RSI, H&amp;S</td>
                      <td>Algorithmic chart detection</td>
                    </tr>
                    <tr>
                      <td className="mono">FinBERT NLP</td>
                      <td>ProsusAI/finbert</td>
                      <td>Headline sentiment probabilities</td>
                    </tr>
                    <tr>
                      <td className="mono">Corporate Filings</td>
                      <td>NSE/BSE Bulk, Block &amp; Insider</td>
                      <td>Exchange disclosure signals</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Team & Methodology */}
      <section className="open-stats-band" style={{ paddingTop: 56, paddingBottom: 56 }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: "center", gap: 36 }}>
            <div>
              <div className="page-kicker">OJYRUS &amp; HASHR</div>
              <h2 className="big-statement" style={{ fontSize: 32, marginBottom: 12 }}>
                Transparent research, not black-box hype.
              </h2>
            </div>
            <div>
              <p style={{ color: "var(--text-muted)", margin: "0 0 14px" }}>
                STONKS™ is an analytical and educational NSE equity research
                platform. Every figure shown inside the terminal is fetched
                directly from your FastAPI backend—separating observed market
                history from machine learning estimates.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate({ page: "workbench" })}
              >
                Launch Stock Workbench
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
