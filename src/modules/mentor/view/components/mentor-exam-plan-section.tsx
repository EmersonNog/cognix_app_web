import type { ReactNode } from "react";
import { EXAM_DATE_HREF } from "@/src/modules/exam/model/exam-types";
import { useMentorExamPlan } from "@/src/modules/mentor/controller/use-mentor-exam-plan";
import {
  mentorSubjectLabel,
  type MentorExamPace,
  type MentorExamPlan,
  type MentorExamWeek,
} from "@/src/modules/mentor/model/mentor-types";
import { ActionRow, SectionLoadState, subjectHref } from "@/src/modules/mentor/view/components/mentor-signal-parts";
import { oabMockHomeHref, type OabFocusedMock } from "@/src/modules/oab-mock/model/oab-mock-types";
import {
  Button,
  ButtonLink,
  Chevron,
  MessageBox,
  ProgressBar,
  Section,
  SectionTitle,
} from "@/src/shared/view/components/cognix-ui";

/** The suggested weekly goal's button: absent behind the lock (the sample is not interactive). */
interface GoalControl {
  saving: boolean;
  savedGoal: number | null;
  error: string | null;
  onApply: (weeklyQuestions: number) => void;
}

/**
 * "Até a prova" in the Mentoria: the phase, the edital's coverage, the weekly
 * pace and the next assuntos from `GET /mentor/exam-plan`; in the last days,
 * the script of the exam week. It loads by itself, so a slow or failed
 * request only shows here.
 */
export function MentorExamPlanSection({ title, onGoalSaved }: { title: string; onGoalSaved: () => void }) {
  const plan = useMentorExamPlan(onGoalSaved);

  if (plan.data) {
    return (
      <MentorExamPlanBlocks
        title={title}
        plan={plan.data}
        goal={{
          saving: plan.saving,
          savedGoal: plan.savedGoal,
          error: plan.saveError,
          onApply: (weeklyQuestions) => void plan.applyGoal(weeklyQuestions),
        }}
      />
    );
  }
  return (
    <Section>
      <SectionTitle title={title} />
      <SectionLoadState loading={plan.loading} loadingLabel="Olhando o caminho até a prova…" onRetry={plan.reload} />
    </Section>
  );
}

