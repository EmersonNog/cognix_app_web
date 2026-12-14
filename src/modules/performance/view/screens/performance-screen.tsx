"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { auth } from "@/src/lib/firebase";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { useAnalytics, type PerformanceTab } from "@/src/modules/performance/controller/use-analytics";
import { previewAnalytics } from "@/src/modules/performance/model/analytics-preview";
import {
  ANALYTICS_PERIODS,
  analyticsPeriodLabel,
  type AnalyticsData,
  type AnalyticsMonth,
  type AnalyticsPeriod,
} from "@/src/modules/performance/model/analytics-types";
import {
  AutonomyCard,
  AutonomyEvolutionCard,
  HabitsGrid,
  StudyCalendarCard,
} from "@/src/modules/performance/view/components/performance-habits";
import { cx, SectionBand } from "@/src/modules/performance/view/components/performance-parts";
import {
  DifficultyCard,
  SubjectPerformanceCard,
  WeakSkillsCard,
} from "@/src/modules/performance/view/components/performance-subjects";
import {
  DailyGoalCard,
  HeroCard,
  LearningEvolutionCard,
  OverallAccuracyCard,
} from "@/src/modules/performance/view/components/performance-summary";
import { ButtonLink, LoadingBlock, LockIcon, MessageBox, TextAction } from "@/src/shared/view/components/cognix-ui";

const TABS: readonly { value: PerformanceTab; label: string }[] = [
  { value: "summary", label: "Resumo" },
  { value: "subjects", label: "Matérias" },
  { value: "habits", label: "Hábitos" },
];

/** Web twin of the app's "Análise" tab (lib/pages/performance/performance_screen.dart). */
export function PerformanceScreen() {
  const analytics = useAnalytics();
  const { data, locked, loading, period, tab, today } = analytics;

  if (data == null && loading) return <LoadingBlock />;

  if (data == null && !locked) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <p className="text-[15px] text-muted">Não deu para carregar sua análise.</p>
        <TextAction className="mt-3" onClick={analytics.reload}>
          Tentar de novo
        </TextAction>
      </div>
    );
  }

  return (
    <div className="pb-6">
      <header className="flex items-center gap-3">
        <h1 className="min-w-0 flex-1 truncate text-[30px] font-bold tracking-[-0.6px] text-foreground">Análise</h1>
        <PeriodDropdown period={period} onChange={locked ? null : analytics.selectPeriod} />
      </header>
      <div className="flex h-3 items-center">
        {loading && !locked && (
          <div role="progressbar" aria-label="Atualizando análise" className="h-0.5 w-full animate-pulse bg-foreground" />
        )}
      </div>

      {locked || data == null ? (
        <LockedPreview today={today} />
      ) : (
        <PerformanceSections
          data={data}
          tab={tab}
          today={today}
          onTabChange={analytics.selectTab}
          onMonthChange={analytics.selectMonth}
        />
      )}

      {analytics.refreshFailed && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-5 md:bottom-8 md:pl-60">
          <div className="pointer-events-auto w-full max-w-md">
            <MessageBox type="error">Não foi possível atualizar sua análise.</MessageBox>
          </div>
        </div>
      )}
    </div>
  );
}

