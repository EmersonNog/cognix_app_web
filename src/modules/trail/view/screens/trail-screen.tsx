"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTrail } from "@/src/modules/trail/controller/use-trail";
import { saveTrailLanguage } from "@/src/modules/trail/model/trail-api";
import {
  areaLabel,
  blockOf,
  computeTrailLayout,
  currentUnit,
  type TrailLayout,
  type TrailNode,
} from "@/src/modules/trail/model/trail-layout";
import { sampleTrail } from "@/src/modules/trail/model/trail-sample";
import type { TrailCheckpoint, TrailDetail, TrailLanguage, TrailUnit } from "@/src/modules/trail/model/trail-types";
import { TrailPathView } from "@/src/modules/trail/view/components/trail-path";
import {
  TrailAreaSheet,
  TrailCheckpointSheet,
  TrailLanguageSheet,
  TrailUnitSheet,
} from "@/src/modules/trail/view/components/trail-sheets";
import { trailSessionHref } from "@/src/modules/training/model/training-routes";
import { LoadingBlock } from "@/src/shared/view/components/cognix-ui";
import { LockedPreview } from "@/src/shared/view/components/locked-preview";
import { useElementWidth } from "@/src/shared/view/hooks/use-element-width";

/** How long a message (the app's snackbar) stays on screen. */
const TOAST_MS = 3500;

type Sheet =
  | { kind: "unit"; unit: TrailUnit }
  | { kind: "checkpoint"; checkpoint: TrailCheckpoint }
  | { kind: "area" }
  | { kind: "language"; unit: TrailUnit };

