"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useStudyPlan } from "@/src/modules/study-plan/controller/use-study-plan";
import { MAX_PRIORITY_DISCIPLINES } from "@/src/modules/study-plan/model/study-plan-api";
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
import type {
  StudyPlanData,
  StudyPlanInput,
  StudyPlanPriorityOptions,
} from "@/src/modules/study-plan/model/study-plan-types";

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

// Exams studied by subject (matéria) rather than by ENEM area (StudyExam.isSubjectBased).
const SUBJECT_BASED_EXAMS = ["oab", "revalida", "residencia"];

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

/** "Ciências Humanas e suas tecnologias" → "Ciências Humanas" (studyPlanShortName). Display only; the full name is saved. */
function shortName(name: string) {
  return name.replace(/ e suas tecnologias$/i, "").replace(", Códigos", "");
}

function inputFromPlan(plan: StudyPlanData): StudyPlanInput {
  return {
    studyDaysPerWeek: plan.studyDaysPerWeek,
    minutesPerDay: plan.minutesPerDay,
    weeklyQuestionsGoal: plan.weeklyQuestionsGoal,
    focusMode: plan.focusMode,
    preferredPeriod: plan.preferredPeriod,
    priorityDisciplines: plan.priorityDisciplines.slice(0, MAX_PRIORITY_DISCIPLINES),
  };
}

