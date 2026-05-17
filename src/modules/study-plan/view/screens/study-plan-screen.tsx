"use client";

import { useState } from "react";
import { useStudyPlan } from "@/src/modules/study-plan/controller/use-study-plan";
import {
  CognixBadge,
  CognixButton,
  CognixCard,
  CognixMetricCard,
  CognixPage,
  CognixProgress,
  CognixStateCard,
} from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import type { StudyPlanData } from "@/src/modules/study-plan/model/study-plan-types";

const FOCUS_MODES = [
  { value: "constancia", label: "Constância", desc: "Estudo regular e consistente" },
  { value: "intensidade", label: "Intensidade", desc: "Sessões intensas e focadas" },
  { value: "revisao", label: "Revisão", desc: "Reforçar conteúdo já visto" },
];

const PERIODS = [
  { value: "manha", label: "Manhã" },
  { value: "tarde", label: "Tarde" },
  { value: "noite", label: "Noite" },
  { value: "flexivel", label: "Flexível" },
];

export function StudyPlanScreen() {
  const { data, loading, saving, locked, error, save } = useStudyPlan();
  const [editing, setEditing] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-primary">
        <Spinner size={36} />
      </div>
    );
  }

  if (locked) return <LockedContent />;

  if (error && !data) {
    return (
      <CognixStateCard
        tone="danger"
        title="Não foi possível carregar seu plano"
        description={error}
      />
    );
  }

  return (
    <CognixPage
      title="Plano de estudos"
      subtitle="Acompanhe sua rotina semanal e ajuste metas sem perder o ritmo."
      action={data && (
        <CognixButton
          type="button"
          variant="secondary"
          onClick={() => setEditing((v) => !v)}
        >
          {editing ? "Cancelar" : "Editar"}
        </CognixButton>
      )}
    >
      {data && !data.configured && !editing && (
        <CognixStateCard
          tone="primary"
          title="Configure seu plano"
          description="Defina sua meta de estudos semanal para acompanhar o progresso."
          action={
            <CognixButton
              type="button"
              onClick={() => setEditing(true)}
            >
              Configurar agora
            </CognixButton>
          }
        />
      )}

      {data && data.configured && !editing && (
        <>
          <WeeklyProgress data={data} />
          <GoalCards data={data} />
        </>
      )}

      {editing && (
        <EditForm
          data={data}
          saving={saving}
          onSave={async (payload) => {
            await save(payload);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      )}
    </CognixPage>
  );
}

function WeeklyProgress({ data }: { data: StudyPlanData }) {
  const progressItems = [
    {
      label: "Dias ativos",
      current: data.activeDaysThisWeek,
      goal: data.activeDaysGoal,
      percent: data.activeDaysPercent,
      unit: "dias",
      tone: "primary" as const,
    },
    {
      label: "Minutos estudados",
      current: data.completedMinutesThisWeek,
      goal: data.weeklyMinutesTarget,
      percent: data.minutesPercent,
      unit: "min",
      tone: "success" as const,
    },
    {
      label: "Questões respondidas",
      current: data.answeredQuestionsThisWeek,
      goal: data.weeklyQuestionsGoal,
      percent: data.questionsPercent,
      unit: "questões",
      tone: "warning" as const,
    },
  ];
  const completionTone = data.weeklyCompletionPercent >= 100
    ? "success"
    : data.weeklyCompletionPercent >= 50
    ? "warning"
    : "default";

  return (
    <CognixCard className="p-6">
      <div className="mb-5 flex items-center justify-between">
        <p className="font-black text-foreground">Esta semana</p>
        <CognixBadge tone={completionTone}>
          {Math.min(data.weeklyCompletionPercent, 100)}% concluído
        </CognixBadge>
      </div>

      <div className="grid gap-4">
        {progressItems.map((item) => (
          <div key={item.label}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">{item.label}</span>
              <span className="text-muted">
                {item.current} / {item.goal} {item.unit}
              </span>
            </div>
            <CognixProgress value={item.percent} tone={item.tone} />
          </div>
        ))}
      </div>
    </CognixCard>
  );
}

function GoalCards({ data }: { data: StudyPlanData }) {
  const focusMode = FOCUS_MODES.find((f) => f.value === data.focusMode);
  const period = PERIODS.find((p) => p.value === data.preferredPeriod);

  const cards = [
    { label: "Dias por semana", value: `${data.studyDaysPerWeek} dias` },
    { label: "Por dia", value: `${data.minutesPerDay} min` },
    { label: "Meta de questões", value: `${data.weeklyQuestionsGoal}/semana` },
    { label: "Período preferido", value: period?.label ?? data.preferredPeriod },
  ];

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <CognixMetricCard key={c.label} label={c.label} value={c.value} />
        ))}
      </div>

      {focusMode && (
        <CognixCard className="p-4">
          <CognixBadge tone="primary">Foco</CognixBadge>
          <p className="mt-3 text-sm font-bold text-foreground">{focusMode.label}</p>
          <p className="text-xs text-muted">{focusMode.desc}</p>
        </CognixCard>
      )}
    </div>
  );
}

