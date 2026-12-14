import type { ReactNode } from "react";

/** Vertical padding of the app's pinned rows, plus the phone's safe area below. */
const PADDING = {
  // training_session_body.dart: EdgeInsets.fromLTRB(20, 8, 20, 12)
  session: "pt-2 pb-[calc(12px+env(safe-area-inset-bottom))]",
  // training_results_screen.dart _ActionsColumn: EdgeInsets.fromLTRB(24, 12, 24, 8)
  result: "pt-3 pb-[calc(8px+env(safe-area-inset-bottom))]",
};

/**
 * Bottom actions pinned outside the scroll, like the app's Column(Expanded(scroll), actions).
 * Sticky, not fixed: as the page's last block it keeps its own height in the flow, so the
 * content above never runs under it whatever the bar holds. The page column must fill the
 * viewport (`flex-1`) for the bar to rest on the bottom edge when the content is short.
 */
export function SessionActionBar({ variant, children }: { variant: keyof typeof PADDING; children: ReactNode }) {
  return <div className={`sticky bottom-0 z-10 bg-background ${PADDING[variant]}`}>{children}</div>;
}

/** Top bar kept in place while the content scrolls (app: header above the Expanded scroll). */
export function SessionTopBar({ children }: { children: ReactNode }) {
  return <div className="sticky top-0 z-10 bg-background">{children}</div>;
}
