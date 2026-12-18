"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import {
  abandonOabMock,
  fetchCurrentOabMock,
  saveOabMockProgress,
  submitOabMock,
  type OabMockProgress,
} from "@/src/modules/oab-mock/model/oab-mock-api";
import type { OabMockExam } from "@/src/modules/oab-mock/model/oab-mock-types";

/** How often the running clock is banked on the server while the exam is open (contract: ~30 s). */
const HEARTBEAT_MS = 30_000;

/** The clock of the open exam: seconds banked on the server plus the time since this page opened it. */
export interface ExamClock {
  baseSeconds: number;
  sinceMs: number;
}

export function clockSecondsAt(clock: ExamClock, nowMs: number): number {
  return clock.baseSeconds + Math.max(0, nowMs - clock.sinceMs) / 1000;
}

/**
 * State of the simulado in progress: loads it from the server (any device),
 * runs the 5-hour clock only while this page is open, saves every mark and
 * "para revisar" right away (the server never sends the answer key), banks
 * the clock every 30 s and on leaving, and delivers by itself when the time
 * runs out (the server does the same at 18 000 s, whichever comes first).
 *
 * Marks show on screen at once; the ones the server has not confirmed stay
 * pending and ride along on the next save, so a dropped connection never
 * loses an answer while the page stays open.
 */