function EditForm({
  data,
  saving,
  onSave,
  onCancel,
}: {
  data: StudyPlanData | null;
  saving: boolean;
  onSave: (payload: Partial<StudyPlanData>) => void;
  onCancel: () => void;
}) {
  const [days, setDays] = useState(data?.studyDaysPerWeek ?? 5);
  const [minutes, setMinutes] = useState(data?.minutesPerDay ?? 60);
  const [questions, setQuestions] = useState(data?.weeklyQuestionsGoal ?? 80);
  const [focusMode, setFocusMode] = useState(data?.focusMode ?? "constancia");
  const [period, setPeriod] = useState(data?.preferredPeriod ?? "flexivel");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      studyDaysPerWeek: days,
      minutesPerDay: minutes,
      weeklyQuestionsGoal: questions,
      focusMode,
      preferredPeriod: period,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="cognix-surface grid gap-5 rounded-[20px] border border-border p-6 shadow-[0_10px_30px_rgba(21,33,61,0.08)]">
      <div>
        <CognixBadge tone="primary">Plano semanal</CognixBadge>
        <p className="mt-3 font-black text-foreground">Configurar plano</p>
      </div>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">Dias de estudo por semana</span>
        <div className="flex items-center gap-3">
          {[3, 4, 5, 6, 7].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`h-9 w-9 rounded-[10px] text-sm font-bold transition ${days === d ? "bg-primary text-white" : "bg-surface-high text-muted hover:bg-surface-low"}`}
            >
              {d}
            </button>
          ))}
        </div>
      </label>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">
          Minutos por dia: <span className="text-foreground font-bold">{minutes} min</span>
        </span>
        <input
          type="range"
          min={15}
          max={180}
          step={15}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
          className="w-full accent-primary"
        />
        <div className="flex justify-between text-[10px] text-muted">
          <span>15 min</span><span>180 min</span>
        </div>
      </label>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">
          Meta de questões por semana: <span className="text-foreground font-bold">{questions}</span>
        </span>
        <input
          type="range"
          min={20}
          max={200}
          step={10}
          value={questions}
          onChange={(e) => setQuestions(Number(e.target.value))}
          className="w-full accent-primary"
        />
        <div className="flex justify-between text-[10px] text-muted">
          <span>20</span><span>200</span>
        </div>
      </label>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">Modo de foco</span>
        <div className="grid gap-2">
          {FOCUS_MODES.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFocusMode(f.value)}
              className={`flex items-center justify-between rounded-[12px] border px-4 py-3 text-left transition ${
                focusMode === f.value
                  ? "border-primary bg-primary/10"
                  : "border-border hover:bg-surface-low"
              }`}
            >
              <div>
                <p className="text-sm font-bold text-foreground">{f.label}</p>
                <p className="text-xs text-muted">{f.desc}</p>
              </div>
              {focusMode === f.value && (
                <svg className="text-primary" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          ))}
        </div>
      </label>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">Período preferido</span>
        <div className="flex flex-wrap gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
              className={`rounded-[10px] px-4 py-2 text-sm font-bold transition ${
                period === p.value ? "bg-primary text-white" : "bg-surface-high text-muted hover:bg-surface-low"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </label>

      <div className="flex gap-3 pt-2">
        <CognixButton
          type="button"
          onClick={onCancel}
          variant="secondary"
          className="flex-1 py-3"
        >
          Cancelar
        </CognixButton>
        <CognixButton
          type="submit"
          disabled={saving}
          className="flex-1 py-3"
        >
          {saving ? "Salvando..." : "Salvar plano"}
        </CognixButton>
      </div>
    </form>
  );
}
