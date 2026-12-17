"use client";

import Link from "next/link";
import { useState } from "react";
import { useDashboard } from "@/src/modules/dashboard/controller/use-dashboard";
import { auth } from "@/src/lib/firebase";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import {
  ButtonLink,
  Chevron,
  CoverCard,
  ListRow,
  LoadingBlock,
  MessageBox,
  Notice,
  PageTitle,
  ProgressBar,
  Section,
  SectionTitle,
  Stat,
  StatRow,
  tapAreaClass,
} from "@/src/shared/view/components/cognix-ui";
import type { HomeRecommendationItem } from "@/src/modules/dashboard/model/dashboard-types";
import { levelLabel } from "@/src/modules/profile/model/profile-level";
import type {
  ProfileRecentActivityDay,
  ProfileScoreData,
} from "@/src/modules/profile/model/profile-types";
import type { StudyPlanData } from "@/src/modules/study-plan/model/study-plan-types";
import { useExamGoal } from "@/src/modules/exam/controller/use-exam-goal";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { examCountdownLabel } from "@/src/modules/exam/model/exam-types";
import { ExamOutcomeDialog } from "@/src/modules/exam/view/components/exam-outcome-dialog";
import { DEFAULT_ROUND_SIZE, randomSessionHref, trainingDetailHref } from "@/src/modules/training/model/training-routes";
import { MULTIPLAYER_INTRO_HREF } from "@/src/modules/multiplayer/model/multiplayer-routes";
import { MENTORIA_HREF } from "@/src/modules/mentor/model/mentor-types";

/** Web twin of the app's Home tab (lib/pages/home/home_tab.dart). */
export function DashboardScreen() {
  const { profile, recommendations, studyPlan, studyPlanLoading, loading, locked, error } = useDashboard();
  const uid = auth.currentUser?.uid ?? null;
  const exam = useStudyExam(uid)?.exam ?? null;
  const examGoal = useExamGoal();
  const [outcomeDismissed, setOutcomeDismissed] = useState(false);

  if (loading) return <LoadingBlock />;

  if (locked) return <LockedContent />;

  if (error) return <MessageBox type="error">{error}</MessageBox>;

  const firstName = (auth.currentUser?.displayName ?? "").trim().split(/\s+/)[0];
  const countdown = exam && examGoal.goal ? examCountdownLabel(examGoal.goal.daysToExam, exam) : null;

  return (
    <div>
      <PageTitle title={firstName ? `Oi, ${firstName}.` : "Oi."} subtitle={countdown ?? undefined} />

      {/* Asked when the page loads; stays open after the answer to show the reply. */}
      {examGoal.askOutcomeOnLoad && !outcomeDismissed && (
        <ExamOutcomeDialog
          saving={examGoal.saving}
          saveError={examGoal.saveError}
          onAnswer={examGoal.reportOutcome}
          onClose={() => setOutcomeDismissed(true)}
        />
      )}

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
        <div className="min-w-0">
          <TrainSection />
          <WeeklyPlanSection plan={studyPlan} loading={studyPlanLoading} />
          {profile && <WeekSection profile={profile} plan={studyPlan} planLoading={studyPlanLoading} />}
          {profile && <ProgressSection profile={profile} />}
        </div>
        <div className="min-w-0">
          <RecommendationsSection
            subtitle={recommendations?.subtitle ?? ""}
            items={recommendations?.items ?? []}
          />
          {profile && (profile.recentCompletedSessionsPreview?.length ?? 0) > 0 && (
            <RecentSessionsSection profile={profile} />
          )}
        </div>
      </div>
    </div>
  );
}

const textLinkClass = `text-[15px] font-semibold text-foreground underline-offset-4 hover:underline ${tapAreaClass}`;

/* ─── Treinar (TrainingModesSection): the web only has Questões ─── */

