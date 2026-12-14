"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchTrails } from "@/src/modules/trail/model/trail-api";
import { blockOf, roundsDone } from "@/src/modules/trail/model/trail-layout";
import {
  TRAIL_CHECKPOINT_PASS_MARK,
  TRAIL_CHECKPOINT_SIZE,
  type TrailCheckpoint,
  type TrailDetail,
  type TrailLanguage,
  type TrailSummary,
  type TrailUnit,
} from "@/src/modules/trail/model/trail-types";
import { Button, LoadingBlock, ProgressBar } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

/** "Agora não" and the like: a quiet full-width text button under the primary one (_secondary). */
function SecondaryButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full items-center justify-center rounded-[14px] text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
    >
      {children}
    </button>
  );
}

/** Unit details: progress and the action to start/continue the next round (showTrailUnitSheet). */
export function TrailUnitSheet({
  trail,
  unit,
  onStart,
  onClose,
}: {
  trail: TrailDetail;
  unit: TrailUnit;
  onStart: () => void;
  onClose: () => void;
}) {
  const remainingRounds = Math.min(Math.max(unit.rounds - roundsDone(unit), 0), unit.rounds);
  const progress = unit.total === 0 ? 0 : (unit.answered / unit.total) * 100;
  const done = unit.state === "done";
  return (
    <Dialog
      title={
        <>
          <span className="mb-0.5 block text-[13px] font-semibold text-muted">
            Bloco {blockOf(trail, unit)}, unidade {unit.index}
          </span>
          {unit.title}
        </>
      }
      onClose={onClose}
    >
      <ProgressBar value={progress} />
      <p className="mt-2.5 text-[15px] leading-[1.4] text-muted">
        {unit.answered} de {unit.total} questões respondidas
      </p>
      {done ? (
        <>
          <p className="mt-5 text-[15px] leading-[1.4] text-muted">Unidade concluída.</p>
          <Button block className="mt-3" onClick={onClose}>
            Fechar
          </Button>
        </>
      ) : (
        <>
          <p className="mt-5 text-[15px] leading-[1.4] text-muted">
            {remainingRounds === 1 ? "Falta 1 rodada." : `Faltam ${remainingRounds} rodadas.`}
          </p>
          <Button block className="mt-4" onClick={onStart}>
            {unit.answered > 0 ? "Continuar rodada" : "Começar rodada"}
          </Button>
          <SecondaryButton onClick={onClose}>Agora não</SecondaryButton>
        </>
      )}
    </Dialog>
  );
}

/** Checkpoint details (showTrailCheckpointSheet). */
export function TrailCheckpointSheet({
  checkpoint,
  onStart,
  onClose,
}: {
  checkpoint: TrailCheckpoint;
  onStart: () => void;
  onClose: () => void;
}) {
  const passed = checkpoint.state === "passed";
  return (
    <Dialog
      title={checkpoint.title}
      description={`${TRAIL_CHECKPOINT_SIZE} questões das unidades deste bloco`}
      onClose={onClose}
    >
      <p className="font-[family-name:var(--font-reading)] text-[17px] leading-[1.5] text-foreground">
        {passed
          ? `Você já passou. Melhor resultado: ${checkpoint.bestCorrect ?? TRAIL_CHECKPOINT_PASS_MARK} de ${TRAIL_CHECKPOINT_SIZE}.`
          : `Acerte ${TRAIL_CHECKPOINT_PASS_MARK} ou mais para liberar o próximo bloco, mesmo sem terminar as unidades.`}
      </p>
      <Button block className="mt-5" onClick={onStart}>
        {passed ? "Fazer de novo" : "Fazer checkpoint"}
      </Button>
      <SecondaryButton onClick={onClose}>Agora não</SecondaryButton>
    </Dialog>
  );
}

/** Without a plan the picker still lists the four ENEM areas, so the blurred preview can switch area. */
const LOCKED_AREAS: TrailSummary[] = [
  { slug: "natureza", title: "Ciências da Natureza", shortTitle: "Ciências da Natureza" },
  { slug: "humanas", title: "Ciências Humanas", shortTitle: "Ciências Humanas" },
  { slug: "linguagens", title: "Linguagens", shortTitle: "Linguagens" },
  { slug: "matematica", title: "Matemática", shortTitle: "Matemática" },
].map((area) => ({ ...area, unitsTotal: 0, unitsDone: 0, currentUnitTitle: null }));

type AreasLoad = { status: "ready"; areas: TrailSummary[] } | { status: "locked" } | { status: "error" };

