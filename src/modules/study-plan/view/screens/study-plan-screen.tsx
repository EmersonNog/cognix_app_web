"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ExamGoalSection } from "@/src/modules/exam/view/components/exam-goal-section";
import { useStudyPlan } from "@/src/modules/study-plan/controller/use-study-plan";
import { MAX_PRIORITY_DISCIPLINES } from "@/src/modules/study-plan/model/study-plan-api";
import {
  DAY_OPTIONS,
  MINUTES_OPTIONS,
  PERIODS,
  QUESTION_OPTIONS,
  SUBJECT_BASED_EXAMS,
} from "@/src/modules/study-plan/model/study-plan-options";
import { FocusModePicker, PriorityChips } from "@/src/modules/study-plan/view/components/plan-pickers";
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

      <div className="mt-7 grid items-start gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(400px,0.8fr)]">
        <div className="min-w-0">
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <WeeklySummary data={displayData} />
          </div>
          <div className="mt-5 rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <ExamGoalSection />
          </div>
        </div>
        <div className="min-w-0">
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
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
        </div>
      </div>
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
    <form onSubmit={handleSubmit}>
      <div className="grid gap-6">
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

      <div className="mt-6 grid gap-6 border-t border-border pt-6">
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
          <FocusModePicker value={draft.focusMode} onChange={(focusMode) => update({ focusMode })} />
        </Question>
      </div>

      {priorityOptions && (
        <div className="mt-6 border-t border-border pt-6">
          <PriorityPicker
            exam={priorityOptions.exam}
            options={priorityOptions.options}
            selected={draft.priorityDisciplines}
            onToggle={togglePriority}
          />
        </div>
      )}

      <div className="mt-6 grid gap-3 border-t border-border pt-6">
        {saveError && (
          <MessageBox type="error">Não foi possível salvar seu plano agora. Tente novamente.</MessageBox>
        )}
        {saved && !dirty && (
          <MessageBox type="success">Plano de estudos salvo. Sua semana já foi atualizada.</MessageBox>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="md" loading={saving} className="sm:min-w-[180px]">
            Salvar plano
          </Button>
          {dirty && !saving && (
            <TextAction onClick={reset}>
              Desfazer alterações
            </TextAction>
          )}
        </div>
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
        <PriorityChips options={all} selected={selected} onToggle={onToggle} />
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
