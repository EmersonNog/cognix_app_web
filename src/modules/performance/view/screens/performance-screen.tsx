"use client";

import { usePerformance } from "@/src/modules/performance/controller/use-performance";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import {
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
} from "@/src/shared/view/components/cognix-ui";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";
import { levelLabel } from "@/src/modules/profile/model/profile-level";

type AiInsight = NonNullable<ProfileScoreData["aiInsight"]>;

const RISK_LABELS: Record<string, string> = {
  low: "Risco baixo",
  medium: "Risco moderado",
  high: "Risco alto",
};

/** Same accuracy pens as the app's Análise: green when good, red when low. */
function accuracyClass(percent: number) {
  if (percent >= 70) return "text-success";
  if (percent < 40) return "text-danger";
  return "text-foreground";
}

function formatNumber(value: number | null | undefined) {
  return (value ?? 0).toLocaleString("pt-BR");
}

export function PerformanceScreen() {
  const { data, loading, locked, error } = usePerformance();

  if (loading) return <LoadingBlock label="Carregando análise..." />;

  if (locked) return <LockedContent />;

  if (error || !data) {
    return (
      <div>
        <PageTitle title="Desempenho" subtitle="Análise completa do seu progresso." />
        <MessageBox type="error">{error || "Erro ao carregar dados."}</MessageBox>
      </div>
    );
  }

  return (
    <div>
      <PageTitle title="Desempenho" subtitle="Análise completa do seu progresso." />

      <ScoreSection data={data} />
      <OverallStats data={data} />
      {data.aiInsight && <InsightSection insight={data.aiInsight} />}
      {(data.questionsByDiscipline?.length ?? 0) > 0 && <DisciplineBreakdown data={data} />}
      {(data.recentCompletedSessionsPreview?.length ?? 0) > 0 && <RecentSessions data={data} />}
    </div>
  );
}

function ScoreSection({ data }: { data: ProfileScoreData }) {
  const progress = (data.pointsToNextLevel ?? 0) > 0
    ? Math.max(0, Math.min(100, 100 - Math.round((data.pointsToNextLevel / ((data.score ?? 0) + data.pointsToNextLevel)) * 100)))
    : 100;

  return (
    <Section>
      <p className="text-[15px] text-muted">Pontuação</p>
      <p className="mt-1 text-[72px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-foreground">
        {formatNumber(data.score)}
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-muted">
        <span>Nível</span>
        <span className="rounded-full bg-highlight px-2.5 py-0.5 text-[13px] font-semibold text-on-highlight">
          {levelLabel(data.level)}
        </span>
      </p>

      {(data.currentStreakDays > 0 || data.recentIndexReady) && (
        <div className="mt-7">
          <StatRow>
            {data.currentStreakDays > 0 && (
              <Stat
                value={data.currentStreakDays}
                suffix={data.currentStreakDays === 1 ? "dia" : "dias"}
                label="Sequência atual"
              />
            )}
            {data.recentIndexReady && <Stat value={data.recentIndex} label="Índice recente" />}
          </StatRow>
        </div>
      )}

      {data.nextLevel && (
        <div className="mt-7">
          <p className="text-[17px] text-foreground">
            <span className="font-semibold tabular-nums">{progress}%</span>
            <span className="text-muted"> até {levelLabel(data.nextLevel)}</span>
          </p>
          <ProgressBar value={progress} className="mt-3" />
          <p className="mt-3 text-[15px] text-muted">
            Faltam <span className="tabular-nums">{formatNumber(data.pointsToNextLevel)}</span> pts para o próximo nível.
          </p>
        </div>
      )}
    </Section>
  );
}

function OverallStats({ data }: { data: ProfileScoreData }) {
  const coveragePercent = (data.questionBankTotal ?? 0) > 0
    ? Math.round(((data.uniqueQuestionsAnswered ?? 0) / data.questionBankTotal) * 100)
    : 0;

  const studyHours = Math.round((data.totalStudySeconds ?? 0) / 3600);

  return (
    <Section>
      <SectionTitle title="Aproveitamento geral" />
      <div className="grid gap-6">
        <StatRow>
          <Stat value={formatNumber(data.questionsAnswered)} label="Questões respondidas" />
          <Stat value={`${Math.round(data.accuracyPercent ?? 0)}%`} label="Taxa de acerto" />
          <Stat value={`${coveragePercent}%`} label="Cobertura do banco" />
        </StatRow>
        <StatRow>
          <Stat value={formatNumber(data.completedSessions)} label="Sessões concluídas" />
          <Stat value={`${studyHours}h`} label="Horas de estudo" />
          <Stat value={formatNumber(data.activeDaysLast30)} label="Dias ativos (30d)" />
        </StatRow>
      </div>
    </Section>
  );
}

