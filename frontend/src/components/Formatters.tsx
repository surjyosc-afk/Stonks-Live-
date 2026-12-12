export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNum(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return value.toFixed(digits);
}

export function formatSigned(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(digits)}`;
}

export function badgeClass(value: string | undefined): string {
  const norm = (value || "").toLowerCase();
  if (norm === "buy" || norm === "positive" || norm === "bullish") {
    return "badge badge-buy";
  }
  if (norm === "sell" || norm === "negative" || norm === "bearish") {
    return "badge badge-sell";
  }
  return "badge badge-watch";
}

export function ErrorBanner({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="error-box" role="alert">
      <strong>{title}:</strong> {message}
    </div>
  );
}
