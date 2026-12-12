const SERIES = [
  { x: 42, y: 176 },
  { x: 84, y: 158 },
  { x: 126, y: 166 },
  { x: 168, y: 136 },
  { x: 210, y: 148 },
  { x: 252, y: 112 },
  { x: 294, y: 122 },
  { x: 336, y: 96 },
];

export function HeroResearchSchematic() {
  const polyline = SERIES.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <figure className="hero-visual-panel" style={{ margin: 0 }}>
      <div className="hero-visual-head mono">
        <span>MARKET ARCHITECTURE // SCHEMATIC</span>
        <span>OBSERVED VS. MODEL ESTIMATE</span>
      </div>

      <svg
        viewBox="0 0 420 230"
        fill="none"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Illustrative market trajectory and calibration schematic"
      >
        {/* Steel blue calibration grid */}
        <line x1="20" y1="60" x2="400" y2="60" stroke="#25364A" strokeDasharray="3 4" />
        <line x1="20" y1="120" x2="400" y2="120" stroke="#25364A" strokeDasharray="3 4" />
        <line x1="20" y1="180" x2="400" y2="180" stroke="#25364A" strokeDasharray="3 4" />

        {/* Concentric calibration rings */}
        <circle cx="240" cy="108" r="78" stroke="#25364A" strokeWidth="1" />
        <circle cx="240" cy="108" r="56" stroke="#25364A" strokeWidth="1" strokeDasharray="4 4" />

        {/* Single restrained signal-magenta visual artwork arc */}
        <path
          d="M 164 78 A 84 84 0 0 1 322 122"
          stroke="#E34D9B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Observed historical trajectory */}
        <polyline
          points={polyline}
          stroke="#55C7F2"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Forecast extension (dashed ice-blue) */}
        <line
          x1="336"
          y1="96"
          x2="384"
          y2="76"
          stroke="#B9E9FA"
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />
        <circle cx="384" cy="76" r="4" fill="#B9E9FA" />
        <text x="352" y="64" fill="#B9E9FA" fontSize="9" fontFamily="JetBrains Mono, monospace">
          T+1 EST.
        </text>

        {/* Observed data nodes */}
        {SERIES.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r={idx === SERIES.length - 1 ? 4.5 : 3}
            fill={idx === SERIES.length - 1 ? "#55C7F2" : "#E8EDF3"}
          />
        ))}
      </svg>

      <figcaption className="hero-visual-foot">
        <span>Illustrative schematic. Live figures load in Stock Workbench.</span>
        <span className="mono">STONKS™ // NSE</span>
      </figcaption>
    </figure>
  );
}
