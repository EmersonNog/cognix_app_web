"use client";

import Link from "next/link";
import { useState } from "react";
import { useMentorToday } from "@/src/modules/mentor/controller/use-mentor-today";
import {
  MENTOR_CHAT_HREF,
  MENTOR_COVER,
  MENTOR_MOODS,
  MENTOR_NAME,
  MENTOR_PLAN_REVIEWS,
  MENTOR_PORTRAIT,
  isExamWeek,
  mentorReportsHref,
  mentorSubjectLabel,
  mentorUpdatedLabel,
  type MentorAchievement,
  type MentorAttentionItem,
  type MentorBehavior,
  type MentorExam,
  type MentorExamPlan,
  type MentorFrequency,
  type MentorGoal,
  type MentorMood,
  type MentorOutlook,
  type MentorPlanItem,
  type MentorReportsBlock,
  type MentorToday,
} from "@/src/modules/mentor/model/mentor-types";
import { MentorBehaviorHighlights, MentorBehaviorSection } from "@/src/modules/mentor/view/components/mentor-behavior-section";
import { MentorExamPlanBlocks, MentorExamPlanSection } from "@/src/modules/mentor/view/components/mentor-exam-plan-section";
import { MentorOutlookBlocks, MentorOutlookSection } from "@/src/modules/mentor/view/components/mentor-outlook-section";
import { MentorReportRow } from "@/src/modules/mentor/view/components/mentor-report-row";
import { subjectHref } from "@/src/modules/mentor/view/components/mentor-signal-parts";
import { errorNotebookHref } from "@/src/modules/error-notebook/model/error-notebook-types";
import { examCountdownLabel, parseStudyExam } from "@/src/modules/exam/model/exam-types";
import { dueReviewsSessionHref } from "@/src/modules/training/model/training-routes";
import { LockedPreview } from "@/src/shared/view/components/locked-preview";
import { oabMockHomeHref, type OabForecast } from "@/src/modules/oab-mock/model/oab-mock-types";
import { OabForecastCard } from "@/src/modules/oab-mock/view/components/oab-forecast-card";
import {
  ButtonLink,
  ChoiceChips,
  CoverCard,
  ListRow,
  LoadingBlock,
  MessageBox,
  ProgressBar,
  Section,
  SectionTitle,
  Stat,
  StatRow,
  TextAction,
  textLinkClass,
} from "@/src/shared/view/components/cognix-ui";

const WEEKDAY_LETTERS = ["D", "S", "T", "Q", "Q", "S", "S"];
const WEEKDAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

interface CheckinControl {
  saving: MentorMood | null;
  failed: boolean;
  onSelect: (mood: MentorMood) => void;
}

/** What the screen can change: absent behind the lock (the sample is not interactive). */
interface MentorControls {
  checkin: CheckinControl;
  onWeeklyGoalSaved: () => void;
}

/**
 * Mentoria (the app's `mentoria` route): the Mestre Pirangi's message of the
 * day, the check-in, today's goals and plan, due reviews, frequency,
 * attention points, the latest reports, achievements and the chat entry, all
 * from `GET /mentor/today`; "Até a prova", "Suas previsões" and "Como você
 * estuda" load on their own. In the exam week, "Semana da prova" comes first
 * and the last two leave the screen; on the exam day only the message, "Dia
 * da prova", the achievements and the chat stay.
 */
export function MentorScreen() {
  const mentor = useMentorToday();

  return (
    <div className="pb-6">
      {/* Rembrandt, Filósofo em meditação (1632), Louvre, domínio público. */}
      <CoverCard
        src={MENTOR_COVER}
        title="Mentoria"
        caption="Seu mentor diário"
        position="50% 45%"
        titleSize={28}
        className="mb-6 h-[150px] w-full rounded-[20px]! sm:h-[190px]"
      />

      {mentor.loading ? (
        <LoadingBlock label={`O ${MENTOR_NAME} está preparando o seu dia…`} />
      ) : mentor.locked ? (
        <LockedPreview
          title="Sua mentoria diária"
          body={`O ${MENTOR_NAME} separa as questões do dia, acompanha sua frequência e mostra onde reforçar, com um plano ativo.`}
        >
          <MentorSections data={LOCKED_SAMPLE} controls={null} />
        </LockedPreview>
      ) : mentor.failed || mentor.data == null ? (
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para carregar a sua mentoria.</p>
          <TextAction onClick={mentor.reload}>Tentar de novo</TextAction>
        </div>
      ) : (
        <MentorSections
          data={mentor.data}
          controls={{
            checkin: { saving: mentor.savingMood, failed: mentor.checkinFailed, onSelect: (mood) => void mentor.checkin(mood) },
            onWeeklyGoalSaved: () => void mentor.refresh(),
          }}
        />
      )}
    </div>
  );
}

