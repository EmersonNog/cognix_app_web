"use client";

import { useState } from "react";
import { difficultyLabel, formatPercent, plural, skillLabel } from "@/src/modules/performance/model/analytics-format";
import type {
  AnalyticsDifficultyStat,
  AnalyticsSkillErrors,
  AnalyticsSubjectStat,
} from "@/src/modules/performance/model/analytics-types";
import { HorizontalBarChart } from "@/src/modules/performance/view/components/performance-charts";
import {
  accuracyTone,
  Bar,
  BarsIcon,
  BookIcon,
  BulbIcon,
  cx,
  EmptyNote,
  ExpandIcon,
  LegendDot,
  Panel,
  TONE_BG,
  TONE_TEXT,
  type Tone,
} from "@/src/modules/performance/view/components/performance-parts";

const COLLAPSED_COUNT = 5;

/**
 * Accuracy per subject, colored by how it's going (the app's
 * _SubjectPerformanceCard). Weakest first by default; shows five until
 * expanded; tapping a row reveals its counts.
 */
export function SubjectPerformanceCard({ subjects }: { subjects: AnalyticsSubjectStat[] }) {
  const [weakestFirst, setWeakestFirst] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [openSubject, setOpenSubject] = useState<string | null>(null);

  const sorted = [...subjects].sort((a, b) =>
    weakestFirst ? a.accuracyPercent - b.accuracyPercent : b.accuracyPercent - a.accuracyPercent,
  );
  const visible = showAll ? sorted : sorted.slice(0, COLLAPSED_COUNT);
  const hidden = sorted.length - visible.length;
  // One-discipline exams (OAB: every subject is "OAB") get no repeated line under each name.
  const showDiscipline = new Set(subjects.map((subject) => subject.discipline)).size > 1;

  return (
    <Panel title="Desempenho por assunto" subtitle="Toque num assunto para ver quantas você acertou.">
      {subjects.length === 0 ? (
        <EmptyNote icon={<BookIcon />}>
          Responda pelo menos 3 questões de um assunto para ver seu desempenho por disciplina.
        </EmptyNote>
      ) : (
        <div>
          <div role="radiogroup" aria-label="Ordenar assuntos" className="flex flex-wrap gap-2">
            <SortChip label="Precisa de reforço" selected={weakestFirst} onClick={() => setWeakestFirst(true)} />
            <SortChip label="Pontos fortes" selected={!weakestFirst} onClick={() => setWeakestFirst(false)} />
          </div>
          <ul className="mt-3.5">
            {visible.map((subject) => (
              <SubjectRow
                key={`${subject.discipline}|${subject.subject}`}
                subject={subject}
                showDiscipline={showDiscipline}
                open={openSubject === subject.subject}
                onToggle={() => setOpenSubject(openSubject === subject.subject ? null : subject.subject)}
              />
            ))}
          </ul>
          {(hidden > 0 || (showAll && sorted.length > COLLAPSED_COUNT)) && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll(!showAll)}
                aria-expanded={showAll}
                className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-[14px] font-semibold text-foreground transition hover:bg-surface-low"
              >
                <ExpandIcon open={showAll} size={24} />
                {showAll ? "Mostrar menos" : `Ver todos (${hidden} a mais)`}
              </button>
            </div>
          )}
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
            <LegendDot tone="success" label="Bom (70%+)" />
            <LegendDot tone="warning" label="Atenção (50–69%)" />
            <LegendDot tone="danger" label="Reforço necessário" />
          </div>
        </div>
      )}
    </Panel>
  );
}

