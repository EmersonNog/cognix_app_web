"use client";

import Link from "next/link";
import { useState } from "react";
import { auth } from "@/src/lib/firebase";
import { useEdital, type EditalTemaKey } from "@/src/modules/study-guide/controller/use-edital";
import { useIncidence } from "@/src/modules/study-guide/controller/use-incidence";
import { useStudyMode } from "@/src/modules/study-guide/controller/use-study-mode";
import {
  STUDY_MODES,
  STUDY_MODE_LABELS,
  type EditalTema,
  type IncidenceItem,
  type StudyMode,
} from "@/src/modules/study-guide/model/study-guide-types";
import {
  DEFAULT_ROUND_SIZE,
  ROUND_SIZES,
  randomSessionHref,
  trainingDetailHref,
} from "@/src/modules/training/model/training-routes";
import {
  ButtonLink,
  Chevron,
  ChoiceChips,
  MessageBox,
  ProgressBar,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";

/** Rows of "O que mais cai" shown at first and added by "Ver mais". */
const INCIDENCE_PAGE = 6;

/**
 * Top of Questões (contract "Estudo guiado"): the three study buttons, saved
 * with `PUT /users/study-mode`, then the chosen mode's content. The panel
 * starts compact; clicking a mode opens its content and clicking the active
 * mode again collapses it without clearing the saved preference. The
 * area/subject grid follows.
 */
export function StudyModePanel() {
  const uid = auth.currentUser?.uid ?? null;
  const { mode, saveError, choose } = useStudyMode(uid);
  const [expanded, setExpanded] = useState(false);

  async function onSelect(next: StudyMode) {
    if (next === mode) {
      setExpanded((current) => !current);
      return;
    }
    setExpanded(true);
    const saved = await choose(next);
    if (!saved) setExpanded(false);
  }

  return (
    <section aria-label="Como você quer estudar">
      <StudyModeButtons
        value={mode ?? null}
        expanded={expanded}
        disabled={mode === undefined}
        onChange={(next) => void onSelect(next)}
      />
      {saveError && (
        <div className="mt-3">
          <MessageBox type="error">Não foi possível salvar sua escolha. Tente de novo.</MessageBox>
        </div>
      )}
      {expanded && mode === "mais_cai" && (
        <div className="mt-4 rounded-[16px] border border-border bg-surface p-4">
          <MaisCaiSection />
        </div>
      )}
      {expanded && mode === "edital" && (
        <div className="mt-4 rounded-[16px] border border-border bg-surface p-4">
          <EditalSection />
        </div>
      )}
      {expanded && mode === "aleatorio" && (
        <div className="mt-4 rounded-[16px] border border-border bg-surface p-4">
          <RandomSection />
        </div>
      )}
    </section>
  );
}

/** Desktop-first mode cards; the chosen one is grafite-filled and shows its state. */
function StudyModeButtons({
  value,
  expanded,
  disabled,
  onChange,
}: {
  value: StudyMode | null;
  expanded: boolean;
  disabled: boolean;
  onChange: (mode: StudyMode) => void;
}) {
  return (
    <div role="group" aria-label="Modo de estudo" className="grid gap-2">
      {STUDY_MODES.map((mode) => {
        const selected = mode === value;
        const description =
          mode === "mais_cai"
            ? "Assuntos com maior incidência"
            : mode === "edital"
              ? "Cobertura completa do edital"
              : "Rodada mista da prova inteira";
        return (
          <button
            key={mode}
            type="button"
            aria-pressed={selected}
            aria-expanded={selected ? expanded : undefined}
            disabled={disabled}
            onClick={() => onChange(mode)}
            className={`flex min-h-[62px] items-center gap-3 rounded-[14px] border px-3.5 py-2.5 text-left transition disabled:opacity-45 ${
              selected
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-surface text-foreground hover:bg-surface-low"
            }`}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[15px] ${
                selected ? "bg-background/15" : "bg-surface-container"
              }`}
              aria-hidden
            >
              {mode === "mais_cai" ? "↗" : mode === "edital" ? "☑" : "⇄"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-[14px] font-semibold leading-[1.2]">{STUDY_MODE_LABELS[mode]}</span>
                {selected && (
                  <svg
                    className={`h-4 w-4 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                )}
              </span>
              <span className={`mt-1 block truncate text-[12px] leading-[1.35] ${selected ? "text-background/75" : "text-muted"}`}>
                {description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SectionSpinner() {
  return (
    <div className="flex justify-center py-8 text-foreground">
      <Spinner size={28} />
    </div>
  );
}

function RetryLine({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="grid justify-items-start gap-2 py-4">
      <p className="text-[15px] text-muted">{text}</p>
      <TextAction onClick={onRetry}>Tentar de novo</TextAction>
    </div>
  );
}

/** Thin answered/total track under an assunto (TemaRow's bar). */
function TemaProgress({ answered, total }: { answered: number; total: number }) {
  const progress = total === 0 ? 0 : Math.min(1, answered / total);
  return (
    <span className="mt-1.5 block h-1.5 w-[150px] overflow-hidden rounded-[3px] bg-surface-high" aria-hidden>
      <span className="block h-full bg-foreground" style={{ width: `${progress * 100}%` }} />
    </span>
  );
}

/* ─── O que mais cai ─── */

function MaisCaiSection() {
  const { incidence, retry } = useIncidence();
  const [visible, setVisible] = useState(INCIDENCE_PAGE);

  if (incidence === undefined) return <SectionSpinner />;
  if (incidence === null) return <RetryLine text="Não deu para carregar o que mais cai." onRetry={retry} />;

  const period = incidence.period?.label;
  return (
    <div>
      <p className="text-[14px] leading-[1.45] text-muted">
        {period ? `Assuntos que mais apareceram ${period}.` : "Assuntos que mais aparecem na sua prova."}
      </p>
      {incidence.items.length === 0 ? (
        <p className="text-[15px] text-muted">Ainda não há dados suficientes para a sua prova.</p>
      ) : (
        <>
          <ol>
            {incidence.items.slice(0, visible).map((item, index) => (
              <IncidenceRow key={`${item.discipline}\u0000${item.subcategory}\u0000${item.tema}`} item={item} rank={index + 1} />
            ))}
          </ol>
          {visible < incidence.items.length && (
            <div className="mt-3">
              <TextAction onClick={() => setVisible((count) => count + INCIDENCE_PAGE)}>Ver mais</TextAction>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function IncidenceRow({ item, rank }: { item: IncidenceItem; rank: number }) {
  const share = item.pct !== null ? `${item.pct}% de ${item.subcategory}` : item.subcategory;
  return (
    <li className="border-b border-border last:border-b-0">
      <Link
        href={trainingDetailHref(item.discipline, item.subcategory, [item.tema])}
        className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-surface-low"
      >
        <span className="w-6 shrink-0 text-[14px] font-semibold tabular-nums text-muted">{rank}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold leading-[1.25] text-foreground">{item.tema}</span>
          <span className="mt-0.5 block text-[12px] text-muted">{share}</span>
          <span className="mt-0.5 block text-[12px] tabular-nums text-muted">
            {item.answered} de {item.total} questões respondidas
          </span>
          <TemaProgress answered={item.answered} total={item.total} />
        </span>
        <Chevron />
      </Link>
    </li>
  );
}

/* ─── Tudo do edital ─── */

function EditalSection() {
  const edital = useEdital();
  const { state } = edital;

  if (state.kind === "loading") return <SectionSpinner />;
  if (state.kind === "error") return <RetryLine text="Não deu para carregar o edital." onRetry={edital.retry} />;
  if (state.kind === "unavailable") {
    return (
      <p className="mt-6 text-[15px] text-muted">O edital da sua prova ainda não está disponível aqui. Em breve!</p>
    );
  }

  const { coverage, fonte, areas } = state.edital;
  const singleArea = areas.length === 1;
  return (
    <div>
      <p className="text-[18px] font-semibold text-foreground">Você cobriu {coverage.pct}% do edital</p>
      <ProgressBar value={coverage.pct} className="mt-2.5" />
      <p className="mt-2 text-[13px] tabular-nums text-muted">
        {coverage.done} de {coverage.total} assuntos estudados ou praticados
        {fonte && (
          <>
            {" · "}
            {fonte.url ? (
              <a href={fonte.url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-foreground">
                {fonte.titulo}
              </a>
            ) : (
              fonte.titulo
            )}
          </>
        )}
      </p>

      {edital.saveError && (
        <div className="mt-4">
          <MessageBox type="error">Não foi possível salvar. Tente de novo.</MessageBox>
        </div>
      )}

      <div className="mt-5">
        {areas.map((area) => {
          const temas = area.subjects.flatMap((subject) => subject.temas);
          const done = temas.filter((tema) => tema.done).length;
          return (
            <details key={area.discipline} open={singleArea} className="group border-b border-border last:border-b-0">
              <summary className="flex cursor-pointer list-none items-center gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-foreground">{area.discipline}</span>
                  <span className="mt-0.5 block text-[12px] tabular-nums text-muted">
                    {done} de {temas.length} assuntos
                  </span>
                </span>
                <Chevron className="transition-transform group-open:rotate-90" />
              </summary>
              <div className="pb-4">
                {area.subjects.map((subject) => (
                  <div key={subject.subcategory} className="mt-2">
                    <h3 className="py-2 text-[14px] font-semibold uppercase tracking-[0.06em] text-muted">
                      {subject.subcategory}
                    </h3>
                    <ul>
                      {subject.temas.map((tema) => {
                        const key = { discipline: area.discipline, subcategory: subject.subcategory, tema: tema.tema };
                        return (
                          <EditalTemaRow
                            key={tema.tema}
                            target={key}
                            tema={tema}
                            saving={edital.isSaving(key)}
                            onToggle={() => void edital.toggleStudied(key, !tema.studied)}
                          />
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}

function EditalTemaRow({
  target,
  tema,
  saving,
  onToggle,
}: {
  target: EditalTemaKey;
  tema: EditalTema;
  saving: boolean;
  onToggle: () => void;
}) {
  return (
    <li className="flex items-start gap-3 border-b border-border py-3 last:border-b-0">
      <span
        role="img"
        aria-label={tema.done ? "Coberto" : "Ainda não coberto"}
        className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 ${
          tema.done ? "border-foreground bg-foreground text-background" : "border-surface-high"
        }`}
      >
        {tema.done && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[16px] font-semibold leading-[1.25] text-foreground">{tema.tema}</p>
        {tema.total > 0 && (
          <p className="mt-0.5 text-[13px] tabular-nums text-muted">
            {tema.answered} de {tema.total} questões respondidas
          </p>
        )}
        {tema.conteudos.length > 0 && (
          <p className="mt-1.5 text-[14px] leading-[1.45] text-muted">{tema.conteudos.join(" · ")}</p>
        )}
        {tema.naoCaiu.length > 0 && (
          <div className="mt-2">
            <span className="inline-block rounded-[6px] bg-highlight px-2 py-[3px] text-[11.5px] font-bold text-on-highlight">
              Ainda não caiu nas provas do nosso banco
            </span>
            <p className="mt-1 text-[14px] leading-[1.45] text-muted">{tema.naoCaiu.join(" · ")}</p>
          </div>
        )}
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={tema.studied}
            disabled={saving}
            onClick={onToggle}
            className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[14px] font-semibold transition disabled:opacity-45 ${
              tema.studied
                ? "border-foreground bg-foreground text-background"
                : "border-border text-foreground hover:bg-surface-low"
            }`}
          >
            {tema.studied && (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
            Já estudei
          </button>
          {tema.total > 0 && (
            <Link
              href={trainingDetailHref(target.discipline, target.subcategory, [target.tema])}
              className="inline-flex h-9 items-center rounded-[10px] px-3 text-[14px] font-semibold text-foreground underline-offset-4 transition hover:underline"
            >
              Praticar
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

/* ─── Aleatório ─── */

function RandomSection() {
  const [size, setSize] = useState<number>(DEFAULT_ROUND_SIZE);
  return (
    <div>
      <p className="text-[14px] leading-[1.45] text-muted">
        Questões sorteadas da prova inteira, de todas as matérias. Primeiro as que você ainda não respondeu.
      </p>
      <div className="mb-4 mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] text-muted">Questões por rodada</p>
        <ChoiceChips
          ariaLabel="Questões por rodada"
          options={ROUND_SIZES.map((value) => ({ value, label: String(value) }))}
          value={size}
          onChange={setSize}
        />
      </div>
      <ButtonLink href={randomSessionHref(size)} block className="md:w-auto md:min-w-[280px]">
        Começar rodada aleatória
      </ButtonLink>
    </div>
  );
}
