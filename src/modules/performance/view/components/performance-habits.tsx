import {
  CALENDAR_WEEKDAYS,
  formatDuration,
  formatPercent,
  monthLabel,
  plural,
  trendAxisLabel,
  trendPointName,
  trendSpan,
} from "@/src/modules/performance/model/analytics-format";
import type {
  AnalyticsAutonomy,
  AnalyticsCalendar,
  AnalyticsMonth,
  AnalyticsSummary,
  AnalyticsTrend,
} from "@/src/modules/performance/model/analytics-types";
import { Donut, PercentLineChart } from "@/src/modules/performance/view/components/performance-charts";
import {
  ChartLineIcon,
  CountLegend,
  cx,
  EmptyNote,
  MindIcon,
  Panel,
  type Tone,
} from "@/src/modules/performance/view/components/performance-parts";
import { DonutCenter } from "@/src/modules/performance/view/components/performance-summary";

const NO_AUTONOMY_DATA = "Ainda sem dados: comece a responder para ver sua autonomia";

/** Time, pace, streak and review backlog as a 2×2 metric grid (the app's _HabitsGrid). */
export function HabitsGrid({ summary }: { summary: AnalyticsSummary }) {
  const avgSeconds = summary.avgSecondsPerQuestion;
  return (
    <Panel title="Rotina de estudo">
      <dl className="grid grid-cols-2">
        <Metric label="Tempo de estudo" value={formatDuration(summary.studySeconds)} className="border-b pb-4" />
        <Metric
          label="Média por questão"
          value={avgSeconds == null ? "–" : formatDuration(avgSeconds)}
          className="border-b border-l pb-4 pl-4"
        />
        <Metric label="Sequência" value={plural(summary.streakDays, "dia", "dias")} className="pt-4" />
        <Metric
          label="Para revisar"
          value={plural(summary.reviewCount, "questão", "questões")}
          className="border-l pl-4 pt-4"
        />
      </dl>
    </Panel>
  );
}

/** Small caption over a large tabular number. */
function Metric({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className={cx("min-w-0 border-surface-high", className)}>
      <dt className="text-[12px] font-medium tracking-[0.2px] text-muted">{label}</dt>
      <dd className="mt-1.5 truncate text-[min(22px,5.6vw)] font-bold tabular-nums text-foreground">
        {value}
      </dd>
    </div>
  );
}

/** How often the student answers without help, with the hint, or with the tutor. */
export function AutonomyCard({ autonomy }: { autonomy: AnalyticsAutonomy }) {
  const tracked = autonomy.tracked;
  if (tracked <= 0) {
    return (
      <Panel title="Autonomia na resolução">
        <EmptyNote icon={<MindIcon />}>{NO_AUTONOMY_DATA}</EmptyNote>
      </Panel>
    );
  }
  const share = (count: number) => (count / tracked) * 100;
  const noHelp = share(autonomy.noHelp);
  const rows: { tone: Tone; label: string; value: number }[] = [
    { tone: "success", label: "Sem ajuda", value: noHelp },
    { tone: "warning", label: "Com dicas", value: share(autonomy.hint) },
    { tone: "guided", label: "Com resolução guiada", value: share(autonomy.tutor) },
  ];

  return (
    <Panel
      title="Autonomia na resolução"
      subtitle="Quantas questões você resolveu sozinho, com dica ou com o professor."
    >
      <div className="flex items-center gap-6">
        <Donut
          label={`${formatPercent(noHelp)} de autonomia`}
          segments={rows.map((row) => ({ value: row.value, tone: row.tone }))}
          center={<DonutCenter value={formatPercent(noHelp)} caption="autonomia" />}
        />
        <div className="grid min-w-0 flex-1 gap-3">
          {rows.map((row) => (
            <CountLegend key={row.label} tone={row.tone} label={row.label} value={formatPercent(row.value)} />
          ))}
        </div>
      </div>
    </Panel>
  );
}

/** Share of answers without help per point of the selected period. */
export function AutonomyEvolutionCard({ trend }: { trend: AnalyticsTrend }) {
  const points = trend.points;
  const hasData = points.some((point) => point.noHelpPercent != null);
  return (
    <Panel title="Evolução da autonomia" subtitle={`Parte das questões resolvidas sem ajuda, ${trendSpan(trend)}.`}>
      {hasData ? (
        <PercentLineChart
          values={points.map((point) => point.noHelpPercent)}
          labels={points.map((point) => trendAxisLabel(trend, point))}
          details={points.map((point) => `${trendPointName(trend, point)}: ${plural(point.tracked, "questão", "questões")}`)}
          label={points
            .flatMap((point) =>
              point.noHelpPercent == null
                ? []
                : [`${trendPointName(trend, point)}: ${formatPercent(point.noHelpPercent)} sem ajuda`],
            )
            .join(", ")}
        />
      ) : (
        <EmptyNote icon={<ChartLineIcon />}>{NO_AUTONOMY_DATA}</EmptyNote>
      )}
    </Panel>
  );
}

