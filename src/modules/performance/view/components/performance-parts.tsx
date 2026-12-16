import type { ReactNode } from "react";

/**
 * Small pieces shared by the Análise tabs, sized like the app's
 * performance_view.dart / performance_charts.dart.
 */

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/**
 * Pens of the analysis. The theme has no warning/blue tokens, so (like the
 * app) "Atenção" yellow, the guided-resolution blue and the chart blue follow
 * light/dark directly.
 */
export type Tone = "success" | "warning" | "danger" | "guided" | "chart" | "track";

export const TONE_BG: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-[#B7791F] dark:bg-[#FFC857]",
  danger: "bg-danger",
  guided: "bg-[#2F5BD3] dark:bg-[#7AA7FF]",
  chart: "bg-[#5B9CF2] dark:bg-[#7FB2FF]",
  track: "bg-surface-high",
};

export const TONE_TEXT: Record<Tone, string> = {
  success: "text-success",
  warning: "text-[#B7791F] dark:text-[#FFC857]",
  danger: "text-danger",
  guided: "text-[#2F5BD3] dark:text-[#7AA7FF]",
  chart: "text-[#5B9CF2] dark:text-[#7FB2FF]",
  track: "text-surface-high",
};

/** Green ≥ 70%, yellow 50–69%, red < 50%. */
export function accuracyTone(percent: number): Tone {
  if (percent >= 70) return "success";
  if (percent >= 50) return "warning";
  return "danger";
}

/** Full-width grey band between sections, as native list screens do. */
export function SectionBand() {
  return <div aria-hidden className="hidden" />;
}

/** One analysis panel as a desktop card: heading, optional explanation, content. */
export function Panel({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="rounded-[18px] border border-border bg-surface-low p-5 sm:p-6">
      <h2 className="text-[20px] font-bold tracking-[-0.3px] text-foreground">{title}</h2>
      {subtitle && <p className="mt-1 text-[13px] leading-[1.35] text-muted">{subtitle}</p>}
      <div className="mt-[18px]">{children}</div>
    </section>
  );
}

/** Friendly placeholder inside a section with no data yet. */
export function EmptyNote({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="shrink-0 text-muted">{icon}</span>
      <p className="min-w-0 flex-1 text-[14px] leading-[1.4] text-muted">{children}</p>
    </div>
  );
}

/** "▲ 4,5 p.p." in green, "▼ …" in red, neutral when flat. */
export function Trend({ change, text }: { change: number; text: string }) {
  const tone = change > 0 ? "text-success" : change < 0 ? "text-danger" : "text-muted";
  const arrow = change > 0 ? "▲ " : change < 0 ? "▼ " : "";
  return (
    <span className={cx("text-[12px] font-semibold tabular-nums", tone)}>
      {arrow}
      {text}
    </span>
  );
}

/** Dot, label and number of a donut legend. */
export function CountLegend({ tone, label, value }: { tone: Tone; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span aria-hidden className={cx("h-3 w-3 shrink-0 rounded-full", TONE_BG[tone])} />
      <span className="min-w-0 flex-1 text-[14px] text-muted">{label}</span>
      <span className="text-[18px] font-bold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

/** Colored dot + label, for chart legends. */
export function LegendDot({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={cx("h-2.5 w-2.5 shrink-0 rounded-full", TONE_BG[tone])} />
      <span className="text-[13px] text-muted">{label}</span>
    </span>
  );
}

/** Rounded 10px track filled to `fraction` (0–1); grows in when first shown. */
export function Bar({ fraction, tone }: { fraction: number; tone: Tone }) {
  const pct = Math.max(0, Math.min(1, fraction)) * 100;
  return (
    <div aria-hidden className="h-2.5 w-full overflow-hidden rounded-[5px] bg-surface-high">
      <div
        className={cx(
          "h-full origin-left transition-[width,scale] duration-[650ms] ease-out starting:scale-x-0 motion-reduce:transition-none",
          TONE_BG[tone],
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      className="shrink-0"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

/** insights_outlined */
export function InsightsIcon() {
  return (
    <Icon>
      <polyline points="3 18 9 11 13 15 21 6" />
      <path d="M15.5 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" />
    </Icon>
  );
}

/** show_chart */
export function ChartLineIcon() {
  return (
    <Icon>
      <polyline points="3 17 9 11 13 15 21 7" />
    </Icon>
  );
}

/** menu_book_outlined */
export function BookIcon() {
  return (
    <Icon>
      <path d="M2 5.5c3-1.3 6.5-1.3 10 .8v13.2c-3.5-2.1-7-2.1-10-.8z" />
      <path d="M22 5.5c-3-1.3-6.5-1.3-10 .8v13.2c3.5-2.1 7-2.1 10-.8z" />
    </Icon>
  );
}

/** stacked_bar_chart */
export function BarsIcon() {
  return (
    <Icon>
      <rect x="4" y="10" width="4" height="10" rx="0.5" />
      <rect x="10" y="4" width="4" height="16" rx="0.5" />
      <rect x="16" y="13" width="4" height="7" rx="0.5" />
    </Icon>
  );
}

/** psychology_alt */
export function MindIcon() {
  return (
    <Icon>
      <path d="M9 21v-3.2A7 7 0 1 1 19 11.5l1.6 3.3H19v2.2a2 2 0 0 1-2 2h-2.5V21" />
      <path d="M10.4 8.6a2 2 0 1 1 2.6 1.9c-.6.2-1 .7-1 1.3v.4" />
      <line x1="12" y1="14.2" x2="12.01" y2="14.2" />
    </Icon>
  );
}

/** lightbulb_outline */
export function BulbIcon() {
  return (
    <Icon>
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" />
    </Icon>
  );
}

/** Material expand_more / expand_less. */
export function ExpandIcon({ open, size = 20 }: { open: boolean; size?: number }) {
  return (
    <svg
      className="shrink-0"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <polyline points={open ? "6 15 12 9 18 15" : "6 9 12 15 18 9"} />
    </svg>
  );
}