export function StudyPlanScreen() {
  const plan = useStudyPlan();
  const { data, displayData, loading, locked, loadError, retry } = plan;

  if (loading) return <LoadingBlock label="Carregando plano…" />;

  if (locked) return <LockedContent />;

  if (loadError || !data || !displayData) {
    return (
      <div>
        <PageTitle title="Plano da semana" />
        <div className="grid justify-items-center gap-3 py-16 text-center">
          <p className="text-[18px] font-semibold text-foreground">Não foi possível carregar seu plano agora.</p>
          <TextAction onClick={retry}>Tentar de novo</TextAction>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageTitle title="Plano da semana" subtitle={data.configured ? savedStatus(data.updatedAt) : "Ainda não salvo."} />

      <WeeklySummary data={displayData} />

      <PlanForm
        key={data.updatedAt ?? "new"}
        data={data}
        priorityOptions={plan.priorityOptions}
        saving={plan.saving}
        saveError={plan.saveError}
        saved={plan.saved}
        onChange={plan.requestPreview}
        onReset={plan.clearPreview}
        onSave={plan.save}
      />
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
  priorityOptions,
  saving,
  saveError,
  saved,
  onChange,
  onReset,
  onSave,
}: {
  data: StudyPlanData;
  priorityOptions: StudyPlanPriorityOptions | null;
  saving: boolean;
  saveError: boolean;
  saved: boolean;
  onChange: (input: StudyPlanInput) => void;
  onReset: () => void;
  onSave: (input: StudyPlanInput) => Promise<void>;
}) {
  const initial = inputFromPlan(data);
  const [draft, setDraft] = useState<StudyPlanInput>(initial);

  const dirty =
    draft.studyDaysPerWeek !== initial.studyDaysPerWeek ||
    draft.minutesPerDay !== initial.minutesPerDay ||
    draft.weeklyQuestionsGoal !== initial.weeklyQuestionsGoal ||
    draft.focusMode !== initial.focusMode ||
    draft.preferredPeriod !== initial.preferredPeriod ||
    draft.priorityDisciplines.join("\n") !== initial.priorityDisciplines.join("\n");

  function update(patch: Partial<StudyPlanInput>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    onChange(next);
  }

  function togglePriority(discipline: string) {
    const current = draft.priorityDisciplines;
    if (current.includes(discipline)) {
      update({ priorityDisciplines: current.filter((d) => d !== discipline) });
    } else if (current.length < MAX_PRIORITY_DISCIPLINES) {
      update({ priorityDisciplines: [...current, discipline] });
    }
  }

  function reset() {
    setDraft(initial);
    onReset();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void onSave(draft);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-7 border-t border-border pt-7">
      <div className="grid gap-7">
        <Question title="Quantos dias por semana?">
          <ChoiceChips
            ariaLabel="Dias por semana"
            equalWidth
            options={withCurrent(DAY_OPTIONS, data.studyDaysPerWeek)}
            value={draft.studyDaysPerWeek}
            onChange={(studyDaysPerWeek) => update({ studyDaysPerWeek })}
          />
        </Question>

        <Question title="Quanto tempo por dia?" hint="Em minutos, nos dias em que você estudar.">
          <ChoiceChips
            ariaLabel="Minutos por dia"
            equalWidth
            options={withCurrent(MINUTES_OPTIONS, data.minutesPerDay)}
            value={draft.minutesPerDay}
            onChange={(minutesPerDay) => update({ minutesPerDay })}
          />
        </Question>

        <Question title="Melhor horário">
          <ChoiceChips
            ariaLabel="Melhor horário"
            equalWidth
            options={PERIODS}
            value={draft.preferredPeriod}
            onChange={(preferredPeriod) => update({ preferredPeriod })}
          />
        </Question>
      </div>

      <div className="mt-7 grid gap-7 border-t border-border pt-7">
        <Question title="Meta de questões na semana">
          <ChoiceChips
            ariaLabel="Meta de questões na semana"
            equalWidth
            options={withCurrent(QUESTION_OPTIONS, data.weeklyQuestionsGoal)}
            value={draft.weeklyQuestionsGoal}
            onChange={(weeklyQuestionsGoal) => update({ weeklyQuestionsGoal })}
          />
        </Question>

        <Question title="O que pesa mais no seu progresso?">
          <div role="radiogroup" aria-label="Foco do plano" className="divide-y divide-border">
            {FOCUS_MODES.map((f) => (
              <FocusRow
                key={f.value}
                title={f.label}
                description={f.desc}
                selected={draft.focusMode === f.value}
                onSelect={() => update({ focusMode: f.value })}
              />
            ))}
          </div>
        </Question>
      </div>

      {priorityOptions && (
        <div className="mt-7 border-t border-border pt-7">
          <PriorityPicker
            exam={priorityOptions.exam}
            options={priorityOptions.options}
            selected={draft.priorityDisciplines}
            onToggle={togglePriority}
          />
        </div>
      )}

      <div className="mt-7 grid gap-3 border-t border-border pt-6">
        {saveError && (
          <MessageBox type="error">Não foi possível salvar seu plano agora. Tente novamente.</MessageBox>
        )}
        {saved && !dirty && (
          <MessageBox type="success">Plano de estudos salvo. Sua semana já foi atualizada.</MessageBox>
        )}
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

/** "Matérias/Disciplinas prioritárias": up to four free-width chips, grafite when chosen (StudyPlanOptionChip). */
function PriorityPicker({
  exam,
  options,
  selected,
  onToggle,
}: {
  exam: string;
  options: string[];
  selected: string[];
  onToggle: (discipline: string) => void;
}) {
  const count = selected.length;
  // A saved priority the exam no longer offers stays visible so it can be removed.
  const all = [...options, ...selected.filter((s) => !options.includes(s))];

  return (
    <Question
      title={SUBJECT_BASED_EXAMS.includes(exam) ? "Matérias prioritárias" : "Disciplinas prioritárias"}
      hint={`Escolha até ${MAX_PRIORITY_DISCIPLINES}. ${count} de ${MAX_PRIORITY_DISCIPLINES} escolhidas.`}
    >
      {all.length === 0 ? (
        <p className="text-[15px] text-muted">Nenhuma opção disponível agora.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {all.map((discipline) => {
            const isSelected = selected.includes(discipline);
            const enabled = isSelected || count < MAX_PRIORITY_DISCIPLINES;
            return (
              <button
                key={discipline}
                type="button"
                aria-pressed={isSelected}
                aria-label={discipline}
                title={discipline}
                disabled={!enabled}
                onClick={() => onToggle(discipline)}
                className={`h-11 rounded-[14px] border-[1.5px] px-3.5 text-[15px] font-semibold transition ${
                  isSelected
                    ? "border-foreground bg-foreground text-background"
                    : enabled
                      ? "border-border text-foreground hover:bg-surface-low"
                      : "cursor-not-allowed border-border text-muted opacity-50"
                }`}
              >
                {shortName(discipline)}
              </button>
            );
          })}
        </div>
      )}
    </Question>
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
