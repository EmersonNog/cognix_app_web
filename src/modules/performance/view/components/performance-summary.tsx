import type { ReactNode } from "react";
import {
  formatCount,
  formatDecimal,
  formatPercent,
  plural,
  trendAxisLabel,
  trendPointName,
  trendSpan,
} from "@/src/modules/performance/model/analytics-format";
import {
  analyticsPeriodLabel,
  type AnalyticsDailyGoal,
  type AnalyticsPeriod,
  type AnalyticsSummary,
  type AnalyticsTrend,
} from "@/src/modules/performance/model/analytics-types";
import { Donut, PercentLineChart } from "@/src/modules/performance/view/components/performance-charts";
import {
  Bar,
  ChartLineIcon,
  CountLegend,
  cx,
  EmptyNote,
  InsightsIcon,
  Panel,
  Trend,
} from "@/src/modules/performance/view/components/performance-parts";

/**
 * Top of the Resumo tab (the app's _HeroCard): questions solved with the
 * change versus the previous period, then accuracy, right and wrong answers.
 */
export function HeroCard({ summary, period }: { summary: AnalyticsSummary; period: AnalyticsPeriod }) {
  const { accuracyPercent: accuracy, answeredDelta, accuracyDeltaPoints: accuracyDelta } = summary;
  return (
    <section className="rounded-[18px] border border-border bg-surface-low p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)] lg:items-end">
        <div>
          <p className="text-[14px] text-muted">{period === "all" ? "Desde o começo" : analyticsPeriodLabel(period)}</p>
          <p className="mt-1.5 text-[58px] font-extrabold leading-none tracking-[-2px] tabular-nums text-foreground">
            {formatCount(summary.answered)}
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5">
            <span className="text-[14px] text-muted">Questões resolvidas</span>
            {answeredDelta != null && (
              <Trend change={answeredDelta} text={answeredDelta === 0 ? "igual" : `${Math.abs(answeredDelta)} vs anterior`} />
            )}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <HeroStat
            value={accuracy == null ? "–" : formatPercent(accuracy)}
            label="Taxa de acerto"
            trend={
              accuracyDelta == null ? null : (
                <Trend
                  change={accuracyDelta}
                  text={Math.abs(accuracyDelta) < 0.05 ? "estável" : `${formatDecimal(Math.abs(accuracyDelta))} p.p.`}
                />
              )
            }
          />
          <HeroStat value={formatCount(summary.correct)} label="Acertos" tone="text-success" />
          <HeroStat value={formatCount(summary.wrong)} label="Erros" tone="text-danger" />
        </div>
      </div>
    </section>
  );
}

function HeroStat({
  value,
  label,
  tone = "text-foreground",
  trend,
}: {
  value: string;
  label: string;
  tone?: string;
  trend?: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className={cx("text-[22px] font-bold tabular-nums", tone)}>{value}</p>
      <p className="mt-0.5 text-[13px] text-muted">{label}</p>
      {trend && <p className="mt-1">{trend}</p>}
    </div>
  );
}

/** Today's questions against the plan's daily target. */
export function DailyGoalCard({ goal }: { goal: AnalyticsDailyGoal }) {
  const target = Math.max(goal.target, 1);
  const done = goal.doneToday;
  const progress = Math.min(Math.max(done / target, 0), 1);
  const missing = target - done;
  const message =
    missing <= 0
      ? "Meta de hoje concluída. Mandou bem!"
      : `${Math.floor(progress * 100)}% da meta concluída. ${missing === 1 ? "Falta 1 questão!" : `Faltam ${missing} questões!`}`;

  return (
    <Panel title="Meta diária">
      <p>
        <span className="text-[22px] font-bold tabular-nums text-foreground">{done}</span>
        <span className="text-[15px] text-muted"> de {target} questões</span>
      </p>
      <div
        role="progressbar"
        aria-label="Meta diária"
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={Math.min(done, target)}
        className="mt-2.5"
      >
        <Bar fraction={progress} tone="success" />
      </div>
      <p className="mt-2.5 text-[14px] text-muted">{message}</p>
    </Panel>
  );
}

/** Donut of right vs wrong answers in the period. */
export function OverallAccuracyCard({ summary }: { summary: AnalyticsSummary }) {
  const accuracy = summary.accuracyPercent;
  if (summary.answered === 0 || accuracy == null) {
    return (
      <Panel title="Aproveitamento geral">
        <EmptyNote icon={<InsightsIcon />}>Responda questões neste período para ver seu aproveitamento.</EmptyNote>
      </Panel>
    );
  }
  return (
    <Panel title="Aproveitamento geral">
      <div className="flex items-center gap-6">
        <Donut
          label={`${formatPercent(accuracy)} de acertos`}
          segments={[
            { value: summary.correct, tone: "success" },
            { value: summary.wrong, tone: "danger" },
          ]}
          center={<DonutCenter value={formatPercent(accuracy)} caption="de acertos" />}
        />
        <div className="grid min-w-0 flex-1 gap-3.5">
          <CountLegend tone="success" label="Acertos" value={formatCount(summary.correct)} />
          <CountLegend tone="danger" label="Erros" value={formatCount(summary.wrong)} />
        </div>
      </div>
    </Panel>
  );
}

export function DonutCenter({ value, caption }: { value: string; caption: string }) {
  return (
    <>
      <span className="text-[26px] font-bold leading-tight tabular-nums text-foreground">{value}</span>
      <span className="text-[12px] text-muted">{caption}</span>
    </>
  );
}

/** Accuracy per point (day/week/month/quarter) of the selected period. */
export function LearningEvolutionCard({ trend }: { trend: AnalyticsTrend }) {
  const points = trend.points;
  const hasData = points.some((point) => point.accuracyPercent != null);
  return (
    <Panel
      title="Evolução do aprendizado"
      subtitle={`Sua taxa de acertos ${trendSpan(trend)}. Toque num ponto para ver o detalhe.`}
    >
      {hasData ? (
        <PercentLineChart
          values={points.map((point) => point.accuracyPercent)}
          labels={points.map((point) => trendAxisLabel(trend, point))}
          details={points.map(
            (point) => `${trendPointName(trend, point)}: ${point.correct} de ${plural(point.answered, "questão", "questões")}`,
          )}
          label={points
            .flatMap((point) =>
              point.accuracyPercent == null
                ? []
                : [`${trendPointName(trend, point)}: ${formatPercent(point.accuracyPercent)}`],
            )
            .join(", ")}
        />
      ) : (
        <EmptyNote icon={<ChartLineIcon />}>
          Sem respostas neste período. Resolva questões para acompanhar sua evolução.
        </EmptyNote>
      )}
    </Panel>
  );
}
