export function SkeletonPanel({ rows = 4 }: { rows?: number }) {
  return (
    <div className="panel skeleton-panel" aria-busy="true" aria-label="Loading content">
      <div className="skeleton-line skeleton-title" />
      <div className="skeleton-kpi-row">
        <div className="skeleton-box" />
        <div className="skeleton-box" />
        <div className="skeleton-box" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-line" />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="skeleton-table" aria-busy="true" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-line" />
      ))}
    </div>
  );
}