/** "Últimos 7 dias ▾": opens a menu with the three periods; `onChange` null shows it inert (locked). */
function PeriodDropdown({
  period,
  onChange,
}: {
  period: AnalyticsPeriod;
  onChange: ((period: AnalyticsPeriod) => void) | null;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const face = (
    <>
      <span className="whitespace-nowrap text-[14px] font-semibold text-foreground">{analyticsPeriodLabel(period)}</span>
      <svg className="shrink-0 text-foreground" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M7 10l5 5 5-5z" />
      </svg>
    </>
  );
  const faceClass = "flex h-9 shrink-0 items-center rounded-[8px] border border-surface-high pl-3 pr-1.5";

  if (!onChange) return <div className={faceClass}>{face}</div>;

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        title="Período"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cx(faceClass, "transition hover:bg-surface-low")}
      >
        {face}
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Período"
          className="absolute right-0 top-full z-30 mt-1 min-w-[200px] overflow-hidden rounded-[10px] border border-border bg-surface py-1 shadow-lg"
        >
          {ANALYTICS_PERIODS.map((option) => {
            const selected = option.value === period;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setOpen(false);
                  onChange(option.value);
                }}
                className={cx(
                  "flex h-11 w-full items-center gap-3 px-3 text-left text-[15px] text-foreground transition hover:bg-surface-low",
                  selected ? "font-semibold" : "font-normal",
                )}
              >
                <span className="min-w-0 flex-1">{option.label}</span>
                {selected && (
                  <svg className="shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Resumo / Matérias / Hábitos as underlined text tabs. */
function SectionTabs({ selected, onChange }: { selected: PerformanceTab; onChange: (tab: PerformanceTab) => void }) {
  return (
    <div role="tablist" aria-label="Seções da análise" className="grid grid-cols-3 border-b border-surface-high">
      {TABS.map((tab) => {
        const isSelected = tab.value === selected;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`analise-tab-${tab.value}`}
            aria-selected={isSelected}
            aria-controls="analise-panel"
            onClick={() => onChange(tab.value)}
            className="flex flex-col items-stretch pt-3 transition hover:bg-surface-low"
          >
            <span
              className={cx(
                "text-center text-[15px] transition-colors",
                isSelected ? "font-semibold text-foreground" : "font-medium text-muted",
              )}
            >
              {tab.label}
            </span>
            <span
              aria-hidden
              className={cx("mx-[18px] mt-3 h-0.5 transition-colors duration-200", isSelected ? "bg-foreground" : "bg-transparent")}
            />
          </button>
        );
      })}
    </div>
  );
}

/** Tab bar plus the sections of the selected tab, separated by grey bands. */
function PerformanceSections({
  data,
  tab,
  today,
  onTabChange,
  onMonthChange,
}: {
  data: AnalyticsData;
  tab: PerformanceTab;
  today: Date;
  onTabChange: (tab: PerformanceTab) => void;
  onMonthChange: (month: AnalyticsMonth) => void;
}) {
  const sections =
    tab === "summary"
      ? [
          <HeroCard key="hero" summary={data.summary} period={data.period} />,
          <DailyGoalCard key="goal" goal={data.dailyGoal} />,
          <OverallAccuracyCard key="accuracy" summary={data.summary} />,
          <LearningEvolutionCard key="learning" trend={data.trend} />,
        ]
      : tab === "subjects"
        ? [
            <SubjectPerformanceCard key="subjects" subjects={data.bySubject} />,
            <DifficultyCard key="difficulty" levels={data.byDifficulty} />,
            <WeakSkillsCard key="skills" skills={data.weakSkills} />,
          ]
        : [
            <HabitsGrid key="habits" summary={data.summary} />,
            <AutonomyCard key="autonomy" autonomy={data.autonomy} />,
            <AutonomyEvolutionCard key="autonomy-trend" trend={data.trend} />,
            <StudyCalendarCard key="calendar" calendar={data.calendar} today={today} onMonthChange={onMonthChange} />,
          ];

  return (
    <div>
      <SectionTabs selected={tab} onChange={onTabChange} />
      <div
        key={tab}
        id="analise-panel"
        role="tabpanel"
        aria-labelledby={`analise-tab-${tab}`}
        className="transition duration-200 ease-out starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
      >
        {sections.flatMap((section, index) => (index > 0 ? [<SectionBand key={`band-${index}`} />, section] : [section]))}
      </div>
    </div>
  );
}

/**
 * Locked state (the app's CognixLockedPreview): the Resumo tab with sample
 * data, blurred and inert, under a lock card. Tapping anywhere on it opens
 * the plans, as the card button does.
 */
function LockedPreview({ today }: { today: Date }) {
  const exam = useStudyExam(auth.currentUser?.uid ?? null)?.exam ?? null;
  const preview = previewAnalytics(today, exam);
  return (
    <div className="relative">
      <div aria-hidden inert className="pointer-events-none select-none opacity-50 blur-[5px]">
        <PerformanceSections data={preview} tab="summary" today={today} onTabChange={() => {}} onMonthChange={() => {}} />
      </div>
      <Link href="/assinatura" aria-hidden tabIndex={-1} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center py-4">
        <div className="pointer-events-auto mx-5 min-w-0 max-w-[420px] flex-1 rounded-[20px] border border-surface-high bg-surface p-6 text-center">
          <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-[12px] bg-highlight text-on-highlight">
            <LockIcon size={22} />
          </span>
          <h2 className="mt-4 text-[22px] font-semibold text-foreground">Sua análise completa</h2>
          <p className="mt-2 text-[15px] leading-[1.4] text-muted">
            Acompanhe acertos, tempo, autonomia e onde reforçar, dia a dia.
          </p>
          <ButtonLink href="/assinatura" block className="mt-5">
            Ver planos
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
