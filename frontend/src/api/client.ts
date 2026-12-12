import type {
  ApiClientConfig,
  BacktestResponse,
  FilingsResponse,
  HealthResponse,
  PatternResponse,
  PredictRequest,
  PredictResponse,
  SectorSummaryResponse,
  SentimentRequest,
  SentimentResponse,
  SignalResponse,
  UniverseScanResponse,
} from "../types/api";

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export function sanitizeApiBaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin + parsed.pathname.replace(/\/+$/, "");
    }
  } catch {
    // Fall back to default URL
  }
  return DEFAULT_API_BASE_URL;
}

function buildHeaders(apiKey?: string, hasBody?: boolean): HeadersInit {
  const headers: Record<string, string> = {};
  if (hasBody) {
    headers["Content-Type"] = "application/json";
  }
  if (apiKey && apiKey.trim()) {
    headers["X-API-Key"] = apiKey.trim();
  }
  return headers;
}

async function requestJson<T>(
  config: ApiClientConfig,
  path: string,
  init?: RequestInit
): Promise<T> {
  const base = sanitizeApiBaseUrl(config.baseUrl);
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...buildHeaders(config.apiKey, Boolean(init?.body)),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status} ${response.statusText}`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload?.detail) {
        detail = payload.detail;
      }
    } catch {
      // Keep status text when body is not JSON
    }
    throw new ApiError(response.status, detail);
  }

  return (await response.json()) as T;
}

export function createApiClient(config: ApiClientConfig) {
  return {
    getHealth: () => requestJson<HealthResponse>(config, "/health"),

    predict: (body: PredictRequest) =>
      requestJson<PredictResponse>(config, "/predict", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    analyzeSentiment: (body: SentimentRequest) =>
      requestJson<SentimentResponse>(config, "/sentiment", {
        method: "POST",
        body: JSON.stringify(body),
      }),

    getSignals: (
      ticker: string,
      params: { period: string; use_mock: boolean; include_news: boolean }
    ) => {
      const qs = new URLSearchParams({
        period: params.period,
        use_mock: String(params.use_mock),
        include_news: String(params.include_news),
      });
      return requestJson<SignalResponse>(
        config,
        `/signals/${encodeURIComponent(ticker)}?${qs.toString()}`
      );
    },

    getPatterns: (
      ticker: string,
      params: { period: string; use_mock: boolean; include_backtest: boolean }
    ) => {
      const qs = new URLSearchParams({
        period: params.period,
        use_mock: String(params.use_mock),
        include_backtest: String(params.include_backtest),
      });
      return requestJson<PatternResponse>(
        config,
        `/patterns/${encodeURIComponent(ticker)}?${qs.toString()}`
      );
    },

    getFilings: (ticker: string) =>
      requestJson<FilingsResponse>(
        config,
        `/filings/${encodeURIComponent(ticker)}`
      ),

    getBacktest: (
      ticker: string,
      params: { period: string; holding_days: number; use_mock: boolean }
    ) => {
      const qs = new URLSearchParams({
        period: params.period,
        holding_days: String(params.holding_days),
        use_mock: String(params.use_mock),
      });
      return requestJson<BacktestResponse>(
        config,
        `/backtest/${encodeURIComponent(ticker)}?${qs.toString()}`
      );
    },

    scanUniverse: (params: {
      index: string;
      sector?: string;
      cap?: string;
      min_score: number;
      max_tickers: number;
      use_mock: boolean;
    }) => {
      const qs = new URLSearchParams({
        index: params.index,
        min_score: String(params.min_score),
        max_tickers: String(params.max_tickers),
        use_mock: String(params.use_mock),
      });
      if (params.sector && params.sector.trim()) {
        qs.set("sector", params.sector.trim());
      }
      if (params.cap && params.cap.trim()) {
        qs.set("cap", params.cap.trim());
      }
      return requestJson<UniverseScanResponse>(
        config,
        `/universe/scan?${qs.toString()}`
      );
    },

    getSectorSummary: (
      sector: string,
      params: { max_tickers: number; use_mock: boolean }
    ) => {
      const qs = new URLSearchParams({
        max_tickers: String(params.max_tickers),
        use_mock: String(params.use_mock),
      });
      return requestJson<SectorSummaryResponse>(
        config,
        `/universe/sector/${encodeURIComponent(sector)}?${qs.toString()}`
      );
    },
  };
}
