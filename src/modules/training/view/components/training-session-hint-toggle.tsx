"use client";

import { useState } from "react";

/** Collapsed "Ver dica" text button that expands the hint inline (training_hint_toggle.dart). */
export function HintToggle({ tip, onOpened }: { tip: string; onOpened?: () => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          if (!expanded) onOpened?.();
          setExpanded(!expanded);
        }}
        className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-[10px] px-2 text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 18h6" />
          <path d="M10 21h4" />
          <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z" />
        </svg>
        {expanded ? "Ocultar dica" : "Ver dica"}
        <svg
          className={`text-muted transition-transform ${expanded ? "rotate-180" : ""}`}
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {expanded && (
        <p className="whitespace-pre-wrap pb-2 pt-1 font-[family-name:var(--font-reading)] text-[15px] leading-[1.5] text-foreground">
          {tip}
        </p>
      )}
    </div>
  );
}
