import { useState } from "react";
import { GLOSSARY, type GlossaryKey } from "../../data/glossary";

interface InfoTipProps {
  topic: GlossaryKey;
}

export function InfoTip({ topic }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY[topic];

  return (
    <span
      className="infotip-wrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="infotip-btn"
        aria-label={`Explain ${entry.term}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        ?
      </button>
      {open && (
        <span className="infotip-popover" role="tooltip">
          <strong className="infotip-title">{entry.term}</strong>
          <span className="infotip-body">{entry.definition}</span>
        </span>
      )}
    </span>
  );
}
