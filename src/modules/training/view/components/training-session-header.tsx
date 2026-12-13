import Link from "next/link";
import { ProgressBar } from "@/src/shared/view/components/cognix-ui";

const MAX_SEGMENTS = 30;

/** Question top bar (training_header.dart): close (back to the subject), thin per-question progress, counter. */
export function SessionHeader({
  currentIndex,
  total,
  closeHref,
}: {
  currentIndex: number;
  total: number;
  closeHref: string;
}) {
  const safeTotal = Math.max(1, total);
  const filled = Math.min(safeTotal, Math.max(0, currentIndex + 1));

  return (
    <div className="flex h-[52px] items-center gap-3">
      <SessionCloseLink href={closeHref} />
      <div className="min-w-0 flex-1" aria-label={`Questão ${currentIndex + 1} de ${total}`} role="group">
        {safeTotal > MAX_SEGMENTS ? (
          <ProgressBar value={(filled / safeTotal) * 100} tone="ink" className="h-1" />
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
      <span className="shrink-0 text-[15px] font-semibold tabular-nums text-foreground" aria-hidden>
        {currentIndex + 1}
        <span className="font-normal text-muted">/{total}</span>
      </span>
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
