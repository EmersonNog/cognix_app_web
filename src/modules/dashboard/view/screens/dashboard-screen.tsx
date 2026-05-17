"use client";

import Link from "next/link";
import { useState } from "react";
import { useDashboard } from "@/src/modules/dashboard/controller/use-dashboard";
import {
  CognixBadge,
  CognixCard,
  CognixIconFrame,
  CognixMetricCard,
  CognixPage,
  CognixStateCard,
} from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import type { HomeRecommendationItem } from "@/src/modules/dashboard/model/dashboard-types";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";

export function DashboardScreen() {
  const { profile, recommendations, loading, locked, error } = useDashboard();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-primary">
        <Spinner size={36} />
      </div>
    );
  }

  if (locked) return <LockedContent />;

  if (error) {
    return (
      <CognixStateCard
        tone="danger"
        title="Não foi possível carregar o hub"
        description={error}
      />
    );
  }

  return (
    <CognixPage
      title="Cognix Hub"
      subtitle="Seu resumo de progresso, recomendações e próximos passos para estudar com consistência."
    >
      {profile && <HeroCard profile={profile} />}

      {profile && <StatsRow profile={profile} />}

      {profile && (profile.recentActivityWindow?.length ?? 0) > 0 && (
        <ActivitySection profile={profile} />
      )}

      <RecommendationsSection
        title={recommendations?.title ?? "Recomendado para Hoje"}
        subtitle={recommendations?.subtitle ?? ""}
        items={recommendations?.items ?? []}
      />

      {profile && (profile.recentCompletedSessionsPreview?.length ?? 0) > 0 && (
        <RecentSessionsSection profile={profile} />
      )}
    </CognixPage>
  );
}

function HeroCard({ profile }: { profile: ProfileScoreData }) {
  const coveragePercent = (profile.questionBankTotal ?? 0) > 0
    ? Math.round(((profile.uniqueQuestionsAnswered ?? 0) / profile.questionBankTotal) * 100)
    : 0;

  return (
    <section className="overflow-hidden rounded-[22px] bg-gradient-to-br from-primary via-primary-dim to-secondary p-6 text-white shadow-[0_18px_46px_rgba(92,99,230,0.24)]">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-white/78">
            Pontuação
          </p>
          <p className="mt-2 font-display text-5xl font-black leading-none">
            {profile.score.toLocaleString("pt-BR")}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/18 px-3 py-1 text-xs font-black">
              {profile.level}
            </span>
            {profile.nextLevel && (
              <span className="text-xs font-semibold text-white/78">
                {profile.pointsToNextLevel} pontos para {profile.nextLevel}
              </span>
            )}
          </div>
        </div>

        <div className="grid min-w-[150px] gap-3 rounded-[18px] bg-white/14 p-4 sm:text-right">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-white/72">
              Cobertura
            </p>
            <p className="mt-1 font-display text-3xl font-black">{coveragePercent}%</p>
            <p className="text-xs font-semibold text-white/72">do banco de questões</p>
          </div>
          {profile.currentStreakDays > 0 && (
            <div className="flex items-center gap-2 sm:justify-end">
              <FlameIcon />
              <span className="text-sm font-black">
                {profile.currentStreakDays} dias seguidos
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function StatsRow({ profile }: { profile: ProfileScoreData }) {
  const stats = [
    {
      label: "Questões",
      value: (profile.questionsAnswered ?? 0).toLocaleString("pt-BR"),
      sub: "respondidas",
    },
    {
      label: "Precisão",
      value: `${Math.round(profile.accuracyPercent ?? 0)}%`,
      sub: "de acertos",
    },
    {
      label: "Sessões",
      value: (profile.completedSessions ?? 0).toLocaleString("pt-BR"),
      sub: "concluídas",
    },
    {
      label: "Dias ativos",
      value: (profile.activeDaysLast30 ?? 0).toString(),
      sub: "últimos 30 dias",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s) => (
        <CognixMetricCard
          key={s.label}
          label={s.label}
          value={s.value}
          helper={s.sub}
        />
      ))}
    </div>
  );
}

function ActivitySection({ profile }: { profile: ProfileScoreData }) {
  const days = (profile.recentActivityWindow ?? []).slice(-21);
  return (
    <CognixCard>
      <p className="mb-3 text-sm font-black text-foreground">Atividade recente</p>
      <div className="flex flex-wrap gap-1.5">
        {days.map((d, i) => (
          <div
            key={i}
            title={d.date}
            className={`h-5 w-5 rounded-[5px] transition-colors ${
              d.isToday
                ? "ring-2 ring-primary ring-offset-1"
                : ""
            } ${
              d.active
                ? "bg-primary"
                : "bg-surface-high"
            }`}
          />
        ))}
      </div>
    </CognixCard>
  );
}

function DisciplineIcon({ discipline, color }: { discipline: string; color: string }) {
  const d = discipline.toLowerCase();
  if (d.includes("matem")) return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>
    </svg>
  );
  if (d.includes("natureza")) return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18"/>
    </svg>
  );
  if (d.includes("humanas")) return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  );
  if (d.includes("linguagens")) return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  );
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  );
}

