"use client";

import { useState } from "react";
import type { QuestionTemaItem } from "@/src/modules/training/model/training-types";
import { Button } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

/**
 * "Assunto" row of a matéria (training_detail_tema_picker.dart): shows the
 * sole assunto as read-only, or opens the multi-assunto list. Disabled while
 * a round of other assuntos is in progress.
 */
export function TemaPicker({
  temas,
  chosen,
  locked,
  onChange,
  subcategory,
  sortByPct,
}: {
  temas: QuestionTemaItem[];
  /** Empty = all assuntos. */
  chosen: string[];
  locked: boolean;
  onChange: (temas: string[]) => void;
  /** Matéria name, for "26% das questões de Química". */
  subcategory: string;
  /** Study mode "O que mais cai": most frequent assuntos first. */
  sortByPct: boolean;
}) {
  const [open, setOpen] = useState(false);
  const singleTema = temas.length === 1 ? temas[0] : null;
  const questionCount = temas.filter((t) => chosen.includes(t.name)).reduce((sum, t) => sum + t.total, 0);
  const title = singleTema?.name ?? (chosen.length === 0 ? "Todos os assuntos" : chosen.length === 1 ? chosen[0] : `${chosen.length} assuntos`);
  const chosenPct = chosen.length === 1 ? temas.find((t) => t.name === chosen[0])?.pct ?? null : null;
  const caption = singleTema
    ? `${singleTema.total} questões · único assunto disponível`
    : locked
      ? "Termine a rodada em andamento para trocar"
      : chosen.length === 0
        ? "Toque para escolher um ou mais assuntos"
        : [
            chosen.length > 1 ? chosen.join(" · ") : null,
            [chosenPct !== null ? `${chosenPct}% das questões de ${subcategory}` : null, `${questionCount} questões`]
              .filter(Boolean)
              .join(" · "),
          ]
            .filter(Boolean)
            .join("\n");

  return (
    <>
      <button
        type="button"
        disabled={locked || singleTema !== null}
        onClick={() => setOpen(true)}
        aria-label={singleTema ? `Assunto único: ${singleTema.name}, ${singleTema.total} questões` : `Assuntos: ${chosen.length === 0 ? "todos os assuntos" : chosen.join(", ")}`}
        className="flex w-full items-center gap-3 rounded-[14px] bg-surface-container py-3 pl-4 pr-3 text-left transition enabled:hover:brightness-[0.98] disabled:cursor-not-allowed"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-muted">Assunto</span>
          <span className="mt-0.5 block text-[17px] font-semibold leading-[1.25] text-foreground">{title}</span>
          <span className="mt-0.5 line-clamp-3 block whitespace-pre-line text-[13px] leading-[1.35] text-muted">
            {caption}
          </span>
        </span>
        {!locked && singleTema === null && (
          <svg className="shrink-0 text-foreground" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <polyline points="6 9 12 15 18 9" />
          </svg>
        )}
      </button>
      {open && (
        <TemaDialog
          temas={sortByPct ? [...temas].sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1)) : temas}
          subcategory={subcategory}
          selected={chosen}
          onClose={() => setOpen(false)}
          onConfirm={(choice) => {
            setOpen(false);
            onChange(choice);
          }}
        />
      )}
    </>
  );
}

/**
 * Assunto list with the student's progress in each (showTrainingTemaSheet).
 * "Todos os assuntos" stands alone: picking it clears the others.
 */
function TemaDialog({
  temas,
  subcategory,
  selected,
  onClose,
  onConfirm,
}: {
  temas: QuestionTemaItem[];
  subcategory: string;
  selected: string[];
  onClose: () => void;
  onConfirm: (temas: string[]) => void;
}) {
  const [chosen, setChosen] = useState<string[]>(selected);
  const total = temas.reduce((sum, t) => sum + t.total, 0);
  const answered = temas.reduce((sum, t) => sum + t.answered, 0);
  const count = temas.filter((t) => chosen.includes(t.name)).reduce((sum, t) => sum + t.total, 0);

  function toggle(name: string) {
    setChosen((current) => (current.includes(name) ? current.filter((t) => t !== name) : [...current, name]));
  }

  return (
    <Dialog
      title="Escolha os assuntos"
      description="Marque um ou mais assuntos para estudar juntos."
      onClose={onClose}
      size="lg"
      footer={
        <Button
          block
          // Sheet order, so the label and the request are stable.
          onClick={() => onConfirm(temas.filter((t) => chosen.includes(t.name)).map((t) => t.name))}
        >
          {chosen.length === 0
            ? "Estudar todos os assuntos"
            : `Estudar ${chosen.length} ${chosen.length === 1 ? "assunto" : "assuntos"} (${count} questões)`}
        </Button>
      }
    >
      <div role="group" aria-label="Assuntos">
        <TemaRow
          title="Todos os assuntos"
          total={total}
          answered={answered}
          selected={chosen.length === 0}
          onToggle={() => setChosen([])}
        />
        {temas.map((tema) => (
          <TemaRow
            key={tema.name}
            title={tema.name}
            total={tema.total}
            answered={tema.answered}
            share={tema.pct !== null ? `${tema.pct}% das questões de ${subcategory}` : undefined}
            selected={chosen.includes(tema.name)}
            onToggle={() => toggle(tema.name)}
          />
        ))}
      </div>
    </Dialog>
  );
}

function TemaRow({
  title,
  total,
  answered,
  share,
  selected,
  onToggle,
}: {
  title: string;
  total: number;
  answered: number;
  /** "26% das questões de Química", when known. */
  share?: string;
  selected: boolean;
  onToggle: () => void;
}) {
  const progress = total === 0 ? 0 : Math.min(1, answered / total);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      aria-label={`${title}, ${share ? `${share}, ` : ""}${answered} de ${total} questões respondidas`}
      onClick={onToggle}
      className="flex w-full items-center gap-3 border-b border-border py-3.5 text-left transition last:border-b-0 hover:bg-surface-low"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold leading-[1.25] text-foreground">{title}</span>
        {share && <span className="mt-0.5 block text-[13px] font-semibold text-foreground">{share}</span>}
        <span className="mt-0.5 block text-[13px] tabular-nums text-muted">
          {answered} de {total} questões respondidas
        </span>
        <span className="mt-1.5 block h-1.5 w-[150px] overflow-hidden rounded-[3px] bg-surface-high" aria-hidden>
          <span className="block h-full bg-foreground" style={{ width: `${progress * 100}%` }} />
        </span>
      </span>
      <span
        aria-hidden
        className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[7px] border-2 transition-colors ${
          selected ? "border-foreground bg-foreground text-background" : "border-surface-high"
        }`}
      >
        {selected && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </span>
    </button>
  );
}
