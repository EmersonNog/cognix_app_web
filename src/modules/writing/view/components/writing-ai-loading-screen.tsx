"use client";

import { useEffect, useState } from "react";
import styles from "@/src/modules/writing/view/components/writing-ai-loading-screen.module.css";
import { CognixLogo, ProgressBar } from "@/src/shared/view/components/cognix-ui";

export const WRITING_ANALYSIS_STEPS = [
  "Analisando sua redação",
  "Conferindo aderência ao tema",
  "Avaliando repertório e argumentação",
  "Checando proposta de intervenção",
  "Preparando seu diagnóstico",
] as const;

export const WRITING_SCAN_STEPS = [
  "Lendo a foto da redação",
  "IA tentando entender sua letra",
  "Reconstruindo linhas e parágrafos",
  "Separando trechos difíceis",
  "Preparando o texto para revisão",
] as const;

/**
 * Web twin of `_WritingAiLoadingScreen` (lib/pages/writing/editor/widgets/editor_loading.dart):
 * full-screen wait while the AI grades the essay or reads a photo. Styled for the
 * web with an animated answer-sheet preview and a live step list.
 */
export function WritingAiLoadingScreen({
  title,
  subtitle,
  steps,
}: {
  title: string;
  subtitle: string;
  steps: readonly string[];
}) {
  const list = steps.length > 0 ? steps : ["Processando"];
  const lastIndex = list.length - 1;
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = Math.min(activeIndex, lastIndex);
  const activeStep = list[safeIndex];
  const progress = ((safeIndex + 1) / list.length) * 100;
  const scanMode = title.toLowerCase().startsWith("lendo");
  const eyebrow = scanMode ? "Leitura com IA" : "Correção com IA";
  const sheetLabel = scanMode ? "Foto" : "Redação";

  useEffect(() => {
    if (safeIndex >= lastIndex) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((index) => Math.min(index + 1, lastIndex));
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [safeIndex, lastIndex]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      aria-busy="true"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-background px-4 py-6 sm:px-6"
    >
      <div
        className={`w-full max-w-[780px] overflow-hidden rounded-[24px] border border-border bg-surface ${styles.panel}`}
      >
        <div className="grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="flex items-center justify-center border-b border-border bg-surface-low px-6 py-7 md:border-b-0 md:border-r md:py-10">
            <SheetPreview activeIndex={safeIndex} total={list.length} sheetLabel={sheetLabel} />
          </div>

          <div className="flex flex-col justify-center px-6 py-7 sm:px-8 sm:py-9">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-highlight px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-on-highlight">
                {eyebrow}
              </span>
              <span className="text-[12px] font-medium tabular-nums text-muted">
                {Math.min(safeIndex + 1, list.length)} de {list.length}
              </span>
            </div>

            <h2 className="mt-4 text-[28px] font-semibold leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[32px]">
              {title}
            </h2>
            <p className="mt-2 text-[15px] leading-[1.5] text-muted">{subtitle}</p>

            <ol className="mt-6 grid gap-1.5" aria-label="Etapas do processamento">
              {list.map((step, index) => {
                const done = index < safeIndex;
                const active = index === safeIndex;
                return (
                  <li
                    key={step}
                    aria-current={active ? "step" : undefined}
                    className={`flex items-center gap-3 rounded-[12px] border px-3 py-2 text-[14px] transition-colors ${
                      active
                        ? `border-foreground/20 bg-surface-low font-semibold text-foreground ${styles.activeStep}`
                        : done
                          ? "border-transparent text-foreground"
                          : "border-transparent text-muted"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold tabular-nums ${
                        done
                          ? "border-foreground bg-foreground text-background"
                          : active
                            ? "border-highlight bg-highlight text-on-highlight"
                            : "border-border bg-surface text-muted"
                      }`}
                      aria-hidden
                    >
                      {done ? (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span className="min-w-0">{step}</span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6">
              <ProgressBar value={progress} tone="highlight" />
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <p className="text-[13px] text-muted" aria-live="polite">
                  {activeStep}
                </p>
                <p className="shrink-0 text-[12px] text-muted">Leva alguns segundos.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SheetPreview({
  activeIndex,
  total,
  sheetLabel,
}: {
  activeIndex: number;
  total: number;
  sheetLabel: string;
}) {
  return (
    <div className="w-full max-w-[240px]">
      <div className={`rounded-[18px] border border-border bg-surface p-4 ${styles.sheet}`}>
        <div className="flex items-center justify-between gap-3">
          <CognixLogo size={22} />
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{sheetLabel}</span>
        </div>

        <div className="mt-4 grid gap-2.5 border-t border-border pt-4" aria-hidden>
          <span className="block h-2 w-[56%] rounded-full bg-foreground/80" />
          <span className={`block h-2 w-[92%] rounded-full bg-surface-high ${styles.lineOne}`} />
          <span className={`block h-2 w-[84%] rounded-full bg-surface-high ${styles.lineTwo}`} />
          <span className={`block h-2 w-[70%] rounded-full bg-surface-high ${styles.lineThree}`} />
          <span className="flex items-center gap-1.5 pt-0.5">
            <span className={`block h-4 w-[2px] rounded-full bg-foreground ${styles.caret}`} />
            <span className="block h-2 flex-1 rounded-full bg-surface-high" />
          </span>
        </div>

        <div
          className="mt-5 grid gap-2 border-t border-border pt-4"
          style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
          aria-hidden
        >
          {Array.from({ length: total }, (_, index) => {
            const done = index < activeIndex;
            const active = index === activeIndex;
            return (
              <span
                key={index}
                className={`flex h-6 w-full items-center justify-center rounded-full border ${
                  done
                    ? "border-foreground bg-foreground text-background"
                    : active
                      ? `border-highlight bg-highlight text-on-highlight ${styles.ovalActive}`
                      : "border-border bg-surface text-muted"
                }`}
              >
                {done ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : active ? (
                  <span className="block h-1.5 w-1.5 rounded-full bg-on-highlight" />
                ) : null}
              </span>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-center text-[12px] tabular-nums text-muted">
        Etapa {Math.min(activeIndex + 1, total)} de {total}
      </p>
    </div>
  );
}