function recommendationTone(tone: string) {
  return tone === "critical"
    ? { iconTone: "danger" as const, color: "var(--danger)", badgeTone: "danger" as const }
    : { iconTone: "success" as const, color: "var(--success)", badgeTone: "success" as const };
}

function RecommendationsSection({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle: string;
  items: HomeRecommendationItem[];
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const preview = items.slice(0, 2);
  const hasItems = items.length > 0;

  return (
    <section className="grid gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-black text-foreground">{title}</p>
          {subtitle && <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{subtitle}</p>}
        </div>
        <button
          type="button"
          disabled={!hasItems}
          onClick={hasItems ? () => setModalOpen(true) : undefined}
          className={`shrink-0 text-xs font-extrabold transition ${hasItems ? "text-primary hover:opacity-70" : "cursor-default text-muted"}`}
        >
          Ver Tudo
        </button>
      </div>

      {!hasItems ? (
        <CognixStateCard
          tone="primary"
          title="As recomendações vão aparecer conforme seu ritmo evoluir."
          description="Defina prioridades no plano ou avance em algumas disciplinas."
        />
      ) : (
        <div className="grid gap-3">
          {preview.map((item, i) => (
            <RecommendationCard key={i} item={item} />
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-[24px] bg-background px-5 pb-6 pt-5 shadow-2xl sm:mx-4 sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center justify-between">
              <p className="font-display text-[18px] font-black text-foreground">Todas as recomendações</p>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar recomendações"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-high text-muted transition hover:text-foreground"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <p className="mb-4 text-[12.4px] text-muted">Escolha a frente que faz mais sentido para hoje.</p>
            <div className="grid max-h-[70vh] gap-3 overflow-y-auto">
              {items.map((item, i) => (
                <RecommendationCard key={i} item={item} onNavigate={() => setModalOpen(false)} />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function RecommendationCard({
  item,
  onNavigate,
}: {
  item: HomeRecommendationItem;
  onNavigate?: () => void;
}) {
  const tone = recommendationTone(item.badgeTone);
  const href = `/treino/sessao?disciplina=${encodeURIComponent(item.discipline)}&subcategoria=${encodeURIComponent(item.subcategory)}`;

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="cognix-surface flex items-center gap-3 rounded-[18px] border border-border p-4 shadow-[0_10px_30px_rgba(21,33,61,0.08)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_46px_rgba(21,33,61,0.12)]"
    >
      <CognixIconFrame tone={tone.iconTone}>
        <DisciplineIcon discipline={item.discipline} color={tone.color} />
      </CognixIconFrame>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="flex-1 text-[14.5px] font-bold leading-snug text-foreground">{item.title}</p>
          {item.badgeLabel && (
            <CognixBadge tone={tone.badgeTone} className="shrink-0 px-2 py-0.5 text-[9.5px] tracking-normal">
              {item.badgeLabel.toUpperCase()}
            </CognixBadge>
          )}
        </div>
        {item.description && (
          <p className="mt-1.5 text-[12.2px] leading-[1.35] text-muted line-clamp-2">{item.description}</p>
        )}
        {item.countLabel && (
          <div className="mt-2 flex items-center gap-1.5 text-[11.5px] text-muted">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 9a3 3 0 1 1 6 0c0 2-3 3-3 5"/><circle cx="12" cy="19" r="1" fill="currentColor"/>
            </svg>
            {item.countLabel}
          </div>
        )}
      </div>

      <svg className="shrink-0 text-primary" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </Link>
  );
}

function RecentSessionsSection({ profile }: { profile: ProfileScoreData }) {
  return (
    <section>
      <p className="mb-3 text-base font-black text-foreground">Sessões recentes</p>
      <div className="grid gap-2">
        {(profile.recentCompletedSessionsPreview ?? []).slice(0, 5).map((s, i) => (
          <CognixCard key={i} className="flex items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {s.subcategory}
              </p>
              <p className="text-xs text-muted">{s.discipline}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-sm font-bold text-foreground">
                {Math.round(s.accuracyPercent)}%
              </span>
              <CognixBadge
                tone={s.accuracyPercent >= 70 ? "success" : s.accuracyPercent >= 40 ? "warning" : "danger"}
                className="px-2 py-0.5 text-[10px]"
              >
                {s.correctAnswers}/{s.totalQuestions}
              </CognixBadge>
            </div>
          </CognixCard>
        ))}
      </div>
    </section>
  );
}

function FlameIcon() {
  return (
    <svg className="h-[17px] w-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22c4.2 0 7-2.8 7-6.8 0-2.8-1.6-5.2-4.8-7.3.2 1.8-.5 3.2-1.8 4.1.1-3.4-1.6-6.5-4.6-9C8 6.2 6.1 8.2 4.8 10.2A8.5 8.5 0 0 0 3 15.1C3 19.2 6.2 22 12 22Z" />
      <path d="M10.2 18.7c-1.4-1.2-1.2-3 .6-5.3.3 1.6 1.1 2.6 2.4 3.1.4-.9.4-1.9 0-3 2 1.4 3 3 2.8 4.7-.3 2-2 3.3-4.2 3.3-1.1 0-2.2-.3-3.1-.9" />
    </svg>
  );
}
