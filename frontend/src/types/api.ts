export interface HealthResponse {
  status: string;
  version: string;
}

export interface PredictRequest {
  ticker: string;
  period: string;
  use_mock: boolean;
}

export interface PredictResponse {
  ticker: string;
  current_price: number;
  predicted_price: number;
  scaled_output: number;
  window_size: number;
  model_info: Record<string, string | number | boolean | null>;
}

export interface SentimentRequest {
  texts: string[];
}

export interface SentimentProbabilities {
  positive: number;
  negative: number;
  neutral: number;
  [key: string]: number;
}

export interface SentimentResult {
  text: string;
  label: string;
  score: number;
  confidence: number;
  probabilities: SentimentProbabilities;
}

export interface SentimentResponse {
  results: SentimentResult[];
  composite_signal: number;
  signal_label: string;
}

export interface SignalResponse {
  ticker: string;
  timestamp: string;
  current_price: number;
  predicted_price: number | null;
  alert_type: string;
  score: number;
  components: Record<string, number>;
  details: string;
  signals: string[];
}

export interface BreakoutEvent {
  date: string;
  type: string;
  price: number;
  level: number;
  pct_through: number;
}

export interface TrendReversalEvent {
  date: string;
  type: string;
  price: number;
  rsi: number;
}

export interface HeadAndShouldersEvent {
  date: string;
  signal_date: string;
  pattern: string;
  head_price: number;
  left_shoulder: number;
  right_shoulder: number;
  neckline: number;
}

export interface BacktestResult {
  pattern: string;
  win_rate_pct: number;
  avg_return_pct: number;
  total_signals: number;
  verdict: string;
}

export interface PatternResponse {
  ticker: string;
  support: number[];
  resistance: number[];
  breakouts: BreakoutEvent[];
  trend_reversals: TrendReversalEvent[];
  head_and_shoulders: HeadAndShouldersEvent[];
  success_rates: BacktestResult[] | null;
}

export interface FilingSignal {
  type: string;
  description: string;
  score: number;
  date: string;
}

export interface FilingsResponse {
  ticker: string;
  total_signals: number;
  composite_score: number;
  signals: FilingSignal[];
}

export interface BacktestResponse {
  ticker: string;
  holding_days: number;
  results: BacktestResult[];
}

export interface UniverseAlert extends SignalResponse {
  sector?: string;
  cap?: string;
}

export interface UniverseScanResponse {
  total_alerts: number;
  tickers_scanned: number;
  alerts: UniverseAlert[];
}

export interface SectorSummaryResponse {
  sector: string;
  total_stocks: number;
  bullish_count: number;
  bearish_count: number;
  avg_score: number;
  sentiment: string;
  top_picks: UniverseAlert[];
}

export interface ApiClientConfig {
  baseUrl: string;
  apiKey?: string;
}
