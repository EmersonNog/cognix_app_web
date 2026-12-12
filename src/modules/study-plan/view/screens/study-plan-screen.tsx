"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useStudyPlan } from "@/src/modules/study-plan/controller/use-study-plan";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import {
  Button,
  ChoiceChips,
  LoadingBlock,
  MessageBox,
  PageTitle,
  ProgressBar,
  StatRow,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";
import type { StudyPlanData } from "@/src/modules/study-plan/model/study-plan-types";

// Same choices as the app (lib/pages/study_plan/widgets/study_plan_inputs.dart);
// all inside the API's accepted ranges (days 1–7, minutes 15–240, questions 10–400).
const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7];
const MINUTES_OPTIONS = [30, 45, 60, 90, 120, 150];
const QUESTION_OPTIONS = [20, 40, 60, 80, 120, 160];

const PERIODS = [
  { value: "flexivel", label: "Flexível" },
  { value: "manha", label: "Manhã" },
  { value: "tarde", label: "Tarde" },
  { value: "noite", label: "Noite" },
];

// Focus modes accepted by the API (constancia | revisao | desempenho).
const FOCUS_MODES = [
  { value: "constancia", label: "Constância", desc: "Conta mais os dias em que você estudou." },
  { value: "revisao", label: "Revisão", desc: "Conta mais o tempo de estudo acumulado." },
  { value: "desempenho", label: "Desempenho", desc: "Conta mais a quantidade de questões resolvidas." },
];

/** Keeps a previously saved value selectable even when it is not one of the app's presets. */
function withCurrent(options: number[], current: number) {
  const values = options.includes(current) ? options : [...options, current].sort((a, b) => a - b);
  return values.map((value) => ({ value, label: String(value) }));
}

function savedStatus(updatedAt?: string) {
  if (!updatedAt) return "Ainda não salvo.";
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return "Ainda não salvo.";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `Salvo em ${day}/${month}.`;
}

export function StudyPlanScreen() {
  const { data, loading, saving, locked, error, save } = useStudyPlan();

  if (loading) return <LoadingBlock label="Carregando plano…" />;

  if (locked) return <LockedContent />;

  if (!data) {
    return (
      <div>
        <PageTitle title="Plano da semana" />
        <MessageBox type="error">{error || "Não foi possível carregar o plano."}</MessageBox>
      </div>
    );
  }

  return (
    <div>
      <PageTitle
        title="Plano da semana"
        subtitle={data.configured ? savedStatus(data.updatedAt) : "Ainda não salvo."}
      />

      {data.configured ? (
        <WeeklySummary data={data} />
      ) : (
        <MessageBox type="info">
          Defina sua meta de estudos semanal para acompanhar o progresso.
        </MessageBox>
      )}

      <PlanForm key={data.updatedAt ?? "new"} data={data} saving={saving} error={error} onSave={save} />
    </div>
  );
}

/** Weekly completion, lime goal bar and the three tracked numbers (app's _StudyPlanSummary). */
function WeeklySummary({ data }: { data: StudyPlanData }) {
  const percent = Math.max(0, Math.min(100, Math.round(data.weeklyCompletionPercent)));
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-2.5">
        <span className="text-[48px] font-bold leading-none tabular-nums text-foreground">{percent}%</span>
        <span className="text-[15px] text-muted">da meta desta semana</span>
      </p>
      <ProgressBar value={percent} className="mt-3.5" />
      <div className="mt-5">
        <StatRow>
          <GoalStat done={data.activeDaysThisWeek} goal={data.activeDaysGoal} label="dias ativos" />
          <GoalStat done={data.completedMinutesThisWeek} goal={data.weeklyMinutesTarget} label="minutos" />
          <GoalStat done={data.answeredQuestionsThisWeek} goal={data.weeklyQuestionsGoal} label="questões" />
        </StatRow>
      </div>
    </div>
  );
}

function GoalStat({ done, goal, label }: { done: number; goal: number; label: string }) {
  return (
    <div className="min-w-0">
      <p className="tabular-nums">
        <span className="text-[22px] font-bold text-foreground">{done}</span>
        <span className="text-[15px] text-muted"> de {goal}</span>
      </p>
      <p className="mt-0.5 text-[13px] text-muted">{label}</p>
    </div>
  );
}

