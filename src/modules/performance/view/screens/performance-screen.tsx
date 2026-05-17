"use client";

import { usePerformance } from "@/src/modules/performance/controller/use-performance";
import {
  CognixBadge,
  CognixCard,
  CognixMetricCard,
  CognixPage,
  CognixProgress,
  CognixStateCard,
} from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";

export function PerformanceScreen() {
  const { data, loading, locked, error } = usePerformance();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-primary">
        <Spinner size={36} />
      </div>
    );
  }

  if (locked) return <LockedContent />;

  if (error || !data) {
    return (
      <CognixStateCard
        tone="danger"
        title="Não foi possível carregar o desempenho"
        description={error || "Erro ao carregar dados."}
      />
    );
  }

  return (
    <CognixPage
      title="Desempenho"
      subtitle="Análise completa do seu progresso, pontos fortes e frentes que precisam de atenção."
    >
      <ScoreCard data={data} />
      <OverallStats data={data} />
      {data.aiInsight && <InsightCard insight={data.aiInsight} />}
      {(data.questionsByDiscipline?.length ?? 0) > 0 && <DisciplineBreakdown data={data} />}
      {(data.recentCompletedSessionsPreview?.length ?? 0) > 0 && <RecentSessions data={data} />}
    </CognixPage>
  );
}

function ScoreCard({ data }: { data: ProfileScoreData }) {
  const progress = (data.pointsToNextLevel ?? 0) > 0
    ? Math.max(0, Math.min(100, 100 - Math.round((data.pointsToNextLevel / ((data.score ?? 0) + data.pointsToNextLevel)) * 100)))
    : 100;

  return (
    <section className="rounded-[22px] bg-gradient-to-br from-primary via-primary-dim to-secondary p-6 text-white shadow-[0_18px_46px_rgba(92,99,230,0.24)]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-white/78">Pontuação</p>
          <p className="mt-2 font-display text-5xl font-black leading-none">{data.score.toLocaleString("pt-BR")}</p>
          <span className="mt-3 inline-block rounded-full bg-white/18 px-3 py-1 text-sm font-black">
            {data.level}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
          {data.currentStreakDays > 0 && (
            <div className="flex items-center gap-2 rounded-[12px] bg-white/15 px-3 py-2 text-sm font-black">
              <StreakIcon />
              {data.currentStreakDays} dias
            </div>
          )}
          {data.recentIndexReady && (
            <div className="flex items-center gap-2 rounded-[12px] bg-white/15 px-3 py-2 text-sm font-black">
              <TrendIcon />
              Índice: {data.recentIndex}
            </div>
          )}
        </div>
      </div>

      {data.nextLevel && (
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="opacity-75">Progresso para {data.nextLevel}</span>
            <span className="font-bold">{progress}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-1 text-right text-xs opacity-60">
            {data.pointsToNextLevel} pts restantes
          </p>
        </div>
      )}
    </section>
  );
}

function OverallStats({ data }: { data: ProfileScoreData }) {
  const coveragePercent = (data.questionBankTotal ?? 0) > 0
    ? Math.round(((data.uniqueQuestionsAnswered ?? 0) / data.questionBankTotal) * 100)
    : 0;

  const studyHours = Math.round((data.totalStudySeconds ?? 0) / 3600);

  const stats = [
    { label: "Questões respondidas", value: (data.questionsAnswered ?? 0).toLocaleString("pt-BR") },
    { label: "Acertos", value: `${Math.round(data.accuracyPercent ?? 0)}%` },
    { label: "Cobertura do banco", value: `${coveragePercent}%` },
    { label: "Sessões concluídas", value: (data.completedSessions ?? 0).toLocaleString("pt-BR") },
    { label: "Horas de estudo", value: `${studyHours}h` },
    { label: "Dias ativos (30d)", value: (data.activeDaysLast30 ?? 0).toString() },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {stats.map((s) => (
        <CognixMetricCard
          key={s.label}
          label={s.label}
          value={s.value}
        />
      ))}
    </div>
  );
}

