"use client";

import { useEffect, useState } from "react";
import styles from "@/src/modules/writing/view/components/writing-ai-loading-screen.module.css";
import { Spinner } from "@/src/shared/view/components/spinner";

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
 * full-screen wait while the AI grades the essay or reads a photo, cycling through
 * short step lines so the wait reads as progress.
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
  const [activeIndex, setActiveIndex] = useState(0);
  const list = steps.length > 0 ? steps : ["Processando"];
  const activeStep = list[activeIndex % list.length];

  useEffect(() => {
    if (list.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % list.length);
    }, 1450);
    return () => window.clearInterval(timer);
  }, [list.length]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      aria-busy="true"
      className={`fixed inset-0 z-[70] flex items-center justify-center bg-background px-8 ${styles.overlay}`}
    >
      <div className={`flex w-full max-w-md flex-col items-center text-center ${styles.content}`}>
        <Spinner size={36} />
        <h2 className="mt-7 text-[26px] font-semibold leading-[1.15] text-foreground">{title}</h2>
        <p className="mt-2 text-[15px] leading-[1.4] text-muted">{subtitle}</p>
        <p
          key={activeStep}
          className={`mt-7 text-[17px] font-semibold text-foreground ${styles.step}`}
          aria-live="polite"
        >
          {activeStep}
        </p>
        <p className="mt-3 text-[14px] text-muted">Leva alguns segundos.</p>
      </div>
    </div>
  );
}