function MentorSections({ data, controls }: { data: MentorToday; controls: MentorControls | null }) {
  const phase = data.exam?.phase ?? "sem_data";
  const week = isExamWeek(phase);
  const examDay = phase === "dia_da_prova";
  const planTitle = examDay ? "Dia da prova" : week ? "Semana da prova" : "Até a prova";
  // Behind the lock nothing is requested: the samples stand in.
  const examPlan = controls ? (
    <MentorExamPlanSection title={planTitle} onGoalSaved={controls.onWeeklyGoalSaved} />
  ) : (
    <MentorExamPlanBlocks title={planTitle} plan={LOCKED_EXAM_PLAN} goal={null} />
  );
  const achievements = data.achievements.length > 0 && <AchievementsSection items={data.achievements} />;
  const chat = <ChatSection name={data.mentorName} />;

  if (examDay) {
    return (
      <div>
        <MentorHeader data={data} />
        {examPlan}
        <div className={`grid items-start gap-x-8 pt-7 ${achievements ? "xl:grid-cols-2" : ""}`}>
          {achievements && <div className="min-w-0">{achievements}</div>}
          <div className="min-w-0">{chat}</div>
        </div>
      </div>
    );
  }

  // In the exam week the plan and the predictions leave the left column, and these move there: the columns stay even.
  const reviews = <ReviewsSection dueToday={data.reviewsDueToday} />;
  const frequency = <FrequencySection frequency={data.frequency} />;
  const reports = <ReportsSection reports={data.reports} />;
  // Only the OAB has the forecast, which makes the right column longer.
  const reportsOnLeft = week && data.oabForecast !== null;
  return (
    <div>
      <MentorHeader data={data} />
      {week && examPlan}
      <div
        className={`grid items-start gap-x-8 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] ${week ? "pt-7" : ""}`}
      >
        <div className="min-w-0">
          <CheckinSection mood={data.mood} goal={data.goal} control={controls?.checkin ?? null} />
          <DaySection goal={data.goal} plan={data.plan} exam={data.exam} />
          {week ? (
            <>
              {reviews}
              {frequency}
              {reportsOnLeft && reports}
            </>
          ) : (
            <>
              {examPlan}
              {controls ? (
                // The goals' predictions follow the weekly goal: a new one loads them again.
                <MentorOutlookSection key={data.goal.weeklyTarget} />
              ) : (
                <MentorOutlookBlocks outlook={LOCKED_OUTLOOK} />
              )}
            </>
          )}
        </div>
        <div className="min-w-0">
          {!week && reviews}
          {data.oabForecast && <OabForecastSection forecast={data.oabForecast} />}
          {!week && frequency}
          <AttentionSection items={data.attention} />
          {/* It suggests matérias never practised: not in the exam week, which opens nothing new. */}
          {!week && (controls ? <MentorBehaviorSection /> : <MentorBehaviorHighlights items={LOCKED_HIGHLIGHTS} />)}
          {!reportsOnLeft && reports}
          {achievements}
          {chat}
        </div>
      </div>
    </div>
  );
}