function PlanForm({
  data,
  saving,
  error,
  onSave,
}: {
  data: StudyPlanData;
  saving: boolean;
  error: string;
  onSave: (payload: Partial<StudyPlanData>) => Promise<void>;
}) {
  const [days, setDays] = useState(data.studyDaysPerWeek);
  const [minutes, setMinutes] = useState(data.minutesPerDay);
  const [questions, setQuestions] = useState(data.weeklyQuestionsGoal);
  const [focusMode, setFocusMode] = useState(data.focusMode);
  const [period, setPeriod] = useState(data.preferredPeriod);

  const dirty =
    days !== data.studyDaysPerWeek ||
    minutes !== data.minutesPerDay ||
    questions !== data.weeklyQuestionsGoal ||
    focusMode !== data.focusMode ||
    period !== data.preferredPeriod;

  function reset() {
    setDays(data.studyDaysPerWeek);
    setMinutes(data.minutesPerDay);
    setQuestions(data.weeklyQuestionsGoal);
    setFocusMode(data.focusMode);
    setPeriod(data.preferredPeriod);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void onSave({
      studyDaysPerWeek: days,
      minutesPerDay: minutes,
      weeklyQuestionsGoal: questions,
      focusMode,
      preferredPeriod: period,
      priorityDisciplines: data.priorityDisciplines,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7 border-t border-border pt-7">
      <div className="grid gap-7">
        <Question title="Quantos dias por semana?">
          <ChoiceChips
            ariaLabel="Dias por semana"
            equalWidth
            options={withCurrent(DAY_OPTIONS, data.studyDaysPerWeek)}
            value={days}
            onChange={setDays}
          />
        </Question>

        <Question title="Quanto tempo por dia?" hint="Em minutos, nos dias em que você estudar.">
          <ChoiceChips
            ariaLabel="Minutos por dia"
            equalWidth
            options={withCurrent(MINUTES_OPTIONS, data.minutesPerDay)}
            value={minutes}
            onChange={setMinutes}
          />
        </Question>

        <Question title="Melhor horário">
          <ChoiceChips ariaLabel="Melhor horário" equalWidth options={PERIODS} value={period} onChange={setPeriod} />
        </Question>
      </div>

      <div className="mt-7 grid gap-7 border-t border-border pt-7">
        <Question title="Meta de questões na semana">
          <ChoiceChips
            ariaLabel="Meta de questões na semana"
            equalWidth
            options={withCurrent(QUESTION_OPTIONS, data.weeklyQuestionsGoal)}
            value={questions}
            onChange={setQuestions}
          />
        </Question>

        <Question title="O que pesa mais no seu progresso?">
          <div role="radiogroup" aria-label="Foco do plano" className="divide-y divide-border">
            {FOCUS_MODES.map((f) => (
              <FocusRow
                key={f.value}
                title={f.label}
                description={f.desc}
                selected={focusMode === f.value}
                onSelect={() => setFocusMode(f.value)}
              />
            ))}
          </div>
        </Question>
      </div>

      <div className="mt-7 grid gap-3 border-t border-border pt-6">
        {error && <MessageBox type="error">{error}</MessageBox>}
        <Button type="submit" block loading={saving}>
          Salvar plano
        </Button>
        {dirty && !saving && (
          <TextAction onClick={reset} className="justify-self-center">
            Desfazer alterações
          </TextAction>
        )}
      </div>
    </form>
  );
}

function Question({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-[20px] font-semibold text-foreground">{title}</h2>
      {hint && <p className="mt-1 text-[14px] text-muted">{hint}</p>}
      <div className="mt-3.5">{children}</div>
    </div>
  );
}

/** Radio-style row: the marker is an answer-sheet oval, filled when chosen (StudyPlanFocusRow). */
function FocusRow({
  title,
  description,
  selected,
  onSelect,
}: {
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className="flex w-full items-center gap-4 py-3.5 text-left transition hover:bg-surface-low"
    >
      <span
        className={`flex h-5 w-7 shrink-0 items-center justify-center rounded-[50%] border-[1.5px] border-foreground ${
          selected ? "bg-foreground text-background" : "bg-transparent"
        }`}
      >
        {selected && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-[17px] font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-[14px] text-muted">{description}</span>
      </span>
    </button>
  );
}