function TrainSection() {
  return (
    <Section>
      <SectionTitle
        title="Treinar"
        action={
          <Link href="/treino" className={textLinkClass}>
            Ver todos
          </Link>
        }
      />
      <CoverCard
        src="/covers/questoes.jpg"
        title="Questões"
        caption="Por área e por assunto"
        href="/treino"
        position="60% 40%"
        titleSize={28}
        className="h-[200px] w-full md:h-[230px]"
      />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link
          href="/professores"
          className="flex items-center gap-3 rounded-[16px] border border-border px-3.5 py-3 transition hover:bg-surface-low"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-semibold text-foreground">Professores</span>
            <span className="block truncate text-[12.5px] text-muted">Cog e Nix, por voz</span>
          </span>
        </Link>
        <Link
          href="/flashcards"
          className="flex items-center gap-3 rounded-[16px] border border-border px-3.5 py-3 transition hover:bg-surface-low"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="15" height="14" rx="2" />
              <path d="M7 3h12a2 2 0 0 1 2 2v12" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-semibold text-foreground">Flashcards</span>
            <span className="block truncate text-[12.5px] text-muted">Revise no seu ritmo</span>
          </span>
        </Link>
        <Link
          href="/redacao"
          className="flex items-center gap-3 rounded-[16px] border border-border px-3.5 py-3 transition hover:bg-surface-low"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-semibold text-foreground">Redação</span>
            <span className="block truncate text-[12.5px] text-muted">Nota por competência</span>
          </span>
        </Link>
        <Link
          href={MULTIPLAYER_INTRO_HREF}
          className="flex items-center gap-3 rounded-[16px] border border-border px-3.5 py-3 transition hover:bg-surface-low"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-semibold text-foreground">Multiplayer</span>
            <span className="block truncate text-[12.5px] text-muted">Ao vivo com amigos</span>
          </span>
        </Link>
        <Link
          href="/pomodoro"
          className="flex items-center gap-3 rounded-[16px] border border-border px-3.5 py-3 transition hover:bg-surface-low"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2 2M9 2h6" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-semibold text-foreground">Pomodoro</span>
            <span className="block truncate text-[12.5px] text-muted">Foco e pausa</span>
          </span>
        </Link>
        <Link
          href={MENTORIA_HREF}
          className="flex items-center gap-3 rounded-[16px] border border-border px-3.5 py-3 transition hover:bg-surface-low"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="m15.5 8.5-2 5-5 2 2-5Z" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-semibold text-foreground">Mentoria</span>
            <span className="block truncate text-[12.5px] text-muted">Seu mentor diário</span>
          </span>
        </Link>
      </div>
    </Section>
  );
}

/* ─── Plano da semana (HomeWeeklyPlan) ─── */

function WeeklyPlanSection({ plan, loading }: { plan: StudyPlanData | null; loading: boolean }) {
  const configured = plan?.configured ?? false;
  const percent = Math.max(0, Math.min(100, Math.round(plan?.weeklyCompletionPercent ?? 0)));
  return (
    <Section>
      <SectionTitle
        title="Plano da semana"
        subtitle={
          loading ? "\u00a0" : configured ? `${percent}% da meta da semana` : "Defina quanto quer estudar por semana."
        }
      />
      {!loading && configured && <ProgressBar value={percent} className="mb-4" />}
      <ButtonLink href="/plano" variant="primary" size="md" block className="sm:w-auto sm:min-w-[220px]">
        {configured ? "Abrir plano" : "Montar plano"}
      </ButtonLink>
    </Section>
  );
}

/* ─── Sua semana (HomeWeekStreak): last seven days as answer-sheet ovals ─── */

const WEEKDAY_LETTERS = ["D", "S", "T", "Q", "Q", "S", "S"];
const WEEKDAY_NAMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

type WeekDay = { key: string; weekday: number; active: boolean; isToday: boolean };

/** Reads "YYYY-MM-DD…" as a local calendar day (no UTC shift). */
function parseDay(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Same rule as the app's _lastSevenDays: the window's tail, or the last 7 calendar days. */
function lastSevenDays(activity: ProfileRecentActivityDay[]): WeekDay[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (activity.length >= 7) {
    return activity.slice(-7).map((day, i) => {
      const date = parseDay(day.date);
      const fallback = new Date(today);
      fallback.setDate(today.getDate() - (6 - i));
      return {
        key: day.date || String(i),
        weekday: (date ?? fallback).getDay(),
        active: day.active,
        isToday: day.isToday,
      };
    });
  }

  const byDay = new Map<string, ProfileRecentActivityDay>();
  for (const day of activity) {
    const date = parseDay(day.date);
    if (date) byDay.set(dayKey(date), day);
  }
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - i));
    const match = byDay.get(dayKey(date));
    return {
      key: dayKey(date),
      weekday: date.getDay(),
      active: match?.active ?? false,
      isToday: i === 6,
    };
  });
}