/** Duolingo-inspired trail (app's TrailTab): one area at a time, unit rounds as ovals, checkpoints as trophies. */
export function TrailScreen() {
  const router = useRouter();
  const trailState = useTrail();
  const { trail, slug } = trailState;
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  function showToast(text: string) {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text });
    toastTimer.current = window.setTimeout(() => setToast(null), TOAST_MS);
  }

  function openUnitSession(current: TrailDetail, unit: TrailUnit) {
    router.push(
      trailSessionHref({
        discipline: current.title,
        subcategory: unit.title,
        source: { kind: "unit", slug: current.slug, unitId: unit.id },
      }),
    );
  }

  function startUnit(current: TrailDetail, unit: TrailUnit) {
    if (unit.isLanguageUnit && current.language === null) {
      setSheet({ kind: "language", unit });
      return;
    }
    setSheet(null);
    openUnitSession(current, unit);
  }

  function startCheckpoint(current: TrailDetail, checkpoint: TrailCheckpoint) {
    const label = `${checkpoint.title}, ${current.shortTitle}`;
    setSheet(null);
    router.push(
      trailSessionHref({
        discipline: current.title,
        subcategory: label,
        source: { kind: "checkpoint", slug: current.slug, checkpointId: checkpoint.id },
      }),
    );
  }

  async function chooseLanguage(current: TrailDetail, unit: TrailUnit, language: TrailLanguage) {
    setSheet(null);
    try {
      await saveTrailLanguage(language);
    } catch {
      showToast("Não foi possível salvar a língua agora. Tente de novo.");
      return;
    }
    openUnitSession(current, unit);
  }

  function onNodeTap(current: TrailDetail, node: TrailNode) {
    if (node.state === "locked") {
      showToast(
        node.item.type === "checkpoint"
          ? "Termine as unidades do bloco para liberar este checkpoint."
          : "Termine a unidade anterior ou passe no checkpoint para liberar.",
      );
      return;
    }
    setSheet(node.item.type === "unit" ? { kind: "unit", unit: node.item } : { kind: "checkpoint", checkpoint: node.item });
  }

  const topBarLabel = trail?.shortTitle.split(" ").at(-1) ?? (slug ? areaLabel(slug) : "Trilha");

  return (
    <div className="mx-auto w-full max-w-[1180px]">
      {/* Top bar and banner stay put while the path scrolls, as in the app. */}
      <div data-trail-header className="sticky top-0 z-20 -mt-2 bg-background pt-2">
        <TopBar
          areaLabel={topBarLabel}
          onAreaTap={trailState.canPickArea ? () => setSheet({ kind: "area" }) : null}
          stats={trailState.stats}
        />
        {trail && (
          <UnitBanner
            trail={trail}
            onGuideTap={() => {
              const unit = currentUnit(trail);
              if (unit) setSheet({ kind: "unit", unit });
            }}
          />
        )}
      </div>

      {trailState.loading ? (
        <LoadingBlock />
      ) : trailState.locked ? (
        <LockedTrail slug={slug ?? "natureza"} />
      ) : trail ? (
        <TrailBody key={`${trail.slug}`} trail={trail} onNodeTap={(node) => onNodeTap(trail, node)} />
      ) : (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para carregar a trilha.</p>
          <button
            type="button"
            onClick={trailState.reload}
            className="mt-3 inline-flex min-h-11 items-center rounded-[10px] px-3 text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
          >
            Tentar de novo
          </button>
        </div>
      )}

      {toast && (
        <div
          key={toast.id}
          role="status"
          className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-[14px] bg-foreground px-4 py-3 text-[15px] leading-[1.4] text-background shadow-lg md:bottom-8 md:left-[calc(15rem+1rem)] md:right-8 md:mx-0 md:ml-auto"
        >
          {toast.text}
        </div>
      )}

      {sheet?.kind === "unit" && trail && (
        <TrailUnitSheet
          trail={trail}
          unit={sheet.unit}
          onStart={() => startUnit(trail, sheet.unit)}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.kind === "checkpoint" && trail && (
        <TrailCheckpointSheet
          checkpoint={sheet.checkpoint}
          onStart={() => startCheckpoint(trail, sheet.checkpoint)}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.kind === "language" && trail && (
        <TrailLanguageSheet
          onSelect={(language) => void chooseLanguage(trail, sheet.unit, language)}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.kind === "area" && slug && (
        <TrailAreaSheet
          currentSlug={slug}
          onSelect={(next) => {
            setSheet(null);
            trailState.selectSlug(next);
          }}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}

/** What the student sees of the path: below the sticky top bar and banner, above the phone tab bar. */
function visibleArea(): { top: number; bottom: number } {
  const header = document.querySelector<HTMLElement>("[data-trail-header]");
  const tabBar = document.querySelector<HTMLElement>("[data-tab-bar]");
  return {
    top: header ? header.getBoundingClientRect().bottom : 0,
    // The tab bar is hidden on wide screens (display: none has no boxes).
    bottom: tabBar && tabBar.getClientRects().length > 0 ? tabBar.getBoundingClientRect().top : window.innerHeight,
  };
}

/** Scroll position that puts `y` (inside `path`) at 40% of the visible area, as the app does. */
function scrollTargetFor(path: HTMLElement, y: number): number {
  const area = visibleArea();
  const target = window.scrollY + path.getBoundingClientRect().top + y - (area.top + (area.bottom - area.top) * 0.4);
  return Math.max(0, target);
}

/**
 * The path, scrolled so the current round sits at 40% of the visible area on
 * first show, with the "Ir para a rodada atual" button while it is off screen.
 */
function TrailBody({ trail, onNodeTap }: { trail: TrailDetail; onNodeTap: (node: TrailNode) => void }) {
  const { ref, width } = useElementWidth();
  const layout = width > 0 ? computeTrailLayout(trail, width) : null;
  const currentY = layout?.currentNodeY ?? null;
  const scrolled = useRef(false);
  const [jump, setJump] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || currentY === null) return;

    function update() {
      if (!element || currentY === null) return;
      const y = element.getBoundingClientRect().top + currentY;
      const area = visibleArea();
      setJump(y < area.top + 40 ? "up" : y > area.bottom - 40 ? "down" : null);
    }

    if (!scrolled.current) {
      scrolled.current = true;
      window.scrollTo({ top: scrollTargetFor(element, currentY) });
    }
    const frame = window.requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ref, currentY]);

  function jumpToCurrent() {
    const element = ref.current;
    if (!element || currentY === null) return;
    window.scrollTo({ top: scrollTargetFor(element, currentY), behavior: "smooth" });
  }

  return (
    <div ref={ref}>
      {layout && <TrailPathView layout={layout} onNodeTap={onNodeTap} />}
      {jump && <JumpButton up={jump === "up"} onTap={jumpToCurrent} />}
    </div>
  );
}

/** Locked state: the real banner and path fed with a sample trail, blurred under the lock card. */
function LockedTrail({ slug }: { slug: string }) {
  const sample = sampleTrail(slug);
  const { ref, width } = useElementWidth();
  const layout: TrailLayout | null = width > 0 ? computeTrailLayout(sample, width) : null;
  return (
    <LockedPreview title="Sua trilha" body="Unidades em ordem, do básico ao avançado, com um plano ativo.">
      <div ref={ref} className="max-h-[70svh] overflow-hidden">
        <UnitBanner trail={sample} onGuideTap={() => {}} />
        {layout && <TrailPathView layout={layout} />}
      </div>
    </LockedPreview>
  );
}

/** Area chip, "Modos" chip, streak and coins (_TopBar). */
function TopBar({
  areaLabel: label,
  onAreaTap,
  stats,
}: {
  areaLabel: string;
  onAreaTap: (() => void) | null;
  stats: { streakDays: number; coins: number } | null;
}) {
  const coins = stats?.coins ?? 0;
  const coinsLabel = Number.isInteger(coins) ? coins.toFixed(0) : coins.toFixed(1).replace(".", ",");
  const streak = stats?.streakDays ?? 0;
  return (
    <div className="flex items-center gap-1.5 pb-2.5 pt-2 sm:gap-3">
      {onAreaTap ? (
        <button type="button" onClick={onAreaTap} className={CHIP_CLASS} aria-haspopup="dialog">
          {label}
          <svg className="-mr-1 ml-1 shrink-0 text-muted" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
          </svg>
        </button>
      ) : (
        <span className={CHIP_CLASS}>{label}</span>
      )}
      {/* The app opens TrainingModesScreen; on the web the free training hub is /treino. */}
      {/* Narrow phones show the icon only (the name stays for screen readers), so streak and coins fit. */}
      <Link href="/treino" className={CHIP_CLASS} title="Modos">
        <svg className="shrink-0 min-[390px]:mr-1.5" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
        </svg>
        <span className="max-[389px]:sr-only">Modos</span>
      </Link>
      <span className="min-w-0 flex-1" />
      <span className="flex shrink-0 items-center gap-0.5 text-[16px] font-bold tabular-nums text-foreground" title={`${streak} dias seguidos`}>
        <span className="sr-only">{streak} dias seguidos</span>
        <svg className="shrink-0 text-[#FF7A1A]" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z" />
        </svg>
        <span aria-hidden>{streak}</span>
      </span>
      <span className="ml-2 flex shrink-0 items-center gap-[3px] text-[16px] font-bold tabular-nums text-foreground min-[390px]:ml-3" title={`${coinsLabel} moedas`}>
        <span className="sr-only">{coinsLabel} moedas</span>
        <svg className="shrink-0 text-[#E8B100]" width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.91s4.18 1.39 4.18 3.91c-.01 1.83-1.38 2.83-3.12 3.16z" />
        </svg>
        <span aria-hidden>{coinsLabel}</span>
      </span>
    </div>
  );
}

const CHIP_CLASS =
  "inline-flex h-10 shrink-0 items-center rounded-[14px] border-[1.5px] border-surface-high px-3 text-[15px] font-semibold text-foreground transition hover:bg-surface-low";

/** Lime card with the current unit and its details button (_UnitBanner). */
function UnitBanner({ trail, onGuideTap }: { trail: TrailDetail; onGuideTap: () => void }) {
  const unit = currentUnit(trail);
  const units = trail.items.filter((item): item is TrailUnit => item.type === "unit");
  const done = units.length > 0 && units.every((item) => item.state === "done");
  const kicker = unit ? `Bloco ${blockOf(trail, unit)}, unidade ${unit.index}` : done ? "Parabéns" : trail.shortTitle;
  const title = unit?.title ?? (done ? "Trilha concluída" : "Escolha um checkpoint");
  return (
    <div className="pb-1">
      <div className="flex items-stretch rounded-[18px] border-b-4 border-[#93BE00] bg-highlight text-on-highlight dark:border-[#7FA300]">
        <div className="min-w-0 flex-1 px-4 py-3">
          <p className="text-[13px] font-semibold opacity-70">{kicker}</p>
          <p className="mt-0.5 line-clamp-2 text-[20px] font-bold leading-[1.15]">{title}</p>
        </div>
        {unit && (
          <button
            type="button"
            onClick={onGuideTap}
            aria-label="Detalhes da unidade"
            title="Detalhes da unidade"
            className="flex w-[58px] shrink-0 items-center justify-center rounded-r-[18px] border-l-[1.5px] border-on-highlight/20 transition hover:bg-black/5"
          >
            {/* Icons.menu_book_outlined */}
            <svg className="shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z" />
              <path d="M17.5 10.5c.88 0 1.73.09 2.5.26V9.24c-.79-.15-1.64-.24-2.5-.24-1.7 0-3.24.29-4.5.83v1.66c1.13-.64 2.7-.99 4.5-.99zM13 12.49v1.66c1.13-.64 2.7-.99 4.5-.99.88 0 1.73.09 2.5.26V11.9c-.79-.15-1.64-.24-2.5-.24-1.7 0-3.24.3-4.5.83zM17.5 14.33c-1.7 0-3.24.29-4.5.83v1.66c1.13-.64 2.7-.99 4.5-.99.88 0 1.73.09 2.5.26v-1.52c-.79-.16-1.64-.24-2.5-.24z" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

/** Square button back to the current round (_JumpButton), above the phone tab bar. */
function JumpButton({ up, onTap }: { up: boolean; onTap: () => void }) {
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label="Ir para a rodada atual"
      title="Ir para a rodada atual"
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-30 flex h-12 w-12 items-center justify-center rounded-[14px] border-[1.5px] border-surface-high bg-surface text-foreground transition hover:bg-surface-low md:bottom-8 md:right-8 dark:bg-surface-container"
    >
      <ArrowIcon up={up} />
    </button>
  );
}

function ArrowIcon({ up }: { up: boolean }): ReactNode {
  return (
    <svg className="shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d={up ? "M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z" : "M20 12l-1.41-1.41L13 16.17V4h-2v12.17l-5.58-5.59L4 12l8 8 8-8z"} />
    </svg>
  );
}