export function useOabMockExam() {
  const [exam, setExam] = useState<OabMockExam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [none, setNone] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [clock, setClock] = useState<ExamClock | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [deliveredId, setDeliveredId] = useState<number | null>(null);
  const [abandoned, setAbandoned] = useState(false);

  // Read by timers and unload handlers, which cannot wait for a render.
  const examRef = useRef<OabMockExam | null>(null);
  const clockRef = useRef<ExamClock | null>(null);
  const pendingAnswers = useRef(new Map<number, string | null>());
  const pendingFlags = useRef(new Map<number, boolean>());
  const saving = useRef<Promise<void> | null>(null);
  /** Delivered, abandoned or gone: nothing else is sent. */
  const closed = useRef(false);
  const requestId = useRef(0);

  const elapsedNow = useCallback(() => {
    const current = clockRef.current;
    return current ? Math.floor(clockSecondsAt(current, Date.now())) : 0;
  }, []);

  const load = useCallback(() => {
    const id = ++requestId.current;
    fetchCurrentOabMock().then(
      (current) => {
        if (id !== requestId.current) return;
        setLoading(false);
        if (!current) {
          closed.current = true;
          setNone(true);
          return;
        }
        if (current.status === "finished") {
          // The 5 hours were over: the server delivered it on this request.
          closed.current = true;
          setDeliveredId(current.id);
          return;
        }
        const started: ExamClock = { baseSeconds: current.exam.elapsedSeconds, sinceMs: Date.now() };
        examRef.current = current.exam;
        clockRef.current = started;
        closed.current = false;
        setExam(current.exam);
        setAnswers(current.exam.answers);
        setFlagged(new Set(current.exam.flagged));
        setClock(started);
        // Resume on the first question still blank, as on paper.
        const firstBlank = current.exam.questions.findIndex((item) => !current.exam.answers[item.question.id]);
        setCurrentIndex(firstBlank >= 0 ? firstBlank : 0);
        setError(null);
        setNone(false);
      },
      (err: unknown) => {
        if (id !== requestId.current) return;
        setError(err);
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    const requests = requestId;
    load();
    return () => {
      requests.current++;
    };
  }, [load]);

  /** What is pending, frozen for one request; `settle` drops what the server confirmed. */
  const takePending = useCallback((): { progress: OabMockProgress; settle: () => void } => {
    const answersSent = new Map(pendingAnswers.current);
    const flagsSent = new Map(pendingFlags.current);
    return {
      progress: {
        answers: Object.fromEntries(answersSent),
        flagged: Object.fromEntries(flagsSent),
        elapsedSeconds: elapsedNow(),
      },
      settle() {
        // A newer mark on the same question made meanwhile stays pending.
        for (const [questionId, value] of answersSent) {
          if (pendingAnswers.current.get(questionId) === value) pendingAnswers.current.delete(questionId);
        }
        for (const [questionId, value] of flagsSent) {
          if (pendingFlags.current.get(questionId) === value) pendingFlags.current.delete(questionId);
        }
      },
    };
  }, [elapsedNow]);

  /** Not in progress any more (delivered or abandoned elsewhere, or gone): reload says which. */
  const handleGone = useCallback(
    (err: unknown): boolean => {
      if (!(err instanceof ApiError) || (err.status !== 404 && err.status !== 409)) return false;
      closed.current = true;
      pendingAnswers.current.clear();
      pendingFlags.current.clear();
      load();
      return true;
    },
    [load],
  );

  /**
   * Sends the pending marks with the clock (only the clock when nothing is
   * pending). One request at a time: a call during another waits for it and
   * then sends what is left.
   */
  const flush = useCallback(async (): Promise<void> => {
    while (saving.current) await saving.current;
    const current = examRef.current;
    if (!current || closed.current) return;
    const { progress, settle } = takePending();
    const run = saveOabMockProgress(current.id, progress).then(
      (saved) => {
        settle();
        setSaveFailed(false);
        if (saved.finished) {
          closed.current = true;
          setDeliveredId(current.id);
        }
      },
      (err: unknown) => {
        if (!handleGone(err)) setSaveFailed(true);
      },
    );
    saving.current = run;
    await run;
    saving.current = null;
  }, [handleGone, takePending]);

  function answer(questionId: number, letter: string) {
    if (submitting || closed.current) return;
    // Tapping the marked letter again erases it, as with a pencil.
    const next = answers[questionId] === letter ? null : letter;
    setAnswers((current) => {
      const copy = { ...current };
      if (next) copy[questionId] = next;
      else delete copy[questionId];
      return copy;
    });
    pendingAnswers.current.set(questionId, next);
    void flush();
  }

  function toggleFlag(questionId: number) {
    if (submitting || closed.current) return;
    const next = !flagged.has(questionId);
    setFlagged((current) => {
      const copy = new Set(current);
      if (next) copy.add(questionId);
      else copy.delete(questionId);
      return copy;
    });
    pendingFlags.current.set(questionId, next);
    void flush();
  }

  const submit = useCallback(async () => {
    while (saving.current) await saving.current;
    const current = examRef.current;
    if (!current || closed.current) return;
    setSubmitting(true);
    setSubmitError(false);
    // The pending marks ride on the delivery itself: it grades what it carries.
    const { progress, settle } = takePending();
    try {
      await submitOabMock(current.id, progress);
      settle();
      closed.current = true;
      setDeliveredId(current.id);
    } catch (err) {
      setSubmitting(false);
      if (!handleGone(err)) setSubmitError(true);
    }
  }, [handleGone, takePending]);

  // Heartbeat: banks the clock (and retries pending marks) while the exam is open.
  useEffect(() => {
    if (!exam) return;
    const id = window.setInterval(() => void flush(), HEARTBEAT_MS);
    function onVisibility() {
      if (document.visibilityState === "hidden") void flush();
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
      // Leaving the page (Pausar, back, another link): bank the clock where it stopped.
      void flush();
    };
  }, [exam, flush]);

  // Time is up: deliver as it is, like the proctor collecting the sheets.
  useEffect(() => {
    if (!exam || !clock) return;
    const left = exam.limitSeconds - clockSecondsAt(clock, Date.now());
    const id = window.setTimeout(() => void submit(), Math.max(0, left * 1000));
    return () => window.clearTimeout(id);
  }, [exam, clock, submit]);

  const blankCount = useMemo(
    () => (exam ? exam.questions.filter((item) => !answers[item.question.id]).length : 0),
    [exam, answers],
  );

  return {
    exam,
    loading,
    none,
    failed: error != null && exam == null,
    /** A simulado other than the free first one, without a subscription. */
    locked: error instanceof ApiError && error.isSubscriptionRequired,
    answers,
    flagged,
    currentIndex,
    clock,
    blankCount,
    saveFailed,
    submitting,
    submitError,
    deliveredId,
    abandoned,
    goTo(index: number) {
      if (!exam) return;
      setCurrentIndex(Math.max(0, Math.min(exam.questions.length - 1, index)));
    },
    answer,
    toggleFlag,
    submit,
    retrySave: () => void flush(),
    /** Banks the clock and the pending marks before leaving with "Pausar"; it stays in progress. */
    pause: flush,
    async abandon(): Promise<boolean> {
      const current = examRef.current;
      if (!current) return false;
      try {
        await abandonOabMock(current.id);
      } catch (err) {
        if (!handleGone(err)) return false;
      }
      closed.current = true;
      pendingAnswers.current.clear();
      pendingFlags.current.clear();
      setAbandoned(true);
      return true;
    },
    reload() {
      setLoading(true);
      setError(null);
      load();
    },
  };
}
