"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import {
  fetchErrorNotebookQuestion,
  markNotebookQuestionMastered,
  unmarkNotebookQuestionMastered,
} from "@/src/modules/error-notebook/model/error-notebook-api";
import type { ErrorNotebookQuestion } from "@/src/modules/error-notebook/model/error-notebook-types";

/**
 * One notebook question: loads it, then "Já aprendi" takes it out of the
 * notebook and "Desfazer" puts it back. The question stays on screen after
 * marking it, so the student can undo.
 */
export function useErrorNotebookQuestion(questionId: number) {
  const [data, setData] = useState<ErrorNotebookQuestion | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [mastered, setMastered] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const requestId = useRef(0);

  const request = useCallback(() => {
    const id = ++requestId.current;
    fetchErrorNotebookQuestion(questionId).then(
      (result) => {
        if (id !== requestId.current) return;
        setData(result);
        setError(null);
        setLoading(false);
      },
      (err: unknown) => {
        if (id !== requestId.current) return;
        setError(err);
        setLoading(false);
      },
    );
  }, [questionId]);

  useEffect(() => {
    const requests = requestId;
    request();
    return () => {
      requests.current++;
    };
  }, [request]);

  async function setMasteredOnServer(next: boolean) {
    if (saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await (next ? markNotebookQuestionMastered(questionId) : unmarkNotebookQuestionMastered(questionId));
      setMastered(next);
      // Back in the notebook, the review may have a new due day: show the server's.
      if (!next) request();
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return {
    data,
    loading,
    locked: error instanceof ApiError && error.isSubscriptionRequired,
    /** 404: already learned or answered right since then. */
    notInNotebook: error instanceof ApiError && error.status === 404,
    failed: error != null && data == null,
    mastered,
    saving,
    saveFailed,
    markMastered: () => setMasteredOnServer(true),
    undoMastered: () => setMasteredOnServer(false),
    reload() {
      setLoading(true);
      setError(null);
      request();
    },
  };
}