/** Same line as the app's HomeWeekStreak._summary: days left to the plan's goal, else the streak. */
function weekSummary(streak: number, plan: StudyPlanData | null) {
  if (plan?.configured) {
    const remaining = Math.max(0, plan.activeDaysGoal - plan.activeDaysThisWeek);
    if (remaining === 1) return "Mais 1 dia e você bate a meta.";
    if (remaining > 1) return `Mais ${remaining} dias e você bate a meta.`;
    return "Meta de dias batida esta semana.";
  }
  if (streak === 1) return "1 dia seguido.";
  if (streak > 1) return `${streak} dias seguidos.`;
  return "Responda uma questão hoje para começar.";
}

/** Cartão-resposta oval (AnswerBubble): ink outline, ink-filled when marked. */
function AnswerBubble({ label, marked }: { label: string; marked: boolean }) {
  return (
    <span
      className={`flex h-[27px] w-[38px] items-center justify-center rounded-[50%] border-[1.5px] border-foreground text-[14.5px] font-semibold leading-none ${
        marked ? "bg-foreground text-background" : "text-foreground"
      }`}
    >
      {label}
    </span>
  );
}

function WeekSection({
  profile,
  plan,
  planLoading,
}: {
  profile: ProfileScoreData;
  plan: StudyPlanData | null;
  planLoading: boolean;
}) {
  const activity = profile.recentActivityWindow ?? [];
  const days = lastSevenDays(activity);
  const recent = activity.slice(-21);

  return (
    <Section>
      <SectionTitle title="Sua semana" />
      <ul className="flex items-start justify-between gap-1">
        {days.map((day) => (
          <li
            key={day.key}
            aria-label={`${WEEKDAY_NAMES[day.weekday]}${day.isToday ? ", hoje" : ""}: ${
              day.active ? "estudou" : "sem estudo"
            }`}
            className="flex flex-col items-center gap-1.5"
          >
            <AnswerBubble label={WEEKDAY_LETTERS[day.weekday]} marked={day.active} />
            <span
              aria-hidden
              className={`h-1 w-1 rounded-full ${day.isToday ? "bg-foreground" : "bg-transparent"}`}
            />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[15px] text-muted">
        {planLoading ? "\u00a0" : weekSummary(profile.currentStreakDays, plan)}
      </p>

      {recent.length > 0 && (
        <div className="mt-6">
          <p className="mb-2.5 text-[14px] text-muted">Atividade recente</p>
          <div className="flex flex-wrap gap-1.5">
            {recent.map((d, i) => (
              <span
                key={i}
                title={d.date}
                className={`h-4 w-4 rounded-[4px] ${d.active ? "bg-foreground" : "bg-surface-high"} ${
                  d.isToday ? "outline outline-[1.5px] outline-offset-2 outline-foreground" : ""
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </Section>
  );
}

/* ─── Para revisar (HomeRecommendationsSection) + "Ver tudo" sheet ─── */

function RecommendationsSection({
  subtitle,
  items,
}: {
  subtitle: string;
  items: HomeRecommendationItem[];
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const preview = items.slice(0, 2);
  const hasItems = items.length > 0;

  return (
    <Section>
      <SectionTitle
        title="Para revisar"
        subtitle={subtitle || undefined}
        action={
          <button
            type="button"
            disabled={!hasItems}
            onClick={() => setModalOpen(true)}
            className={`${textLinkClass} disabled:cursor-default disabled:text-muted disabled:no-underline`}
          >
            Ver tudo
          </button>
        }
      />

      {!hasItems ? (
        <Notice
          icon={<SearchIcon />}
          title="As recomendações vão aparecer conforme seu ritmo evoluir."
          body="Defina prioridades no plano ou avance em algumas disciplinas."
        />
      ) : (
        <div>
          {preview.map((item, i) => (
            <RecommendationRow key={i} item={item} />
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Para revisar"
            className="w-full max-w-lg rounded-t-[20px] border border-border bg-background px-5 pb-6 pt-5 sm:mx-4 sm:rounded-[20px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-[22px] font-semibold text-foreground">Para revisar</h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <p className="mb-2 mt-1 text-[15px] text-muted">
              Escolha a frente que faz mais sentido para hoje.
            </p>
            <div className="max-h-[70vh] overflow-y-auto">
              {items.map((item, i) => (
                <RecommendationRow key={i} item={item} onNavigate={() => setModalOpen(false)} />
              ))}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

/** ListRow look (title, muted count, chevron) plus the badge and reason line. */
function RecommendationRow({
  item,
  onNavigate,
}: {
  item: HomeRecommendationItem;
  onNavigate?: () => void;
}) {
  // `random` opens the random round, `tema` the matéria with that assunto chosen; otherwise the matéria's session.
  const href =
    item.kind === "random"
      ? randomSessionHref(DEFAULT_ROUND_SIZE)
      : item.tema
        ? trainingDetailHref(item.discipline, item.subcategory, [item.tema])
        : `/treino/sessao?disciplina=${encodeURIComponent(item.discipline)}&subcategoria=${encodeURIComponent(item.subcategory)}`;
  const critical = item.badgeTone === "critical";

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="flex w-full items-center gap-3 border-b border-border py-4 text-left transition last:border-b-0 hover:bg-surface-low"
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="line-clamp-2 text-[17px] font-medium text-foreground">{item.title}</span>
          {item.badgeLabel && (
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${
                critical ? "border-danger text-danger" : "border-border text-muted"
              }`}
            >
              {item.badgeLabel}
            </span>
          )}
        </span>
        {item.description && (
          <span className="mt-0.5 line-clamp-2 block text-[14px] leading-[1.4] text-muted">
            {item.description}
          </span>
        )}
      </span>
      {item.countLabel && (
        <span className="shrink-0 text-[15px] tabular-nums text-muted">{item.countLabel}</span>
      )}
      <Chevron />
    </Link>
  );
}

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

/* ─── Seu progresso: score, level, coverage and the four counters ─── */

/** Hairline column splits for a 2-up (mobile) / 4-up (sm+) stat grid. */
const STAT_CELL_CLASSES = [
  "pr-4",
  "border-l border-border px-4",
  "pr-4 sm:border-l sm:border-border sm:px-4",
  "border-l border-border px-4",
];

function ProgressSection({ profile }: { profile: ProfileScoreData }) {
  const coveragePercent = (profile.questionBankTotal ?? 0) > 0
    ? Math.round(((profile.uniqueQuestionsAnswered ?? 0) / profile.questionBankTotal) * 100)
    : 0;

  const stats = [
    { label: "Questões respondidas", value: (profile.questionsAnswered ?? 0).toLocaleString("pt-BR") },
    { label: "Precisão de acertos", value: `${Math.round(profile.accuracyPercent ?? 0)}%` },
    { label: "Sessões concluídas", value: (profile.completedSessions ?? 0).toLocaleString("pt-BR") },
    { label: "Dias ativos nos últimos 30 dias", value: (profile.activeDaysLast30 ?? 0).toString() },
  ];

  return (
    <Section>
      <SectionTitle title="Seu progresso" />
      <StatRow>
        <Stat value={profile.score.toLocaleString("pt-BR")} label="Pontuação" />
        <Stat value={`${coveragePercent}%`} label="Cobertura do banco de questões" />
      </StatRow>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="rounded-full bg-highlight px-2.5 py-0.5 text-[13px] font-semibold text-on-highlight">
          {levelLabel(profile.level)}
        </span>
        {profile.nextLevel && (
          <span className="text-[14px] text-muted">
            {profile.pointsToNextLevel} pontos para o próximo nível.
          </span>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-y-6 border-t border-border pt-6 sm:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className={STAT_CELL_CLASSES[i]}>
            <Stat value={s.value} label={s.label} />
          </div>
        ))}
      </div>
    </Section>
  );
}

/* ─── Sessões recentes ─── */

function RecentSessionsSection({ profile }: { profile: ProfileScoreData }) {
  return (
    <Section>
      <SectionTitle title="Sessões recentes" />
      <div>
        {(profile.recentCompletedSessionsPreview ?? []).slice(0, 5).map((s, i) => (
          <ListRow
            key={i}
            title={s.subcategory}
            subtitle={s.discipline}
            trailing={
              <>
                <span className="font-semibold text-foreground">{Math.round(s.accuracyPercent)}%</span>
                <span className="ml-2">
                  {s.correctAnswers}/{s.totalQuestions}
                </span>
              </>
            }
          />
        ))}
      </div>
    </Section>
  );
}
