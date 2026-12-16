"use client";

import { useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { analyzeWritingDraft, checkWritingOutline } from "@/src/modules/writing/model/writing-api";
import {
  buildWritingChecklist,
  composeWritingFinalText,
  formatMissingSections,
  missingWritingSections,
  normalizeDraftField,
  pendingWritingChecklist,
  writingParagraphCount,
  writingWordCount,
  type WritingChecklistItem,
  type WritingDraft,
  type WritingFeedback,
  type WritingTheme,
} from "@/src/modules/writing/model/writing-types";

export interface WritingEditorController {
  thesis: string;
  repertoire: string;
  argumentOne: string;
  argumentTwo: string;
  intervention: string;
  finalText: string;
  setThesis: (value: string) => void;
  setRepertoire: (value: string) => void;
  setArgumentOne: (value: string) => void;
  setArgumentTwo: (value: string) => void;
  setIntervention: (value: string) => void;
  setFinalText: (value: string) => void;
  composeFromOutline: () => Promise<void>;
  draft: WritingDraft;
  checklist: WritingChecklistItem[];
  checklistStatus: "pending" | "checking" | "checked" | "fallback";
  checklistError: string | null;
  wordCount: number;
  paragraphCount: number;
  missingSections: string[];
  hasEnoughText: boolean;
  canAnalyze: boolean;
  analysisHint: string | null;
  analyzing: boolean;
  error: string | null;
  requiresSubscription: boolean;
  feedback: WritingFeedback | null;
  analyze: () => Promise<void>;
  clearError: () => void;
  applyImageText: (value: string) => void;
}

function normalize(value: string) {
  return normalizeDraftField(value);
}

function draftEqual(a: WritingDraft, b: WritingDraft): boolean {
  return (
    normalize(a.thesis) === normalize(b.thesis) &&
    normalize(a.repertoire) === normalize(b.repertoire) &&
    normalize(a.argumentOne) === normalize(b.argumentOne) &&
    normalize(a.argumentTwo) === normalize(b.argumentTwo) &&
    normalize(a.intervention) === normalize(b.intervention) &&
    normalize(a.finalText) === normalize(b.finalText)
  );
}

export function useWritingEditor(theme: WritingTheme, initialDraft: WritingDraft | null): WritingEditorController {
  const [thesis, setThesis] = useState(initialDraft?.thesis ?? "");
  const [repertoire, setRepertoire] = useState(initialDraft?.repertoire ?? "");
  const [argumentOne, setArgumentOne] = useState(initialDraft?.argumentOne ?? "");
  const [argumentTwo, setArgumentTwo] = useState(initialDraft?.argumentTwo ?? "");
  const [intervention, setIntervention] = useState(initialDraft?.intervention ?? "");
  const [finalText, setFinalText] = useState(initialDraft?.finalText ?? "");
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requiresSubscription, setRequiresSubscription] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [remoteChecklist, setRemoteChecklist] = useState<WritingChecklistItem[] | null>(null);
  const [checklistStatus, setChecklistStatus] = useState<"pending" | "checking" | "checked" | "fallback">("pending");
  const [checklistError, setChecklistError] = useState<string | null>(null);
  const checkRequestId = useRef(0);

  const draft: WritingDraft = {
    theme,
    thesis,
    repertoire,
    argumentOne,
    argumentTwo,
    intervention,
    finalText,
    submissionId: initialDraft?.submissionId ?? null,
  };

  const localChecklist = buildWritingChecklist(draft);
  const checklist =
    checklistStatus === "checked" || checklistStatus === "fallback"
      ? (remoteChecklist ?? localChecklist)
      : pendingWritingChecklist();
  const wordCount = writingWordCount(finalText);
  const paragraphCount = writingParagraphCount(finalText);
  const missingSections = missingWritingSections(draft);
  const hasEnoughText = finalText.trim().length >= 80;
  const hasMeaningfulChanges = initialDraft === null ? true : !draftEqual(draft, initialDraft);
  const canAnalyze = missingSections.length === 0 && hasMeaningfulChanges && hasEnoughText && !analyzing;

  let analysisHint: string | null = null;
  if (!hasEnoughText) {
    analysisHint = "Escreva um texto maior para liberar a correção.";
  } else if (missingSections.length > 0) {
    analysisHint = `Preencha ${formatMissingSections(missingSections)} para liberar a correção.`;
  } else if (!hasMeaningfulChanges) {
    analysisHint = "Mude o texto antes de pedir uma nova correção.";
  }

  function invalidateCheck() {
    checkRequestId.current += 1;
    setRemoteChecklist(null);
    setChecklistError(null);
    setChecklistStatus("pending");
  }

  function updateOutline(setter: (value: string) => void, value: string) {
    setter(value);
    setFinalText((current) => (current.length > 0 ? "" : current));
    invalidateCheck();
  }

  async function composeFromOutline() {
    const composed = composeWritingFinalText(draft);
    setFinalText(composed);
    const requestId = checkRequestId.current + 1;
    checkRequestId.current = requestId;
    setChecklistError(null);
    setChecklistStatus("checking");
    try {
      const items = await checkWritingOutline({ ...draft, finalText: composed });
      if (checkRequestId.current !== requestId) return;
      setRemoteChecklist(items);
      setChecklistStatus("checked");
    } catch (err: unknown) {
      if (checkRequestId.current !== requestId) return;
      setRemoteChecklist(buildWritingChecklist({ ...draft, finalText: composed }));
      setChecklistStatus("fallback");
      setChecklistError(
        err instanceof ApiError && err.isSubscriptionRequired
          ? "O checklist com IA está disponível com um plano ativo. Foi usada a verificação automática."
          : "Não foi possível avaliar com a IA agora. Foi usada a verificação automática.",
      );
    }
  }

  function applyImageText(value: string) {
    setFinalText(value.trim());
    setError(null);
    invalidateCheck();
  }

  async function analyze() {
    if (analyzing || !canAnalyze) return;
    setAnalyzing(true);
    setError(null);
    setRequiresSubscription(false);
    try {
      const result = await analyzeWritingDraft(draft);
      setFeedback(result);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isSubscriptionRequired) {
        setRequiresSubscription(true);
      } else if (err instanceof ApiError) {
        setError(err.userMessage ?? "Não foi possível corrigir sua redação agora.");
      } else if (err instanceof DOMException && err.name === "TimeoutError") {
        setError("A correção demorou demais para responder. Tente novamente.");
      } else {
        setError("Não foi possível corrigir sua redação agora.");
      }
    } finally {
      setAnalyzing(false);
    }
  }

  return {
    thesis,
    repertoire,
    argumentOne,
    argumentTwo,
    intervention,
    finalText,
    setThesis: (value) => updateOutline(setThesis, value),
    setRepertoire: (value) => updateOutline(setRepertoire, value),
    setArgumentOne: (value) => updateOutline(setArgumentOne, value),
    setArgumentTwo: (value) => updateOutline(setArgumentTwo, value),
    setIntervention: (value) => updateOutline(setIntervention, value),
    setFinalText,
    composeFromOutline,
    draft,
    checklist,
    checklistStatus,
    checklistError,
    wordCount,
    paragraphCount,
    missingSections,
    hasEnoughText,
    canAnalyze,
    analysisHint,
    analyzing,
    error,
    requiresSubscription,
    feedback,
    analyze,
    clearError: () => setError(null),
    applyImageText,
  };
}