/** "quarta-feira, 17 de dezembro" with the first letter in caps. */
function formatToday(date: Date): string {
  const label = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/* ─── 1. Avatar, message of the day and today's date ─── */

function MentorHeader({ data }: { data: MentorToday }) {
  return (
    <header className="mb-2 flex items-start gap-4 rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
      {/* eslint-disable-next-line @next/next/no-img-element -- static public portrait, like the tutors' */}
      <img
        src={MENTOR_PORTRAIT}
        alt=""
        width={72}
        height={72}
        className="h-16 w-16 shrink-0 rounded-full bg-surface object-contain sm:h-[72px] sm:w-[72px]"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted">{formatToday(data.date ?? new Date())}</p>
        <h1 className="mt-0.5 text-[20px] font-semibold text-foreground">{data.mentorName}</h1>
        {data.message && (
          <p className="mt-2 whitespace-pre-line font-[family-name:var(--font-reading)] text-[17px] leading-[1.5] text-foreground">
            {data.message}
          </p>
        )}
        {data.todaySummary && <p className="mt-2 text-[14px] text-foreground">{data.todaySummary}</p>}
        {data.messageUpdatedAt && (
          <p className="mt-1 text-[12px] text-muted">{mentorUpdatedLabel(data.messageUpdatedAt)}</p>
        )}
      </div>
    </header>
  );
}

/* ─── 2. Como você está hoje? (check-in) ─── */

const MOOD_NOTES: Record<MentorMood, string> = {
  cansado: "Hoje você está cansado.",
  normal: "Hoje você está no ritmo normal.",
  animado: "Hoje você está animado.",
};

/** One tap, optional; once answered it shrinks to a line with "Mudar". */
function CheckinSection({
  mood,
  goal,
  control,
}: {
  mood: MentorMood | null;
  goal: MentorGoal;
  control: CheckinControl | null;
}) {
  const [changing, setChanging] = useState(false);
  const open = mood === null || changing;
  // No extra challenge close to the exam.
  const effect =
    mood === "cansado"
      ? " A meta ficou mais leve."
      : mood === "animado" && goal.challenge
        ? " Tem um desafio extra, se quiser."
        : "";
  return (
    <Section>
      <SectionTitle title="Como você está hoje?" />
      {open ? (
        <>
          <ChoiceChips
            ariaLabel="Como você está hoje?"
            equalWidth
            options={MENTOR_MOODS}
            value={control?.saving ?? mood}
            onChange={(next) => {
              if (!control || control.saving) return;
              setChanging(false);
              if (next !== mood) control.onSelect(next);
            }}
          />
          <p className="mt-2 text-[14px] leading-[1.4] text-muted">
            Se estiver cansado, a meta de hoje fica mais leve. Você pode mudar até o fim do dia.
          </p>
        </>
      ) : (
        mood && (
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 text-[15px] leading-[1.4] text-foreground">
              {MOOD_NOTES[mood]}
              {effect}
            </p>
            <TextAction onClick={() => setChanging(true)} disabled={!control || control.saving !== null}>
              Mudar
            </TextAction>
          </div>
        )
      )}
      {control?.failed && (
        <div className="mt-3">
          <MessageBox type="error">Não deu para salvar como você está. Tente de novo.</MessageBox>
        </div>
      )}
    </Section>
  );
}

/* ─── 3. Seu dia: goals (today, week, month, exam) and "Separei para você" ─── */

function DaySection({ goal, plan, exam }: { goal: MentorGoal; plan: MentorPlanItem[]; exam: MentorExam | null }) {
  // The goal may be 0: no count, no bar and nothing set apart.
  const hasGoal = goal.todayTarget > 0;
  const goalMet = hasGoal && goal.answeredToday >= goal.todayTarget;
  const studyExam = exam ? parseStudyExam(exam.exam) : null;
  const countdown = exam && studyExam ? examCountdownLabel(exam.daysLeft, studyExam) : null;
  return (
    <Section>
      <SectionTitle title="Seu dia" count={hasGoal ? `${goal.answeredToday} de ${goal.todayTarget}` : undefined} />
      <p className="mb-2 text-[15px] text-foreground">
        {goalMet
          ? "Meta de hoje cumprida."
          : goal.todayText || (hasGoal ? `Meta de hoje: ${goal.todayTarget} questões.` : "Hoje não tem meta de questões.")}
      </p>
      {hasGoal && <ProgressBar value={(goal.answeredToday / goal.todayTarget) * 100} />}
      {goal.challenge !== null && goal.challenge > 0 && (
        <p className="mt-2 text-[14px] leading-[1.4] text-muted">
          Desafio extra, se quiser: mais {goal.challenge} {goal.challenge === 1 ? "questão" : "questões"} hoje.
        </p>
      )}

      {(goal.weeklyTarget > 0 || goal.monthlyTarget > 0) && (
        <div className="mt-5">
          <StatRow>
            {goal.weeklyTarget > 0 && <Stat value={goal.weeklyDone} suffix={`de ${goal.weeklyTarget}`} label="na semana" />}
            {goal.monthlyTarget > 0 && <Stat value={goal.monthlyDone} suffix={`de ${goal.monthlyTarget}`} label="no mês" />}
          </StatRow>
        </div>
      )}
      {countdown && (
        <p className="mt-4 text-[14px] leading-[1.4] text-muted">
          {countdown}
          {exam?.questionsUntilExam ? ` No ritmo da meta, são cerca de ${exam.questionsUntilExam} questões até lá.` : ""}
        </p>
      )}

      {(hasGoal || plan.length > 0) && (
        <h3 className="mb-1 mt-6 text-[17px] font-semibold text-foreground">Separei para você</h3>
      )}
      {plan.length === 0 ? (
        hasGoal && (
          <p className="py-2 text-[15px] leading-[1.4] text-muted">
            {goalMet
              ? "Você já fez o combinado de hoje. Se quiser seguir, escolha uma matéria em Questões."
              : "Nada separado por agora. Escolha uma matéria em Questões para começar."}
          </p>
        )
      ) : (
        <ul>
          {plan.map((item, index) => {
            const reviews = item.reason === MENTOR_PLAN_REVIEWS;
            return (
              <li key={index} className="flex items-center gap-3 border-b border-border py-3.5 last:border-b-0">
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] text-foreground">
                    <span className="font-semibold tabular-nums">{item.count}</span>{" "}
                    {reviews ? (item.count === 1 ? "revisão" : "revisões") : `de ${mentorSubjectLabel(item)}`}
                    {item.kind === "new" && (
                      <span className="ml-2 inline-block rounded-full border border-border px-2 py-0.5 align-[2px] text-[12px] font-semibold leading-none text-muted">
                        Novo
                      </span>
                    )}
                  </span>
                  {item.detail && <span className="mt-0.5 block text-[14px] leading-[1.35] text-muted">{item.detail}</span>}
                </span>
                <ButtonLink href={reviews ? dueReviewsSessionHref() : subjectHref(item)} size="sm">
                  {reviews ? "Revisar" : "Começar"}
                </ButtonLink>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

/* ─── 4. Revisões de hoje and the Caderno de erros ─── */

function ReviewsSection({ dueToday }: { dueToday: number }) {
  return (
    <Section>
      <SectionTitle title="Revisões de hoje" count={dueToday > 0 ? dueToday : undefined} />
      <p className="text-[15px] leading-[1.45] text-muted">
        {dueToday > 0
          ? `${dueToday === 1 ? "Uma questão que você errou volta" : `${dueToday} questões que você errou voltam`} hoje para revisão. Elas contam para a meta do dia.`
          : "Nenhuma revisão para hoje. As questões que você errar voltam aqui no dia certo."}
      </p>
      {dueToday > 0 && (
        <ButtonLink href={dueReviewsSessionHref()} size="md" className="mt-4">
          Revisar agora ({dueToday})
        </ButtonLink>
      )}
      <div className="mt-3">
        <ListRow
          title="Caderno de erros"
          subtitle="Todas as questões que você errou, por matéria"
          href={errorNotebookHref({ origin: "mentoria", filter: null })}
        />
      </div>
    </Section>
  );
}

/* ─── 5. Sua frequência ─── */

function FrequencySection({ frequency }: { frequency: MentorFrequency }) {
  const days = frequency.last7Days.slice(-7);
  const warning = frequency.status !== "ok";
  return (
    <Section>
      <SectionTitle title="Sua frequência" />
      <StatRow>
        <Stat value={frequency.streakDays} label={frequency.streakDays === 1 ? "dia seguido" : "dias seguidos"} />
        <Stat value={frequency.studiedDaysLast7} suffix="de 7" label="dias estudados" />
      </StatRow>
      {days.length > 0 && (
        <ul className="mt-5 flex items-start justify-between gap-1">
          {days.map((day) => {
            const weekday = day.date.getDay();
            return (
              <li
                key={day.key}
                aria-label={`${WEEKDAY_NAMES[weekday]}: ${day.studied ? "estudou" : "sem estudo"}`}
                className="flex flex-col items-center"
              >
                <span
                  className={`flex h-[27px] w-[38px] items-center justify-center rounded-[50%] border-[1.5px] border-foreground text-[14.5px] font-semibold leading-none ${
                    day.studied ? "bg-foreground text-background" : "text-foreground"
                  }`}
                >
                  {WEEKDAY_LETTERS[weekday]}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {frequency.note && (
        <div className="mt-4">
          {warning ? (
            <MessageBox>{frequency.note}</MessageBox>
          ) : (
            <p className="text-[15px] leading-[1.4] text-muted">{frequency.note}</p>
          )}
        </div>
      )}
    </Section>
  );
}

/* ─── 6. Pontos de atenção ─── */

function AttentionSection({ items }: { items: MentorAttentionItem[] }) {
  return (
    <Section>
      <SectionTitle title="Pontos de atenção" />
      {items.length === 0 ? (
        <p className="text-[15px] leading-[1.4] text-muted">
          Nenhum assunto preocupa nos últimos 14 dias. Siga no seu ritmo.
        </p>
      ) : (
        <ul>
          {items.map((item, index) => (
            <li key={index} className="border-b border-border py-4 first:pt-0 last:border-b-0">
              <p className="text-[16px] font-semibold text-foreground">{mentorSubjectLabel(item)}</p>
              <p className="mt-0.5 text-[14px] tabular-nums text-muted">
                Errou {item.wrong} de {item.total} nos últimos 14 dias
              </p>
              {item.hint && <p className="mt-2 text-[15px] leading-[1.45] text-foreground">{item.hint}</p>}
              <ButtonLink href={subjectHref(item)} variant="outline" size="sm" className="mt-3">
                Treinar com questões parecidas
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/* ─── 7. Conquistas (hidden when empty) ─── */

function AchievementsSection({ items }: { items: MentorAchievement[] }) {
  return (
    <Section>
      <SectionTitle title="Conquistas" />
      <ul className="grid gap-3">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-highlight text-on-highlight" aria-hidden>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
            <p className="min-w-0 flex-1 text-[15px] leading-[1.45] text-foreground">{item.text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ─── 6a. Previsão de acertos (OAB only) and the simulado ─── */

function OabForecastSection({ forecast }: { forecast: OabForecast }) {
  return (
    <Section>
      <SectionTitle title="Previsão de acertos" subtitle="1ª fase da OAB" />
      <OabForecastCard
        forecast={forecast}
        action={
          <ButtonLink href={oabMockHomeHref("mentoria")} size="md">
            Fazer um simulado
          </ButtonLink>
        }
      />
    </Section>
  );
}

/* ─── 6b. Relatórios: the latest closed week and month ─── */

function ReportsSection({ reports }: { reports: MentorReportsBlock }) {
  const latest = [reports.latestWeekly, reports.latestMonthly].filter((report) => report !== null);
  return (
    <Section>
      <SectionTitle
        title="Relatórios"
        action={
          latest.length > 0 && (
            <Link href={mentorReportsHref()} className={textLinkClass}>
              Ver todos
            </Link>
          )
        }
      />
      {latest.length === 0 ? (
        <p className="text-[15px] leading-[1.4] text-muted">
          Toda segunda sai o relatório da semana que passou, e todo dia 1º o do mês. Basta responder questões no período.
        </p>
      ) : (
        <div>
          {latest.map((report) => (
            <MentorReportRow key={report.id} report={report} />
          ))}
        </div>
      )}
    </Section>
  );
}

/* ─── 8. Conversar com o Mestre Pirangi ─── */

function ChatSection({ name }: { name: string }) {
  return (
    <Section>
      <SectionTitle title={`Conversar com o ${name}`} />
      <p className="text-[15px] leading-[1.45] text-muted">
        Tire dúvidas sobre o seu plano, conte como está a rotina ou peça um conselho. Ele conhece os seus números.
      </p>
      <ButtonLink href={MENTOR_CHAT_HREF} size="md" className="mt-4">
        Conversar
      </ButtonLink>
    </Section>
  );
}

/** Example of "Até a prova" behind the lock. */
const LOCKED_EXAM_PLAN: MentorExamPlan = {
  phase: "consolidacao",
  title: "Consolidação",
  text: "Faltam 45 dias. É hora de firmar o que você já viu e seguir com os assuntos que mais caem.",
  coverage: { percent: 48, text: "Você já passou por 58 dos 122 assuntos do edital." },
  pace: { text: "Com 100 questões por semana, dá para ver o que falta antes da semana da prova.", applyWeekly: 100 },
  mixText: "No seu dia: 40% de assunto novo e 60% de revisão.",
  nextTopics: [{ discipline: "", subcategory: "Física", tema: "Termologia", detail: "um dos que mais caem" }],
  week: null,
  focusedMock: null,
};

/** Example of "Suas previsões" behind the lock. */
const LOCKED_OUTLOOK: MentorOutlook = {
  card: null,
  rhythm: {
    title: "Seu ritmo",
    ready: true,
    text: "Seu ritmo está constante: 5 dias de estudo nos últimos 7.",
    reasons: [],
  },
  accuracyTrend: {
    title: "Tendência de acerto",
    ready: true,
    text: "Seu acerto subiu de 60% para 68% nas últimas duas semanas.",
    groups: [
      { label: "Últimos 14 dias", accuracy: 68, answered: 90 },
      { label: "14 dias antes", accuracy: 60, answered: 80 },
    ],
    falling: [],
  },
  weeklyGoal: null,
  monthlyGoal: null,
};

/** Example of "Como você estuda" behind the lock. */
const LOCKED_HIGHLIGHTS: MentorBehavior["highlights"] = [
  {
    signal: "best_time",
    title: "Melhor horário",
    text: "Você parece render mais de manhã: 80% de acerto, contra 64% à noite.",
  },
];

/** Example day behind the lock (the app's CognixLockedPreview sample data). */
const LOCKED_SAMPLE: MentorToday = (() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const studied = [true, true, false, true, true, false, true];
  return {
    date: today,
    mentorName: MENTOR_NAME,
    message:
      "Bom dia! Sua meta de hoje é resolver 20 questões. Separei 8 de Física, considerando que ontem as questões de Cinemática pesaram.",
    todaySummary: "Hoje: 4 de 20 questões, 75% de acerto.",
    messageUpdatedAt: null,
    goal: {
      todayTarget: 20,
      challenge: null,
      todayText: "Hoje: 20 questões (16 + 4 para recuperar a semana)",
      answeredToday: 4,
      weeklyTarget: 112,
      weeklyDone: 35,
      monthlyTarget: 480,
      monthlyDone: 210,
    },
    plan: [
      { discipline: "", subcategory: "", tema: null, count: 5, reason: MENTOR_PLAN_REVIEWS, kind: "review", detail: "revisões do caderno de erros que vencem hoje" },
      { discipline: "", subcategory: "Física", tema: "Cinemática", count: 8, reason: "errors", kind: "review", detail: "você errou 5 de 7 ontem" },
      { discipline: "", subcategory: "Matemática", tema: "Funções", count: 5, reason: "priority", kind: "review", detail: "" },
      { discipline: "", subcategory: "Português", tema: null, count: 3, reason: "review", kind: "review", detail: "" },
    ],
    frequency: {
      streakDays: 3,
      studiedDaysLast7: 5,
      last7Days: studied.map((value, i) => {
        const date = new Date(today);
        date.setDate(today.getDate() - (6 - i));
        return { key: String(i), date, studied: value };
      }),
      daysSinceLastStudy: 0,
      status: "ok",
      note: "",
    },
    attention: [
      {
        discipline: "",
        subcategory: "Física",
        tema: "Cinemática",
        wrong: 7,
        total: 10,
        accuracy: 30,
        hint: "Parece que o conceito base ainda não firmou; vale revisar antes de avançar.",
      },
    ],
    achievements: [{ kind: "accuracy_up", text: "Seu acerto em Química passou de 52% para 78% nas últimas duas semanas." }],
    exam: null,
    mood: null,
    reviewsDueToday: 5,
    reports: {
      latestWeekly: {
        id: 1,
        kind: "weekly",
        periodStart: today,
        periodEnd: today,
        title: "Semana de 8 a 14 de dezembro",
        answered: 71,
        accuracy: 68,
        answeredDelta: 12,
        accuracyDeltaPoints: 4,
        seen: false,
      },
      latestMonthly: {
        id: 2,
        kind: "monthly",
        periodStart: today,
        periodEnd: today,
        title: "Novembro de 2026",
        answered: 284,
        accuracy: 64,
        answeredDelta: null,
        accuracyDeltaPoints: null,
        seen: true,
      },
      unseen: true,
    },
    oabForecast: null,
  };
})();
