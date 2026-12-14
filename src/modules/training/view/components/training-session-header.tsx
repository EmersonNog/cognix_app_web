import Link from "next/link";
import type { ReactNode } from "react";
import { ProgressBar } from "@/src/shared/view/components/cognix-ui";

const MAX_SEGMENTS = 30;

/**
 * Question top bar (training_header.dart): close (back to the subject), thin
 * per-question progress, counter (from `sm` up) and the `actions` (timer, report flag).
 */
export function SessionHeader({
  currentIndex,
  total,
  closeHref,
  actions,
}: {
  currentIndex: number;
  total: number;
  closeHref: string;
  actions?: ReactNode;
}) {
  const safeTotal = Math.max(1, total);
  const filled = Math.min(safeTotal, Math.max(0, currentIndex + 1));

  return (
    <div className="flex h-[52px] items-center gap-3">
      <SessionCloseLink href={closeHref} />
      <div className="min-w-0 flex-1" aria-label={`Questão ${currentIndex + 1} de ${total}`} role="group">
        {safeTotal > MAX_SEGMENTS ? (
          <ProgressBar value={(filled / safeTotal) * 100} tone="ink" className="h-1!" />
        ) : (
          <div className="flex gap-[3px]" aria-hidden>
            {Array.from({ length: safeTotal }, (_, i) => (
              <span
                key={i}
                className={`h-1 flex-1 rounded-[2px] transition-colors ${i < filled ? "bg-foreground" : "bg-surface-high"}`}
              />
            ))}
          </div>
        )}
      </div>
      <span className="hidden shrink-0 text-[15px] font-semibold tabular-nums text-foreground sm:inline" aria-hidden>
        {currentIndex + 1}
        <span className="font-normal text-muted">/{total}</span>
      </span>
      {actions && <div className="-mr-2.5 flex shrink-0 items-center">{actions}</div>}
    </div>
  );
}

/** "Fechar" (×) of the session and result screens: back to the subject page. */
export function SessionCloseLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Fechar"
      title="Fechar"
      className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </Link>
  );
}

/** Report flag at the end of the top bar (app's flag_outlined "Reportar questão"). */
export function SessionReportButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Reportar questão"
      title="Reportar questão"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-low hover:text-foreground"
    >
      <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 21V4" />
        <path d="M5 4h11l-2 4 2 4H5" />
      </svg>
    </button>
  );
}
