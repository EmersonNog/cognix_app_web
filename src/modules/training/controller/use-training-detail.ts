"use client";

import { useEffect, useState } from "react";
import {
  fetchQuestionProgress,
  fetchQuestionTemas,
  fetchSubcategories,
} from "@/src/modules/training/model/training-api";
import { readLatestSession, snapshotMode } from "@/src/modules/training/model/session-persistence";
import { DEFAULT_ROUND_SIZE } from "@/src/modules/training/model/training-routes";
import type {
  QuestionProgress,
  QuestionTemaItem,
  RoundSessionMode,
} from "@/src/modules/training/model/training-types";

/** What the round section shows; each part is null when unavailable (app's TrainingRoundOverview). */
export interface TrainingRoundOverview {
  progress: QuestionProgress | null;
  /** Mode of the round/review waiting to be continued, if any. */
  activeMode: RoundSessionMode | null;
  /** Assuntos the numbers refer to: those of the active round, or the chosen ones. */
  chosenTemas: string[];
}

/**
 * Subject page (training_detail_screen.dart): progress of the subcategory,
 * the round/review waiting in the saved session and its assuntos.
 * `ready` waits for the student's exam, which decides the question bank;
 * `initialTemas` are the assuntos chosen before arriving (`?assunto=`).
 */
export function useTrainingDetail(discipline: string, subcategory: string, ready: boolean, initialTemas: string[] = []) {
  const [roundSize, setRoundSize] = useState(DEFAULT_ROUND_SIZE);
  const [request, setRequest] = useState<{ temas: string[]; key: number }>(() => ({ temas: initialTemas, key: 0 }));
  const [loaded, setLoaded] = useState<{
    key: number;
    overview: TrainingRoundOverview;
    temas: QuestionTemaItem[];
  } | null>(null);
  const [counts, setCounts] = useState<{ subject: number; area: number } | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    async function load() {
      // A round in progress decides the assuntos: continuing it must show its numbers.
      const snapshot = await readLatestSession(discipline, subcategory);
      const mode = snapshot && !snapshot.completed ? snapshotMode(snapshot) : "full";
      const activeMode = mode === "full" ? null : mode;
      const chosenTemas = activeMode ? (snapshot?.temas ?? []) : request.temas;
      const temasPromise = fetchQuestionTemas(discipline, subcategory).catch(() => null);
      const progress = await fetchQuestionProgress(discipline, subcategory, chosenTemas).catch(() => null);
      const temas = await temasPromise;
      if (cancelled) return;
      setLoaded((previous) => ({
        key: request.key,
        overview: { progress, activeMode, chosenTemas },
        temas: temas ?? previous?.temas ?? [],
      }));
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [ready, discipline, subcategory, request]);

  // "N questões disponíveis" and "N questões na área".
  useEffect(() => {
    let cancelled = false;
    fetchSubcategories(discipline)
      .then((items) => {
        if (cancelled) return;
        setCounts({
          subject: items.find((item) => item.name === subcategory)?.total ?? 0,
          area: items.reduce((sum, item) => sum + item.total, 0),
        });
      })
      .catch(() => {
        /* the captions stay hidden */
      });
    return () => {
      cancelled = true;
    };
  }, [discipline, subcategory]);

  const overview = loaded?.overview ?? null;

  /** New assuntos (empty = all of the matéria): the numbers reload for them. */
  function chooseTemas(temas: string[]) {
    const current = overview?.chosenTemas ?? request.temas;
    if (temas.length === current.length && temas.every((tema, index) => tema === current[index])) return;
    setRequest((previous) => ({ temas, key: previous.key + 1 }));
  }

  return {
    loading: loaded?.key !== request.key,
    overview,
    chosenTemas: overview?.chosenTemas ?? request.temas,
    temas: loaded?.temas ?? [],
    roundSize,
    setRoundSize,
    chooseTemas,
    subjectTotal: counts?.subject ?? null,
    areaTotal: counts?.area ?? null,
  };
}
