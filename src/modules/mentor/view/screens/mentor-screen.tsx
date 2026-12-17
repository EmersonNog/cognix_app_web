"use client";

import { useMentorToday } from "@/src/modules/mentor/controller/use-mentor-today";
import {
  MENTOR_CHAT_HREF,
  MENTOR_COVER,
  MENTOR_NAME,
  MENTOR_PORTRAIT,
  mentorSubjectLabel,
  mentorUpdatedLabel,
  type MentorAchievement,
  type MentorAttentionItem,
  type MentorFrequency,
  type MentorGoal,
  type MentorPlanItem,
  type MentorToday,
} from "@/src/modules/mentor/model/mentor-types";
import { examCountdownLabel, parseStudyExam } from "@/src/modules/exam/model/exam-types";
import { trainingDetailHref } from "@/src/modules/training/model/training-routes";
import { LockedPreview } from "@/src/shared/view/components/locked-preview";
import {
  ButtonLink,
  CoverCard,
  LoadingBlock,
  MessageBox,
  ProgressBar,
  Section,
  SectionTitle,
  Stat,
  StatRow,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";

const WEEKDAY_LETTERS = ["D", "S", "T", "Q", "Q", "S", "S"];
const WEEKDAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/**
 * Mentoria (the app's `mentoria` route): the Mestre Pirangi's message of the
 * day, today's goal and plan, frequency, attention points, achievements and
 * the chat entry, all from `GET /mentor/today`.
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
          <MentorSections data={LOCKED_SAMPLE} />
        </LockedPreview>
      ) : mentor.failed || mentor.data == null ? (
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para carregar a sua mentoria.</p>
          <TextAction onClick={mentor.reload}>Tentar de novo</TextAction>
        </div>
      ) : (
        <MentorSections data={mentor.data} />
      )}
    </div>
  );
}

function MentorSections({ data }: { data: MentorToday }) {
  return (
    <div>
      <MentorHeader data={data} />
      <div className="grid items-start gap-x-8 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
        <div className="min-w-0">
          <DaySection goal={data.goal} plan={data.plan} />
          <FrequencySection frequency={data.frequency} />
        </div>
        <div className="min-w-0">
          <AttentionSection items={data.attention} />
          {data.achievements.length > 0 && <AchievementsSection items={data.achievements} />}
          <ChatSection name={data.mentorName} />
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
  const exam = data.exam ? parseStudyExam(data.exam.exam) : null;
  const countdown = exam && data.exam ? examCountdownLabel(data.exam.daysLeft, exam) : null;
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
        {countdown && <p className="mt-2 text-[14px] text-muted">{countdown}</p>}
      </div>
    </header>
  );
}

/* ─── 2. Seu dia: today's goal and "Separei para você" ─── */

function DaySection({ goal, plan }: { goal: MentorGoal; plan: MentorPlanItem[] }) {
  const percent = goal.todayTarget > 0 ? (goal.answeredToday / goal.todayTarget) * 100 : 0;
  const goalMet = goal.todayTarget > 0 && goal.answeredToday >= goal.todayTarget;
  return (
    <Section>
      <SectionTitle title="Seu dia" count={`${goal.answeredToday} de ${goal.todayTarget}`} />
      <p className="mb-2 text-[15px] text-foreground">
        {goalMet ? "Meta de hoje cumprida." : `Meta de hoje: ${goal.todayTarget} questões.`}
      </p>
      <ProgressBar value={percent} />
      {goal.weeklyTarget > 0 && (
        <p className="mt-2 text-[14px] text-muted">
          Na semana: {goal.weeklyDone} de {goal.weeklyTarget} questões.
        </p>
      )}

      <h3 className="mb-1 mt-6 text-[17px] font-semibold text-foreground">Separei para você</h3>
      {plan.length === 0 ? (
        <p className="py-2 text-[15px] leading-[1.4] text-muted">
          {goalMet
            ? "Você já fez o combinado de hoje. Se quiser seguir, escolha uma matéria em Questões."
            : "Nada separado por agora. Escolha uma matéria em Questões para começar."}
        </p>
      ) : (
        <ul>
          {plan.map((item, index) => (
            <li key={index} className="flex items-center gap-3 border-b border-border py-3.5 last:border-b-0">
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] text-foreground">
                  <span className="font-semibold tabular-nums">{item.count}</span> de {mentorSubjectLabel(item)}
                </span>
                {item.detail && <span className="mt-0.5 block text-[14px] leading-[1.35] text-muted">{item.detail}</span>}
              </span>
              <ButtonLink href={subjectHref(item)} size="sm">
                Começar
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** The subject page with the assunto chosen, as "Para revisar" opens it. */
function subjectHref(item: MentorPlanItem | MentorAttentionItem): string {
  return trainingDetailHref(item.discipline, item.subcategory, item.tema ? [item.tema] : []);
}

/* ─── 3. Sua frequência ─── */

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

/* ─── 4. Pontos de atenção ─── */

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

/* ─── 5. Conquistas (hidden when empty) ─── */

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

/* ─── 6. Conversar com o Mestre Pirangi ─── */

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
    goal: { todayTarget: 20, answeredToday: 4, weeklyTarget: 100, weeklyDone: 35 },
    plan: [
      { discipline: "", subcategory: "Física", tema: "Cinemática", count: 8, reason: "errors", detail: "você errou 5 de 7 ontem" },
      { discipline: "", subcategory: "Matemática", tema: "Funções", count: 5, reason: "priority", detail: "" },
      { discipline: "", subcategory: "Português", tema: null, count: 3, reason: "review", detail: "" },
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
  };
})();
