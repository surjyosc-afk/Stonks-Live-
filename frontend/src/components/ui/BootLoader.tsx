interface BootLoaderProps {
  onDismiss: () => void;
}

export function BootLoader({ onDismiss }: BootLoaderProps) {
  return (
    <div className="boot-overlay" role="status" aria-label="Loading STONKS">
      <div className="boot-card">
        <div className="boot-bars" aria-hidden="true">
          <span className="boot-bar b1" />
          <span className="boot-bar b2" />
          <span className="boot-bar b3" />
        </div>
        <div className="boot-brand">STONKS™</div>
        <div className="boot-sub">Developed by Ojyrus &amp; HASHR</div>
        <div className="boot-progress-track">
          <div className="boot-progress-fill" />
        </div>
        <button type="button" className="boot-skip" onClick={onDismiss}>
          Skip
        </button>
      </div>
    </div>
  );
}
