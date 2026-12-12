import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { sanitizeApiBaseUrl } from "./api/client";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("STONKS™ Multi-Page Frontend Integration", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.hash = "#/";
    vi.restoreAllMocks();
  });

  it("renders 3D Landing Page, navigates to Individual Stock Research, and displays all tabs + InfoTip", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/health")) {
        return jsonResponse({ status: "ok", version: "1.0.0" });
      }
      if (url.includes("/signals/RELIANCE")) {
        return jsonResponse({
          ticker: "RELIANCE",
          timestamp: "2026-12-12T10:00:00Z",
          current_price: 2854.5,
          predicted_price: 2871.22,
          alert_type: "BUY",
          score: 0.48,
          components: {
            sentiment: 0.24,
            momentum: 0.15,
            volume_spike: 0.15,
          },
          details: "Score=+0.48 | Positive news sentiment",
          signals: ["Positive news sentiment (+0.80)", "Volume spike detected"],
        });
      }
      if (url.endsWith("/predict")) {
        return jsonResponse({
          ticker: "RELIANCE",
          current_price: 2854.5,
          predicted_price: 2871.22,
          scaled_output: 0.623419,
          window_size: 60,
          model_info: {
            architecture: "Multi-layer LSTM",
            input_size: 10,
            hidden_size: 128,
            num_layers: 2,
            framework: "PyTorch",
          },
        });
      }
      if (url.includes("/patterns/RELIANCE")) {
        return jsonResponse({
          ticker: "RELIANCE",
          support: [2720.0, 2800.5],
          resistance: [2910.0],
          breakouts: [
            {
              date: "2026-12-10",
              type: "bullish_breakout",
              price: 2854.5,
              level: 2820.0,
              pct_through: 1.22,
            },
          ],
          trend_reversals: [
            {
              date: "2026-12-01",
              type: "bullish_reversal",
              price: 2740.0,
              rsi: 29.4,
            },
          ],
          head_and_shoulders: [
            {
              date: "2026-11-15",
              signal_date: "2026-11-20",
              pattern: "head_and_shoulders",
              head_price: 2950.0,
              left_shoulder: 2880.0,
              right_shoulder: 2875.0,
              neckline: 2790.0,
            },
          ],
          success_rates: null,
        });
      }
      if (url.includes("/backtest/RELIANCE")) {
        return jsonResponse({
          ticker: "RELIANCE",
          holding_days: 10,
          results: [
            {
              pattern: "bullish_breakout",
              win_rate_pct: 64.3,
              avg_return_pct: 2.8,
              total_signals: 14,
              verdict: "Strong signal — historically reliable",
            },
          ],
        });
      }
      if (url.includes("/filings/RELIANCE")) {
        return jsonResponse({
          ticker: "RELIANCE",
          total_signals: 1,
          composite_score: 0.4,
          signals: [
            {
              type: "insider_trade",
              description: "Insider bought 50,000 shares",
              score: 0.4,
              date: "2026-12-05",
            },
          ],
        });
      }
      return jsonResponse({ detail: "Not found" }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/API ok \(v1\.0\.0\)/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Financial intelligence\./i)).toBeInTheDocument();
    expect(screen.getAllByText(/Ojyrus/i).length).toBeGreaterThan(0);

    // Showcase tabs switch cleanly on LandingPage
    fireEvent.click(screen.getByRole("tab", { name: /Market Scanner/i }));
    expect(
      screen.getByText(/Screen NIFTY50 & Midcap Setups/i)
    ).toBeInTheDocument();

    // URL sanitizer rejects unsafe protocols
    expect(sanitizeApiBaseUrl("javascript:alert(1)")).toBe("http://localhost:8000");
    expect(sanitizeApiBaseUrl("https://api.example.com/")).toBe("https://api.example.com");

    fireEvent.change(screen.getByLabelText(/Search NSE ticker/i), {
      target: { value: "RELIANCE" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Research stock/i }));

    await waitFor(() => {
      expect(screen.getByText(/Score=\+0\.48/i)).toBeInTheDocument();
    });

    // Switch to LSTM Forecast & Price Map tab
    fireEvent.click(
      screen.getByRole("tab", { name: /LSTM Forecast & Price Map/i })
    );
    expect(screen.getByText("0.623419")).toBeInTheDocument();
    expect(screen.getByText("Multi-layer LSTM")).toBeInTheDocument();

    // Switch to Chart Patterns & Backtest tab
    fireEvent.click(
      screen.getByRole("tab", { name: /Chart Patterns & Backtest/i })
    );
    expect(screen.getByText("bullish_reversal")).toBeInTheDocument();
    expect(screen.getByText("head_and_shoulders")).toBeInTheDocument();
    expect(
      screen.getByText("Strong signal — historically reliable")
    ).toBeInTheDocument();

    // Fetch Filings
    fireEvent.click(screen.getByRole("button", { name: /Fetch Filings/i }));
    await waitFor(() => {
      expect(
        screen.getByText("Insider bought 50,000 shares")
      ).toBeInTheDocument();
    });
  });

  it("supports Market Scanner, Universe & Sectors, and FinBERT Sentiment error handling", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/health")) {
        return jsonResponse({ status: "ok", version: "1.0.0" });
      }
      if (url.includes("/universe/scan")) {
        return jsonResponse({
          total_alerts: 1,
          tickers_scanned: 5,
          alerts: [
            {
              ticker: "TCS",
              sector: "IT",
              cap: "large",
              timestamp: "2026-12-12T10:00:00Z",
              current_price: 4120.0,
              predicted_price: null,
              alert_type: "BUY",
              score: 0.52,
              components: { momentum: 0.3 },
              details: "Upward momentum",
              signals: ["Upward momentum"],
            },
          ],
        });
      }
      if (url.includes("/universe/sector/IT")) {
        return jsonResponse({
          sector: "IT",
          total_stocks: 6,
          bullish_count: 4,
          bearish_count: 1,
          avg_score: 0.22,
          sentiment: "bullish",
          top_picks: [
            {
              ticker: "INFY",
              timestamp: "2026-12-12T10:00:00Z",
              current_price: 1890.0,
              predicted_price: null,
              alert_type: "BUY",
              score: 0.44,
              components: {},
              details: "Breakout above resistance",
              signals: [],
            },
          ],
        });
      }
      if (url.endsWith("/sentiment")) {
        return jsonResponse({ detail: "Invalid or missing API key." }, 401);
      }
      return jsonResponse({ detail: "Not found" }, 404);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    // Market Scanner page
    fireEvent.click(screen.getByRole("button", { name: /^Market Scanner$/i }));
    fireEvent.click(screen.getByRole("button", { name: /Run Market Scan/i }));

    await waitFor(() => {
      expect(screen.getByText(/1 alerts \/ 5 scanned/i)).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "TCS" })).toBeInTheDocument();

    // Universe & Sectors page
    fireEvent.click(
      screen.getByRole("button", { name: /^Universe & Sectors$/i })
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Get Sector Summary/i })
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "INFY" })).toBeInTheDocument();
    });

    // FinBERT Sentiment page
    fireEvent.click(screen.getByRole("button", { name: /^FinBERT$/i }));
    fireEvent.change(screen.getByLabelText(/Texts to Classify/i), {
      target: { value: "TCS wins mega deal" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Analyze Sentiment/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Invalid or missing API key\./i)
      ).toBeInTheDocument();
    });
  });
});
