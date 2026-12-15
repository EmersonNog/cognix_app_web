"use client";

import { useEffect, useState } from "react";
import { fetchEdital, isEditalTemaDone, saveTemaStudied } from "@/src/modules/study-guide/model/study-guide-api";
import type { Edital } from "@/src/modules/study-guide/model/study-guide-types";

/** Edital state: loading, failed, none for this exam, or loaded. */
export type EditalState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "unavailable" }
  | { kind: "ready"; edital: Edital };

/** Identifies one assunto of the edital. */
export type EditalTemaKey = { discipline: string; subcategory: string; tema: string };

const keyOf = ({ discipline, subcategory, tema }: EditalTemaKey) => `${discipline}\u0000${subcategory}\u0000${tema}`;

/** Same assunto with `studied` set; its `done` and the coverage follow the API's rule. */
function withStudied(edital: Edital, target: EditalTemaKey, studied: boolean): Edital {
  let delta = 0;
  const areas = edital.areas.map((area) => ({
    ...area,
    subjects: area.subjects.map((subject) => ({
      ...subject,
      temas: subject.temas.map((tema) => {
        if (area.discipline !== target.discipline || subject.subcategory !== target.subcategory || tema.tema !== target.tema) {
          return tema;
        }
        const done = isEditalTemaDone({ ...tema, studied });
        delta += Number(done) - Number(tema.done);
        return { ...tema, studied, done };
      }),
    })),
  }));
  const { total } = edital.coverage;
  const done = Math.max(0, Math.min(total, edital.coverage.done + delta));
  return { ...edital, areas, coverage: { done, total, pct: total === 0 ? 0 : Math.round((done * 100) / total) } };
}

/**
 * "Tudo do edital": the exam's checklist and coverage. `toggleStudied` marks
 * "Já estudei" at once and saves it; a failed save goes back.
 */
export function useEdital() {
  const [state, setState] = useState<EditalState>({ kind: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState<ReadonlySet<string>>(new Set());
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchEdital().then(
      (edital) => {
        if (!cancelled) setState(edital ? { kind: "ready", edital } : { kind: "unavailable" });
      },
      () => {
        if (!cancelled) setState({ kind: "error" });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function toggleStudied(target: EditalTemaKey, studied: boolean) {
    const key = keyOf(target);
    if (saving.has(key)) return;
    setSaveError(false);
    setSaving((current) => new Set(current).add(key));
    setState((current) => (current.kind === "ready" ? { kind: "ready", edital: withStudied(current.edital, target, studied) } : current));
    try {
      const saved = await saveTemaStudied(target.discipline, target.subcategory, target.tema, studied);
      if (saved !== studied) {
        setState((current) => (current.kind === "ready" ? { kind: "ready", edital: withStudied(current.edital, target, saved) } : current));
      }
    } catch {
      setSaveError(true);
      setState((current) => (current.kind === "ready" ? { kind: "ready", edital: withStudied(current.edital, target, !studied) } : current));
    } finally {
      setSaving((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }
  }

  return {
    state,
    saveError,
    isSaving: (target: EditalTemaKey) => saving.has(keyOf(target)),
    toggleStudied,
    retry: () => {
      setState({ kind: "loading" });
      setReloadKey((key) => key + 1);
    },
  };
}
