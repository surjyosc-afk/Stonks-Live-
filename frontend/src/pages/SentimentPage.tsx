import { FormEvent, useState } from "react";
import { createApiClient } from "../api/client";
import {
  ErrorBanner,
  badgeClass,
  formatNum,
  formatSigned,
} from "../components/Formatters";
import { InfoTip } from "../components/ui/InfoTip";
import { SkeletonPanel } from "../components/ui/Skeleton";
import type { SentimentResponse } from "../types/api";

interface SentimentPageProps {
  client: ReturnType<typeof createApiClient>;
}

const SAMPLE_HEADLINES = [
  "Reliance Industries reports record quarterly profit on strong retail growth",
  "IT sector faces margin pressure amid cautious global client spending",
  "HDFC Bank maintains steady asset quality in Q3 operational update",
].join("\n");

export function SentimentPage({ client }: SentimentPageProps) {
  const [rawInput, setRawInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SentimentResponse | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const texts = rawInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (texts.length === 0) {
      setError("Enter at least one headline or financial statement.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await client.analyzeSentiment({ texts });
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Sentiment analysis failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container main-content animate-in">
      <section className="route-hero">
        <header className="route-hero-head" style={{ marginBottom: 0 }}>
          <div>
            <div className="page-kicker">FINBERT INTELLIGENCE</div>
            <h1 className="page-title">
              Financial news sentiment terminal <InfoTip topic="FinBERT" />
            </h1>
            <p className="page-desc">
              Analyze financial headlines, earnings commentary or market news
              using ProsusAI/finbert to quantify positive, negative and neutral
              tone.
            </p>
          </div>
        </header>
      </section>

      <div className="compliance-banner">
        <strong>Prototype &amp; Compliance Notice:</strong> FinBERT outputs
        reflect text tone probabilities and are not a guarantee of future
        stock movement.
      </div>

      <form className="panel" onSubmit={handleSubmit}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Headline &amp; Text Input</h2>
            <div className="panel-subtitle">
              Enter one headline or sentence per line. Each line is scored
              independently and aggregated into a composite signal.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setRawInput(SAMPLE_HEADLINES)}
          >
            Insert Sample Headlines
          </button>
        </div>

        <div className="field" style={{ marginBottom: 12 }}>
          <label htmlFor="sent-texts">Texts to Classify</label>
          <textarea
            id="sent-texts"
            className="textarea"
            rows={5}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={
              "Reliance Industries reports record quarterly profit\nNifty50 drops 2% amid global sell-off"
            }
          />
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "Running FinBERT..." : "Analyze Sentiment"}
          </button>
          <span className="panel-meta">
            Model output only — sentiment classification does not guarantee
            future price movement.
          </span>
        </div>
      </form>

      {error && <ErrorBanner title="Sentiment Error" message={error} />}

      {loading && <SkeletonPanel rows={3} />}

      {!loading && result && (
        <section className="panel" aria-label="Sentiment Results">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Classification Results</h2>
              <div className="panel-subtitle">
                Calibrated FinBERT probabilities across {result.results.length}{" "}
                submitted item(s).
              </div>
            </div>
            <span className={badgeClass(result.signal_label)}>
              {result.signal_label}
            </span>
          </div>

          <div className="kpi-row">
            <div className="kpi">
              <div className="kpi-label">Composite Signal</div>
              <div
                className={`kpi-value num ${
                  result.composite_signal > 0
                    ? "pos"
                    : result.composite_signal < 0
                      ? "neg"
                      : ""
                }`}
              >
                {formatSigned(result.composite_signal, 4)}
              </div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Overall Tone</div>
              <div className="kpi-value">{result.signal_label}</div>
            </div>
            <div className="kpi">
              <div className="kpi-label">Items Scored</div>
              <div className="kpi-value num">{result.results.length}</div>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Text</th>
                  <th>Label</th>
                  <th className="num">Score</th>
                  <th className="num">Confidence</th>
                  <th className="num">Positive</th>
                  <th className="num">Negative</th>
                  <th className="num">Neutral</th>
                  <th>Distribution</th>
                </tr>
              </thead>
              <tbody>
                {result.results.map((item, idx) => {
                  const posPct = (item.probabilities.positive ?? 0) * 100;
                  const negPct = (item.probabilities.negative ?? 0) * 100;
                  const neuPct = (item.probabilities.neutral ?? 0) * 100;
                  return (
                    <tr key={idx}>
                      <td>{item.text}</td>
                      <td>
                        <span className={badgeClass(item.label)}>
                          {item.label}
                        </span>
                      </td>
                      <td className="num">{formatSigned(item.score, 2)}</td>
                      <td className="num">
                        {formatNum(item.confidence * 100, 2)}%
                      </td>
                      <td className="num pos">{formatNum(posPct, 2)}%</td>
                      <td className="num neg">{formatNum(negPct, 2)}%</td>
                      <td className="num">{formatNum(neuPct, 2)}%</td>
                      <td>
                        <div
                          className="prob-bar"
                          title={`+${formatNum(posPct, 1)}% / ~${formatNum(neuPct, 1)}% / -${formatNum(negPct, 1)}%`}
                        >
                          <div
                            className="prob-seg-pos"
                            style={{ width: `${posPct}%` }}
                          />
                          <div
                            className="prob-seg-neu"
                            style={{ width: `${neuPct}%` }}
                          />
                          <div
                            className="prob-seg-neg"
                            style={{ width: `${negPct}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="disclaimer-note">
            Note: FinBERT sentiment reflects language tone in the provided text
            and is not a guarantee of future stock performance.
          </p>
        </section>
      )}
    </div>
  );
}