function InsightCard({ insight }: { insight: NonNullable<ProfileScoreData["aiInsight"]> }) {
  const riskTone = insight.riskLevel === "high"
    ? "danger"
    : insight.riskLevel === "medium"
    ? "warning"
    : "success";

  return (
    <CognixCard>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-primary/10 text-primary">
          <SparkIcon />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-black text-foreground">{insight.title}</p>
            <CognixBadge tone={riskTone}>{riskLabel(insight.riskLevel)}</CognixBadge>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{insight.summary}</p>
          {insight.nextAction && (
            <p className="mt-2 text-xs font-semibold text-primary">
              Próximo passo: {insight.nextAction}
            </p>
          )}
        </div>
      </div>
    </CognixCard>
  );
}

function DisciplineBreakdown({ data }: { data: ProfileScoreData }) {
  const maxCount = Math.max(...(data.questionsByDiscipline ?? []).map((d) => d.count), 1);

  return (
    <CognixCard>
      <p className="mb-4 text-base font-black text-foreground">Por disciplina</p>
      <div className="grid gap-3">
        {(data.questionsByDiscipline ?? [])
          .sort((a, b) => b.count - a.count)
          .map((d) => {
            const pct = Math.round((d.count / maxCount) * 100);
            return (
              <div key={d.discipline}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">{d.discipline}</span>
                  <span className="text-muted">{d.count.toLocaleString("pt-BR")} questões</span>
                </div>
                <CognixProgress value={pct} />
              </div>
            );
          })}
      </div>

      {(data.strongestSubcategory || data.weakestSubcategory) && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {data.strongestSubcategory && (
            <InsightPill
              label="Ponto forte"
              name={data.strongestSubcategory.subcategory}
              accuracy={data.strongestSubcategory.accuracyPercent}
              color="green"
            />
          )}
          {data.weakestSubcategory && (
            <InsightPill
              label="Ponto de atenção"
              name={data.weakestSubcategory.subcategory}
              accuracy={data.weakestSubcategory.accuracyPercent}
              color="red"
            />
          )}
        </div>
      )}
    </CognixCard>
  );
}

function InsightPill({
  label,
  name,
  accuracy,
  color,
}: {
  label: string;
  name: string;
  accuracy: number;
  color: "green" | "red";
}) {
  const tone = color === "green" ? "success" : "danger";

  return (
    <div className="rounded-[14px] border border-border bg-surface-low p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-sm font-bold text-foreground">{name}</p>
      <div className="mt-2">
        <CognixBadge tone={tone}>{Math.round(accuracy)}% de acertos</CognixBadge>
      </div>
    </div>
  );
}

function RecentSessions({ data }: { data: ProfileScoreData }) {
  return (
    <CognixCard>
      <p className="mb-4 text-base font-black text-foreground">Últimas sessões</p>
      <div className="grid gap-2">
        {(data.recentCompletedSessionsPreview ?? []).map((s, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-[12px] bg-surface-low px-4 py-3"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{s.subcategory}</p>
              <p className="text-xs text-muted">{s.discipline}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-sm font-black text-foreground">
                {Math.round(s.accuracyPercent)}%
              </span>
              <CognixBadge
                tone={s.accuracyPercent >= 70 ? "success" : s.accuracyPercent >= 40 ? "warning" : "danger"}
                className="px-2 py-0.5 text-[10px]"
              >
                {s.correctAnswers}/{s.totalQuestions}
              </CognixBadge>
            </div>
          </div>
        ))}
      </div>
    </CognixCard>
  );
}

function riskLabel(level: string) {
  if (level === "high") return "Alta atenção";
  if (level === "medium") return "Atenção";
  return "Estável";
}

function StreakIcon() {
  return (
    <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22c4.2 0 7-2.8 7-6.8 0-2.8-1.6-5.2-4.8-7.3.2 1.8-.5 3.2-1.8 4.1.1-3.4-1.6-6.5-4.6-9C8 6.2 6.1 8.2 4.8 10.2A8.5 8.5 0 0 0 3 15.1C3 19.2 6.2 22 12 22Z" />
    </svg>
  );
}

function TrendIcon() {
  return (
    <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="m7 15 3.5-4 3 2.5L19 7" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v3" />
      <path d="M12 18v3" />
      <path d="M3 12h3" />
      <path d="M18 12h3" />
      <path d="m5.6 5.6 2.1 2.1" />
      <path d="m16.3 16.3 2.1 2.1" />
      <path d="m5.6 18.4 2.1-2.1" />
      <path d="m16.3 7.7 2.1-2.1" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