/** Area picker (showTrailAreaSheet): "Escolha a trilha", one row per area with its unit progress. */
export function TrailAreaSheet({
  currentSlug,
  onSelect,
  onClose,
}: {
  currentSlug: string;
  onSelect: (slug: string) => void;
  onClose: () => void;
}) {
  const [load, setLoad] = useState<AreasLoad | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchTrails().then(
      (areas) => {
        if (!cancelled) setLoad({ status: "ready", areas });
      },
      (error: unknown) => {
        if (cancelled) return;
        setLoad({ status: error instanceof ApiError && error.isSubscriptionRequired ? "locked" : "error" });
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const locked = load?.status === "locked";
  const areas = load?.status === "ready" ? load.areas : locked ? LOCKED_AREAS : [];

  return (
    <Dialog title="Escolha a trilha" onClose={onClose}>
      {load === null ? (
        <LoadingBlock />
      ) : areas.length === 0 ? (
        <p className="py-4 text-[15px] leading-[1.4] text-muted">Não deu para carregar as trilhas.</p>
      ) : (
        <div className="-mt-2">
          {areas.map((area) => (
            <AreaRow
              key={area.slug}
              area={area}
              locked={locked}
              selected={area.slug === currentSlug}
              onSelect={() => onSelect(area.slug)}
            />
          ))}
        </div>
      )}
    </Dialog>
  );
}

function AreaRow({
  area,
  locked,
  selected,
  onSelect,
}: {
  area: TrailSummary;
  locked: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const progress = area.unitsTotal === 0 ? 0 : (area.unitsDone / area.unitsTotal) * 100;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className="flex w-full items-center gap-3.5 border-b border-surface-high py-3.5 text-left transition hover:bg-surface-low"
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${
          selected ? "bg-highlight text-on-highlight" : "bg-surface-container text-foreground"
        }`}
        aria-hidden
      >
        <AreaIcon slug={area.slug} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold text-foreground">{area.shortTitle}</span>
        <span className="block text-[13px] text-muted">
          {locked ? "Com um plano ativo" : `${area.unitsDone} de ${area.unitsTotal} unidades`}
        </span>
        {!locked && (
          <span className="mt-1.5 block h-1.5 w-[150px] max-w-full overflow-hidden rounded-[3px] bg-surface-high">
            <span className="block h-full bg-foreground" style={{ width: `${progress}%` }} />
          </span>
        )}
      </span>
      {selected && (
        <svg className="shrink-0 text-foreground" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
        </svg>
      )}
    </button>
  );
}

/** trailAreaIcon: science / public / menu_book / functions / gavel / route (outlined Material icons). */
function AreaIcon({ slug }: { slug: string }) {
  const common = {
    className: "shrink-0",
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (slug) {
    case "natureza":
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3" />
          <path d="M7.5 14h9" />
        </svg>
      );
    case "humanas":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case "linguagens":
      return (
        <svg {...common}>
          <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" />
          <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case "matematica":
      return (
        <svg {...common}>
          <path d="M14 4h-2.5a2 2 0 0 0-2 1.7L7.5 19a2 2 0 0 1-2 1.7H4" />
          <path d="M6 10h8M13 13l6 6M19 13l-6 6" />
        </svg>
      );
    case "oab":
      return (
        <svg {...common}>
          <path d="m14 13-8.5 8.5a2.1 2.1 0 0 1-3-3L11 10" />
          <path d="m16 16 6-6M8 8l6-6M9 7l8 8M21 11l-8-8" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="6" cy="19" r="3" />
          <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
          <circle cx="18" cy="5" r="3" />
        </svg>
      );
  }
}

/** Foreign-language choice for the Linguagens trail (showTrailLanguageSheet). */
export function TrailLanguageSheet({
  onSelect,
  onClose,
}: {
  onSelect: (language: TrailLanguage) => void;
  onClose: () => void;
}) {
  const option = (label: string, value: TrailLanguage) => (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className="mt-3 flex h-[52px] w-full items-center justify-center rounded-[14px] border-[1.5px] border-foreground text-[17px] font-semibold text-foreground transition hover:bg-surface-low"
    >
      {label}
    </button>
  );
  return (
    <Dialog
      title="Qual língua estrangeira você vai fazer?"
      description="A mesma que você escolheu na inscrição do ENEM."
      onClose={onClose}
    >
      <div className="-mt-2">
        {option("Inglês", "ingles")}
        {option("Espanhol", "espanhol")}
      </div>
    </Dialog>
  );
}
