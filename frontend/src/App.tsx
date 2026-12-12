import { useEffect, useMemo, useState } from "react";
import { DEFAULT_API_BASE_URL, createApiClient } from "./api/client";
import { BootLoader } from "./components/ui/BootLoader";
import { BrandMark } from "./components/ui/BrandMark";
import { LandingPage, type AppRoute } from "./pages/LandingPage";
import { MarketScannerPage } from "./pages/MarketScannerPage";
import { SentimentPage } from "./pages/SentimentPage";
import { StockResearchPage } from "./pages/StockResearchPage";
import { UniverseSectorsPage } from "./pages/UniverseSectorsPage";
import type { HealthResponse } from "./types/api";

function parseHashRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#/, "");
  if (hash.startsWith("/research/")) {
    const ticker = decodeURIComponent(hash.replace("/research/", "")).trim();
    if (ticker) return { page: "research", ticker: ticker.toUpperCase() };
  }
  if (hash.startsWith("/workbench")) return { page: "workbench" };
  if (hash.startsWith("/scanner")) return { page: "scanner" };
  if (hash.startsWith("/universe")) return { page: "universe" };
  if (hash.startsWith("/sentiment")) return { page: "sentiment" };
  return { page: "home" };
}

function toHash(route: AppRoute): string {
  switch (route.page) {
    case "home":
      return "#/";
    case "workbench":
      return "#/workbench";
    case "scanner":
      return "#/scanner";
    case "universe":
      return "#/universe";
    case "sentiment":
      return "#/sentiment";
    case "research":
      return `#/research/${encodeURIComponent(route.ticker)}`;
  }
}

const ROUTE_ORDER: Record<AppRoute["page"], number> = {
  home: 0,
  workbench: 1,
  research: 1,
  scanner: 2,
  universe: 3,
  sentiment: 4,
};

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [slideDir, setSlideDir] = useState<"slide-right" | "slide-left">("slide-right");
  const [showBoot, setShowBoot] = useState<boolean>(
    () => typeof window !== "undefined" && !navigator.webdriver && import.meta.env.MODE !== "test"
  );

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  const client = useMemo(
    () => createApiClient({ baseUrl: DEFAULT_API_BASE_URL }),
    []
  );

  useEffect(() => {
    if (!showBoot) return;
    const timer = window.setTimeout(() => setShowBoot(false), 950);
    return () => window.clearTimeout(timer);
  }, [showBoot]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  async function checkHealth() {
    setHealthError(null);
    try {
      const res = await client.getHealth();
      setHealth(res);
    } catch (err) {
      setHealth(null);
      setHealthError(err instanceof Error ? err.message : "Unreachable");
    }
  }

  useEffect(() => {
    void checkHealth();
  }, [client]);

  function navigate(next: AppRoute) {
    const prevIdx = ROUTE_ORDER[route.page];
    const nextIdx = ROUTE_ORDER[next.page];
    setSlideDir(nextIdx < prevIdx ? "slide-left" : "slide-right");

    const targetHash = toHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app-shell">
      {showBoot && <BootLoader onDismiss={() => setShowBoot(false)} />}
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => navigate({ page: "home" })}
          >
            <BrandMark size={30} />
            <span className="brand-text">
              <span className="brand-name">STONKS™</span>
              <span className="brand-sub">by Ojyrus &amp; HASHR</span>
            </span>
          </button>

          <nav className="nav-tabs" aria-label="Primary Navigation">
            <button
              type="button"
              className={`nav-tab ${route.page === "home" ? "active" : ""}`}
              onClick={() => navigate({ page: "home" })}
            >
              Home
            </button>
            <button
              type="button"
              className={`nav-tab ${route.page === "workbench" ? "active" : ""}`}
              onClick={() => navigate({ page: "workbench" })}
            >
              Stock Workbench
            </button>
            <button
              type="button"
              className={`nav-tab ${route.page === "scanner" ? "active" : ""}`}
              onClick={() => navigate({ page: "scanner" })}
            >
              Market Scanner
            </button>
            <button
              type="button"
              className={`nav-tab ${route.page === "universe" ? "active" : ""}`}
              onClick={() => navigate({ page: "universe" })}
            >
              Universe &amp; Sectors
            </button>
            <button
              type="button"
              className={`nav-tab ${route.page === "sentiment" ? "active" : ""}`}
              onClick={() => navigate({ page: "sentiment" })}
            >
              FinBERT
            </button>
          </nav>

          <div className="health-bar">
            <span className="status-pill" title={healthError || "API status"}>
              <span
                className={`status-dot ${
                  health?.status === "ok" ? "ok" : healthError ? "err" : ""
                }`}
              />
              {health ? (
                <span className="mono">
                  API {health.status} (v{health.version})
                </span>
              ) : healthError ? (
                <span>API Offline</span>
              ) : (
                <span>Checking API...</span>
              )}
            </span>
          </div>
        </div>
      </header>

      <main className="main-content-full">
        <div
          key={`${route.page}-${route.page === "research" ? route.ticker : ""}`}
          className={slideDir}
        >
          {route.page === "home" && (
            <LandingPage
              health={health}
              healthError={healthError}
              onNavigate={navigate}
            />
          )}

          {route.page === "workbench" && (
            <StockResearchPage
              client={client}
              initialTicker={route.ticker || "RELIANCE"}
              autoRun={Boolean(route.ticker)}
              mode="workbench"
              onOpenDetail={(sym) => navigate({ page: "research", ticker: sym })}
            />
          )}

          {route.page === "research" && (
            <StockResearchPage
              key={`research-${route.ticker}`}
              client={client}
              initialTicker={route.ticker}
              autoRun={true}
              mode="detail"
              onBack={() => navigate({ page: "workbench" })}
            />
          )}

          {route.page === "scanner" && (
            <MarketScannerPage
              client={client}
              onOpenResearch={(sym) => navigate({ page: "research", ticker: sym })}
            />
          )}

          {route.page === "universe" && (
            <UniverseSectorsPage
              client={client}
              onOpenResearch={(sym) => navigate({ page: "research", ticker: sym })}
            />
          )}

          {route.page === "sentiment" && <SentimentPage client={client} />}
        </div>
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>
            <strong>STONKS™</strong> — Developed by{" "}
            <strong>Ojyrus</strong> &amp; <strong>HASHR</strong>.
          </span>
          <span>
            Prototype research platform · Not SEBI-registered · Educational &amp;
            analytical use only, not investment advice.
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