function InsightSection({ insight }: { insight: AiInsight }) {
  const risk = RISK_LABELS[insight.riskLevel];

  return (
    <Section>
      <Notice
        icon={<SparkIcon />}
        title={insight.title}
        body={
          <>
            {risk && (
              <span className={`mb-1 block text-[14px] font-semibold ${insight.riskLevel === "high" ? "text-danger" : "text-muted"}`}>
                {risk}
              </span>
            )}
            <span className="block">{insight.summary}</span>
            {insight.nextAction && (
              <span className="mt-3 block text-foreground">
                <span className="font-semibold">Próximo passo:</span> {insight.nextAction}
              </span>
            )}
          </>
        }
      />
    </Section>
  );
}

function DisciplineBreakdown({ data }: { data: ProfileScoreData }) {
  const disciplines = [...(data.questionsByDiscipline ?? [])].sort((a, b) => b.count - a.count);
  const maxCount = Math.max(...disciplines.map((d) => d.count), 1);

  return (
    <Section>
      <SectionTitle title="Por disciplina" count={disciplines.length} />
      <div className="grid gap-1">
        {disciplines.map((d) => (
          <div key={d.discipline} className="py-2">
            <div className="flex items-end justify-between gap-3">
              <span className="min-w-0 truncate text-[15px] font-semibold text-foreground">{d.discipline}</span>
              <span className="shrink-0 text-[14px] tabular-nums text-muted">
                {d.count.toLocaleString("pt-BR")} {d.count === 1 ? "questão" : "questões"}
              </span>
            </div>
            <ProgressBar value={(d.count / maxCount) * 100} tone="ink" className="mt-2" />
          </div>
        ))}
      </div>

      {(data.strongestSubcategory || data.weakestSubcategory) && (
        <div className="mt-6 grid gap-5 border-t border-border pt-6 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-border sm:[&>*:last-child]:pl-6 sm:[&>*:first-child]:pr-6">
          {data.strongestSubcategory && (
            <HighlightStat
              label="Ponto forte"
              name={data.strongestSubcategory.subcategory}
              accuracy={data.strongestSubcategory.accuracyPercent}
              tone="text-success"
            />
          )}
          {data.weakestSubcategory && (
            <HighlightStat
              label="Ponto de atenção"
              name={data.weakestSubcategory.subcategory}
              accuracy={data.weakestSubcategory.accuracyPercent}
              tone="text-danger"
            />
          )}
        </div>
      )}
    </Section>
  );
}

function HighlightStat({
  label,
  name,
  accuracy,
  tone,
}: {
  label: string;
  name: string;
  accuracy: number;
  tone: "text-success" | "text-danger";
}) {
  return (
    <div className="min-w-0">
      <p className="text-[14px] text-muted">{label}</p>
      <p className="mt-1 truncate text-[17px] font-semibold text-foreground">{name}</p>
      <p className="mt-0.5 text-[15px] text-muted">
        <span className={`font-semibold tabular-nums ${tone}`}>{Math.round(accuracy)}%</span> de acertos
      </p>
    </div>
  );
}

function RecentSessions({ data }: { data: ProfileScoreData }) {
  const sessions = data.recentCompletedSessionsPreview ?? [];

  return (
    <Section>
      <SectionTitle title="Últimas sessões" count={sessions.length} />
      <div>
        {sessions.map((s, i) => (
          <ListRow
            key={i}
            title={s.subcategory}
            subtitle={s.discipline}
            trailing={
              <span className="flex items-baseline gap-2">
                <span className="text-[14px]">
                  {s.correctAnswers}/{s.totalQuestions}
                </span>
                <span className={`text-[17px] font-semibold ${accuracyClass(s.accuracyPercent)}`}>
                  {Math.round(s.accuracyPercent)}%
                </span>
              </span>
            }
          />
        ))}
      </div>
    </Section>
  );
}

/** Sparkles line icon, like the app's "auto_awesome" insight glyph. */
function SparkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" />
      <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
    </svg>
  );
}
