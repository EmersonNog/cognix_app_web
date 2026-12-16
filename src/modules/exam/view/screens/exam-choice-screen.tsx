"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { auth } from "@/src/lib/firebase";
import { setCachedStudyExam, useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { saveStudyExam } from "@/src/modules/exam/model/exam-api";
import { EXAM_LABELS, type StudyExam } from "@/src/modules/exam/model/exam-types";
import { ExamOptions } from "@/src/modules/exam/view/components/exam-options";
import { Button, LoadingBlock, MessageBox, PageTitle } from "@/src/shared/view/components/cognix-ui";

/** How long the success message shows before the dashboard opens for the new exam. */
const SAVED_REDIRECT_MS = 1200;

/**
 * Perfil → "Sua prova" (the app's ExamChoiceScreen): switches the exam the
 * app loads. Saving a different one opens the dashboard for it.
 */
export function ExamChoiceScreen() {
  const uid = auth.currentUser?.uid ?? null;
  const check = useStudyExam(uid);

  if (!uid || check === null) return <LoadingBlock label="Carregando…" />;

  return <ExamChoiceForm uid={uid} current={check.exam} />;
}

function ExamChoiceForm({ uid, current }: { uid: string; current: StudyExam | null }) {
  const router = useRouter();
  const [selected, setSelected] = useState<StudyExam | null>(current);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState<StudyExam | null>(null);

  const changed = selected !== null && selected !== current;

  async function save() {
    if (!selected || !changed) return;
    setSaving(true);
    setError(false);
    try {
      await saveStudyExam(selected);
      setCachedStudyExam(uid, selected);
      setSaved(selected);
      setTimeout(() => router.replace("/dashboard"), SAVED_REDIRECT_MS);
    } catch {
      setError(true);
      setSaving(false);
    }
  }

  return (
    <div>
      <Link
        href="/perfil"
        aria-label="Voltar"
        title="Voltar"
        className="-ml-2 mb-4 flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      </Link>

      <PageTitle
        title="Para qual prova você vai estudar?"
        subtitle="Assim o Cognix mostra as questões certas para o seu objetivo."
      />

      <div className="mt-7 grid items-start gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.7fr)]">
        <div className="min-w-0">
          <ExamOptions
            selected={selected}
            onChange={(exam) => {
              setSelected(exam);
              setError(false);
            }}
          />
        </div>

        <aside className="grid gap-3 rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <p className="text-[15px] leading-[1.45] text-muted">
            Você pode trocar a prova quando quiser em Perfil → Sua prova.
          </p>
          {error && <MessageBox type="error">Não foi possível salvar. Tente de novo.</MessageBox>}
          {saved && <MessageBox type="success">Prova salva: {EXAM_LABELS[saved]}. Abrindo o início…</MessageBox>}
          <Button size="md" onClick={save} disabled={!changed || saved !== null} loading={saving}>
            Salvar
          </Button>
        </aside>
      </div>
    </div>
  );
}