const HEAT_BG = ["bg-surface-high", "bg-success/28", "bg-success/50", "bg-success/75", "bg-success"];

/** 0 for no questions, else 1–4 by share of the month's busiest day. */
function heatLevel(answered: number, maxAnswered: number): number {
  if (answered <= 0 || maxAnswered <= 0) return 0;
  return Math.min(Math.max(Math.ceil((answered / maxAnswered) * 4), 1), 4);
}

/** Month heatmap of answered questions per day; weeks start on Sunday. */
export function StudyCalendarCard({
  calendar,
  today,
  onMonthChange,
}: {
  calendar: AnalyticsCalendar;
  today: Date;
  onMonthChange: (month: AnalyticsMonth) => void;
}) {
  const { year, month } = calendar.month;
  const isCurrentOrLater =
    year > today.getFullYear() || (year === today.getFullYear() && month >= today.getMonth() + 1);
  const answeredByDay = new Map<number, number>();
  for (const day of calendar.days) answeredByDay.set(day.date.getDate(), day.answered);
  const maxAnswered = Math.max(0, ...answeredByDay.values());
  const daysInMonth = new Date(year, month, 0).getDate();
  const leading = new Date(year, month - 1, 1).getDay();
  const activeDays = [...answeredByDay.values()].filter((value) => value > 0).length;
  const todayTime = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const shift = (delta: number) => {
    const date = new Date(year, month - 1 + delta, 1);
    onMonthChange({ year: date.getFullYear(), month: date.getMonth() + 1 });
  };

  return (
    <Panel title="Frequência de estudos">
      <div className="flex items-center">
        <MonthButton label="Mês anterior" direction="previous" onClick={() => shift(-1)} />
        <p className="min-w-0 flex-1 text-center text-[15px] font-semibold text-foreground">
          {monthLabel(calendar.month)}
        </p>
        <MonthButton label="Próximo mês" direction="next" disabled={isCurrentOrLater} onClick={() => shift(1)} />
      </div>
      <div aria-hidden className="mt-2 grid grid-cols-7">
        {CALENDAR_WEEKDAYS.map((label) => (
          <span key={label} className="text-center text-[12px] text-muted">
            {label}
          </span>
        ))}
      </div>
      <ol className="mt-1.5 grid grid-cols-7">
        {Array.from({ length: leading }, (_, i) => (
          <li key={`blank-${i}`} aria-hidden />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const answered = answeredByDay.get(day) ?? 0;
          const level = heatLevel(answered, maxAnswered);
          const time = new Date(year, month - 1, day).getTime();
          const isFuture = time > todayTime;
          return (
            <li key={day} className="p-[2.5px]">
              <span
                role="img"
                aria-label={`Dia ${day}: ${plural(answered, "questão", "questões")}`}
                className={cx(
                  "flex aspect-square items-center justify-center rounded-[6px] text-[12px] font-semibold tabular-nums",
                  isFuture ? "bg-surface-high/40 text-muted/60" : HEAT_BG[level],
                  !isFuture && (level >= 3 ? "text-background" : "text-foreground"),
                  time === todayTime && "border-[1.5px] border-foreground",
                )}
              >
                {day}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[13px] text-muted">
        {activeDays === 0
          ? "Nenhum dia de estudo neste mês"
          : `${plural(activeDays, "dia", "dias")} com estudo neste mês`}
      </p>
      <div aria-hidden className="mt-2.5 flex items-center justify-end">
        <span className="min-w-0 text-right text-[11px] text-muted">Menos questões</span>
        <span className="ml-1.5 flex shrink-0">
          {HEAT_BG.map((tone) => (
            <span key={tone} className={cx("mr-[3px] h-3 w-3 rounded-[3px]", tone)} />
          ))}
        </span>
        <span className="ml-[3px] min-w-0 text-[11px] text-muted">Mais questões</span>
      </div>
    </Panel>
  );
}

function MonthButton({
  label,
  direction,
  disabled = false,
  onClick,
}: {
  label: string;
  direction: "previous" | "next";
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low disabled:cursor-not-allowed disabled:text-surface-high disabled:hover:bg-transparent"
    >
      <svg className="shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <polyline points={direction === "previous" ? "15 18 9 12 15 6" : "9 18 15 12 9 6"} />
      </svg>
    </button>
  );
}