export function MentorExamPlanBlocks({
  title,
  plan,
  goal,
}: {
  title: string;
  plan: MentorExamPlan;
  goal: GoalControl | null;
}) {
  const askDate = plan.phase === "sem_data" || plan.phase === "pos_prova";
  return (
    <Section>
      <SectionTitle title={title} />
      {/* In the exam week the section's title already says it. */}
      {!plan.week && <h3 className="mb-1 text-[17px] font-semibold text-foreground">{plan.title}</h3>}
      <p className="text-[15px] leading-[1.45] text-foreground">{plan.text}</p>
      {askDate && (
        <ButtonLink href={EXAM_DATE_HREF} size="md" className="mt-4">
          Cadastrar data
        </ButtonLink>
      )}

      {plan.week ? (
        <ExamWeek week={plan.week} examDay={plan.phase === "dia_da_prova"} focusedMock={plan.focusedMock} />
      ) : (
        <>
          {plan.coverage && (
            <Block title="Assuntos do edital">
              <p className="mb-2 text-[15px] leading-[1.45] text-foreground">{plan.coverage.text}</p>
              <ProgressBar value={plan.coverage.percent} />
            </Block>
          )}
          {plan.pace && <Pace pace={plan.pace} goal={goal} />}
          {plan.mixText && <p className="mt-4 text-[14px] leading-[1.45] text-muted">{plan.mixText}</p>}
          {plan.nextTopics.length > 0 && (
            <Block title="Próximos assuntos">
              <ul className="-mt-2">
                {plan.nextTopics.map((topic) => (
                  <ActionRow
                    key={`${topic.discipline}|${topic.subcategory}|${topic.tema ?? ""}`}
                    title={mentorSubjectLabel(topic)}
                    detail={topic.detail}
                    href={subjectHref(topic)}
                    action="Praticar"
                  />
                ))}
              </ul>
            </Block>
          )}
          {plan.focusedMock && <FocusedMock mock={plan.focusedMock} />}
        </>
      )}
    </Section>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <h3 className="mb-1.5 text-[17px] font-semibold text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function Pace({ pace, goal }: { pace: MentorExamPace; goal: GoalControl | null }) {
  const { applyWeekly } = pace;
  return (
    <Block title="Seu ritmo até a prova">
      <p className="text-[15px] leading-[1.45] text-foreground">{pace.text}</p>
      {goal?.error && (
        <div className="mt-3">
          <MessageBox type="error">{goal.error}</MessageBox>
        </div>
      )}
      {goal?.savedGoal ? (
        <div className="mt-3">
          <MessageBox type="success">Pronto: sua meta agora é de {goal.savedGoal} questões por semana.</MessageBox>
        </div>
      ) : (
        applyWeekly !== null && (
          <Button size="md" className="mt-4" loading={goal?.saving} onClick={() => goal?.onApply(applyWeekly)}>
            Usar {applyWeekly} por semana
          </Button>
        )
      )}
    </Block>
  );
}

function FocusedMock({ mock }: { mock: OabFocusedMock }) {
  return (
    <Block title="Simulado nas suas dificuldades">
      <p className={`text-[15px] leading-[1.45] ${mock.available ? "text-foreground" : "text-muted"}`}>{mock.text}</p>
      {mock.available && (
        <>
          {mock.subjects.length > 0 && (
            <p className="mt-1 text-[14px] leading-[1.45] text-muted">{mock.subjects.join(", ")}</p>
          )}
          <ButtonLink href={oabMockHomeHref("mentoria")} variant="outline" size="md" className="mt-4">
            Ver o simulado
          </ButtonLink>
        </>
      )}
    </Block>
  );
}

/** Today's tasks open, the next days folded, what to take and tips for the exam. */
function ExamWeek({
  week,
  examDay,
  focusedMock,
}: {
  week: MentorExamWeek;
  examDay: boolean;
  focusedMock: OabFocusedMock | null;
}) {
  const today = week.days.find((day) => day.isToday);
  const next = week.days.filter((day) => !day.isToday);
  const todayCard = today && (
    <div className="rounded-[20px] border border-border bg-surface-low p-5">
      <p className="text-[13px] text-muted">Hoje · {today.label}</p>
      {/* On the exam day the section's title already says it. */}
      {!examDay && <h3 className="mt-0.5 text-[17px] font-semibold text-foreground">{today.title}</h3>}
      <Bullets items={today.tasks} />
    </div>
  );
  const checklist = week.checklist.length > 0 && (
    <div>
      <h3 className="text-[17px] font-semibold text-foreground">Para levar</h3>
      <Bullets items={week.checklist} />
    </div>
  );
  const tips = week.tips.length > 0 && (
    <div>
      <h3 className="text-[17px] font-semibold text-foreground">Na hora da prova</h3>
      <Bullets items={week.tips} />
    </div>
  );

  // No days ahead to fill a column: the three blocks side by side.
  if (examDay) {
    return (
      <div className="mt-5 grid items-start gap-x-8 gap-y-6 xl:grid-cols-3">
        {todayCard}
        {checklist}
        {tips}
      </div>
    );
  }
  return (
    <div className="mt-5 grid items-start gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
      <div className="min-w-0">
        {todayCard}
        {next.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[17px] font-semibold text-foreground">Próximos dias</h3>
            {next.map((day) => (
              <details key={day.key} className="group border-b border-border last:border-b-0">
                <summary className="flex cursor-pointer list-none items-center gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] text-foreground">{day.title}</span>
                    <span className="mt-0.5 block text-[14px] text-muted">{day.label}</span>
                  </span>
                  <Chevron className="transition-transform group-open:rotate-90" />
                </summary>
                <div className="pb-4">
                  <Bullets items={day.tasks} />
                </div>
              </details>
            ))}
          </div>
        )}
        {focusedMock && <FocusedMock mock={focusedMock} />}
      </div>
      <div className="grid min-w-0 gap-6">
        {checklist}
        {tips}
      </div>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[15px] leading-[1.45] text-foreground marker:text-muted">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