function SubjectRow({
  subject,
  showDiscipline,
  open,
  onToggle,
}: {
  subject: AnalyticsSubjectStat;
  showDiscipline: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const tone = accuracyTone(subject.accuracyPercent);
  const wrong = subject.answered - subject.correct;
  const discipline =
    showDiscipline && subject.discipline !== "" && subject.discipline !== subject.subject ? subject.discipline : null;

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={`${subject.subject}: ${formatPercent(subject.accuracyPercent)} de acertos`}
        className="block w-full rounded-[12px] py-[7px] text-left transition hover:bg-surface-low"
      >
        <span className="flex items-end gap-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold text-foreground">{subject.subject}</span>
            {discipline && <span className="block truncate text-[12px] text-muted">{discipline}</span>}
          </span>
          <span className="flex shrink-0 items-center">
            <span className={cx("text-[15px] font-bold tabular-nums", TONE_TEXT[tone])}>
              {formatPercent(subject.accuracyPercent)}
            </span>
            <span className="text-muted">
              <ExpandIcon open={open} />
            </span>
          </span>
        </span>
        <span className="mt-1.5 block">
          <Bar fraction={subject.accuracyPercent / 100} tone={tone} />
        </span>
        {open && (
          <span className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <MiniCount tone="success" text={plural(subject.correct, "acerto", "acertos")} />
            <MiniCount tone="danger" text={plural(wrong, "erro", "erros")} />
            <span className="text-[13px] text-muted">em {plural(subject.answered, "questão", "questões")}</span>
          </span>
        )}
      </button>
    </li>
  );
}

function MiniCount({ tone, text }: { tone: Tone; text: string }) {
  return (
    <span className="inline-flex items-center gap-[5px]">
      <span aria-hidden className={cx("h-[9px] w-[9px] shrink-0 rounded-full", TONE_BG[tone])} />
      <span className="text-[13px] font-semibold text-foreground">{text}</span>
    </span>
  );
}

/** Pill sort chip of the app (_SortChip): outlined, ink border and soft fill when selected. */
function SortChip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cx(
        "relative rounded-full border px-3 py-[7px] text-[13px] transition after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-['']",
        selected
          ? "border-foreground bg-surface-container font-bold text-foreground"
          : "border-surface-high font-medium text-muted hover:bg-surface-low",
      )}
    >
      {label}
    </button>
  );
}

/** Accuracy on easy, medium and hard questions. */
export function DifficultyCard({ levels }: { levels: AnalyticsDifficultyStat[] }) {
  const hasData = levels.some((level) => level.answered > 0);
  return (
    <Panel title="Desempenho por dificuldade" subtitle="Quanto você acerta em questões fáceis, médias e difíceis.">
      {hasData ? (
        <ul>
          {levels.map((level) => (
            <li key={level.level} className="mb-3.5">
              <div className="flex items-baseline gap-3">
                <span className="min-w-0 flex-1 text-[15px] font-semibold text-foreground">
                  {difficultyLabel(level.level)}
                </span>
                <span className="shrink-0 text-right text-[13px] tabular-nums text-muted">
                  {level.accuracyPercent == null
                    ? "Sem questões ainda"
                    : `${formatPercent(level.accuracyPercent)} de acertos · ${level.correct}/${level.answered}`}
                </span>
              </div>
              <div className="mt-1.5">
                <Bar
                  fraction={(level.accuracyPercent ?? 0) / 100}
                  tone={level.accuracyPercent == null ? "track" : accuracyTone(level.accuracyPercent)}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote icon={<BarsIcon />}>
          Ainda sem dados: as questões que você responder aparecerão aqui por nível de dificuldade.
        </EmptyNote>
      )}
    </Panel>
  );
}

/** Where mistakes concentrate, by skill. */
export function WeakSkillsCard({ skills }: { skills: AnalyticsSkillErrors[] }) {
  const maxErrors = skills.reduce((max, skill) => Math.max(max, skill.errors), 0);
  return (
    <Panel title="Principais dificuldades identificadas" subtitle="Erros por tipo de habilidade que a questão exige.">
      {skills.length === 0 ? (
        <EmptyNote icon={<BulbIcon />}>
          Nenhuma dificuldade identificada ainda. Seus erros aparecerão aqui agrupados por habilidade.
        </EmptyNote>
      ) : (
        <HorizontalBarChart
          rows={skills.map((skill) => ({ label: skillLabel(skill.skill), value: skill.errors }))}
          maxValue={maxErrors}
        />
      )}
    </Panel>
  );
}
