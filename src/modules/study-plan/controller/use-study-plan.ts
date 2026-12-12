"use client";

import { useEffect, useRef, useState } from "react";
import type {
  StudyPlanData,
  StudyPlanInput,
  StudyPlanPriorityOptions,
} from "@/src/modules/study-plan/model/study-plan-types";
import {
  fetchPriorityOptions,
  fetchStudyPlan,
  previewStudyPlan,
  saveStudyPlan,
} from "@/src/modules/study-plan/model/study-plan-api";
import { ApiError } from "@/src/lib/api-client";

const PREVIEW_DEBOUNCE_MS = 180;

export function useStudyPlan() {
  const [data, setData] = useState<StudyPlanData | null>(null);
  const [preview, setPreview] = useState<StudyPlanData | null>(null);
  const [priorityOptions, setPriorityOptions] = useState<StudyPlanPriorityOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const previewTimer = useRef<number | undefined>(undefined);
  const previewToken = useRef(0);

  useEffect(() => {
    let cancelled = false;
    // Without an exam (or if the options call fails) the priority picker stays hidden.
    const options = fetchPriorityOptions().catch(() => null);
    Promise.all([fetchStudyPlan(), options])
      .then(([plan, opts]) => {
        if (cancelled) return;
        setData(plan);
        setPriorityOptions(opts);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.isSubscriptionRequired) setLocked(true);
        else setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => () => window.clearTimeout(previewTimer.current), []);

  function cancelPreview() {
    window.clearTimeout(previewTimer.current);
    previewTimer.current = undefined;
    previewToken.current += 1;
  }

  function retry() {
    setLoading(true);
    setLoadError(false);
    setReloadKey((k) => k + 1);
  }

  /** Debounced: the summary shows what the edited plan would give this week. */
  function requestPreview(input: StudyPlanInput) {
    setSaved(false);
    setSaveError(false);
    cancelPreview();
    const token = previewToken.current;
    previewTimer.current = window.setTimeout(() => {
      previewStudyPlan(input)
        .then((p) => {
          if (token === previewToken.current) setPreview(p);
        })
        .catch(() => {});
    }, PREVIEW_DEBOUNCE_MS);
  }

  /** Back to the saved plan (undo). */
  function clearPreview() {
    cancelPreview();
    setPreview(null);
    setSaved(false);
    setSaveError(false);
  }

  async function save(input: StudyPlanInput) {
    cancelPreview();
    setSaving(true);
    setSaved(false);
    setSaveError(false);
    try {
      const updated = await saveStudyPlan(input);
      setData(updated);
      setPreview(null);
      setSaved(true);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isSubscriptionRequired) setLocked(true);
      else setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  return {
    data,
    /** Saved plan, or the live preview of the draft while editing. */
    displayData: preview ?? data,
    priorityOptions,
    loading,
    saving,
    locked,
    loadError,
    saveError,
    saved,
    retry,
    requestPreview,
    clearPreview,
    save,
  };
}
