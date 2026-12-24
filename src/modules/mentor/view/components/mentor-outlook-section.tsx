import type { ReactNode } from "react";
import { useMentorOutlook } from "@/src/modules/mentor/controller/use-mentor-outlook";
import {
  MENTOR_GOAL_CHANCE_LABELS,
  type MentorGoalChance,
  type MentorMonthlyGoalSignal,
  type MentorOutlook,
  type MentorSignal,
  type MentorWeeklyGoalSignal,
} from "@/src/modules/mentor/model/mentor-types";
import {
  Bars,
  PracticeRows,
  questionsLabel,
  SectionLoadState,
  SignalText,
} from "@/src/modules/mentor/view/components/mentor-signal-parts";
import { Section, SectionTitle } from "@/src/shared/view/components/cognix-ui";

const TITLE = "Suas previsões";
const SUBTITLE = "Contas feitas com o seu próprio histórico. São estimativas, não garantias.";

/**
 * "Suas previsões" in the Mentoria: rhythm, accuracy trend and the week's and
 * month's goals from `GET /mentor/outlook`. It loads by itself, so a slow or
 * failed request only shows here.
 */
export function MentorOutlookSection() {
  const outlook = useMentorOutlook();

  if (outlook.data) return <MentorOutlookBlocks outlook={outlook.data} />;
  return (
    <Section>
      <SectionTitle title={TITLE} subtitle={SUBTITLE} />
      <SectionLoadState loading={outlook.loading} loadingLabel="Fazendo as contas…" onRetry={outlook.reload} />
    </Section>
  );
}

export function MentorOutlookBlocks({ outlook }: { outlook: MentorOutlook }) {
  const { rhythm, accuracyTrend, weeklyGoal, monthlyGoal } = outlook;
  if (!rhythm && !accuracyTrend && !weeklyGoal && !monthlyGoal) return null;
  return (
    <Section>
      <SectionTitle title={TITLE} subtitle={SUBTITLE} />
      <div>
        {rhythm && (
          <Block signal={rhythm}>
            {rhythm.reasons.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-[14px] leading-[1.45] text-muted">
                {rhythm.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
          </Block>
        )}
        {accuracyTrend && (
          <Block signal={accuracyTrend}>
            {accuracyTrend.groups.length > 0 && (
              <Bars
                rows={accuracyTrend.groups.map((group, index) => ({
                  key: group.label,
                  label: group.label,
                  note: questionsLabel(group.answered),
                  percent: group.accuracy,
                  strong: index === 0,
                }))}
              />
            )}
            <PracticeRows items={accuracyTrend.falling} />
          </Block>
        )}
        {weeklyGoal && (
          <Block signal={weeklyGoal} badge={weeklyGoal.chance && <ChanceBadge chance={weeklyGoal.chance} />}>
            <PerDay signal={weeklyGoal} />
          </Block>
        )}
        {monthlyGoal && (
          <Block signal={monthlyGoal}>{monthlyGoal.target > 0 && <MonthBar signal={monthlyGoal} />}</Block>
        )}
      </div>
    </Section>
  );
}

function Block({ signal, badge, children }: { signal: MentorSignal; badge?: ReactNode; children: ReactNode }) {
  return (
    <div className="border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="text-[17px] font-semibold text-foreground">{signal.title}</h3>
        {badge}
      </div>
      <SignalText signal={signal} />
      {children}
    </div>
  );
}

/** The level in words; a hard week is said in ink, never in red. */
function ChanceBadge({ chance }: { chance: MentorGoalChance }) {
  const good = chance === "done" || chance === "high";
  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${
        good ? "border-highlight bg-highlight text-on-highlight" : "border-border text-foreground"
      }`}
    >
      {MENTOR_GOAL_CHANCE_LABELS[chance]}
    </span>
  );
}

function PerDay({ signal }: { signal: MentorWeeklyGoalSignal }) {
  if (!signal.perDay) return null;
  return (
    <p className="mt-2 text-[14px] text-muted">
      <span className="font-semibold tabular-nums text-foreground">{signal.perDay}</span>{" "}
      {signal.daysLeft === 1 ? "hoje, último dia da semana" : "por dia até domingo"}
    </p>
  );
}

/** Done in marca-texto over the projection in light ink, both on the goal's scale. */
function MonthBar({ signal }: { signal: MentorMonthlyGoalSignal }) {
  const { done, target, projected } = signal;
  const width = (value: number) => `${Math.min(100, (value / target) * 100)}%`;
  return (
    <div className="mt-4">
      <div className="relative h-2 overflow-hidden rounded-full bg-surface-high" aria-hidden>
        {projected !== null && (
          <span className="absolute inset-y-0 left-0 rounded-full bg-foreground/40" style={{ width: width(projected) }} />
        )}
        <span className="absolute inset-y-0 left-0 rounded-full bg-highlight" style={{ width: width(done) }} />
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] tabular-nums text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-highlight ring-1 ring-foreground/20" aria-hidden />
          {done} de {target} até agora
        </span>
        {projected !== null && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-foreground/40" aria-hidden />
            cerca de {projected} no seu ritmo
          </span>
        )}
      </p>
    </div>
  );
}
