"use client";

import { useState } from "react";
import type { QuestionReportReason } from "@/src/modules/training/model/training-types";
import { Button, MessageBox } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

/** Reasons in the app's order and words (trainingQuestionReportReasons). */
const REASONS: { code: QuestionReportReason; label: string; description: string }[] = [
  {
    code: "missing_statement",
    label: "Falta enunciado",
    description: "A pergunta veio vazia, cortada ou sem contexto suficiente.",
  },
  { code: "missing_image", label: "Imagem faltando", description: "A questão depende de uma imagem que não apareceu." },
  {
    code: "broken_image",
    label: "Imagem não carrega",
    description: "Existe uma imagem, mas ela está quebrada ou indisponível.",
  },
  {
    code: "alternatives_issue",
    label: "Alternativas com problema",
    description: "As opções estão repetidas, incompletas ou incoerentes.",
  },
  {
    code: "wrong_answer",
    label: "Gabarito incorreto",
    description: "A resposta marcada como correta parece estar errada.",
  },
  {
    code: "other",
    label: "Outro problema",
    description: "Use quando o problema não se encaixar nas opções acima.",
  },
];

const DETAILS_MAX_LENGTH = 1000;

/**
 * "Reportar questão" sheet (training_question_report_dialog.dart): several
 * reasons, "Outro problema" alone and with a required description. Sends from
 * the sheet itself and stays open on failure so the student can retry.
 */
export function ReportQuestionDialog({
  onSubmit,
  onSent,
  onClose,
}: {
  onSubmit: (reasons: QuestionReportReason[], details: string) => Promise<void>;
  onSent: () => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<QuestionReportReason[]>([]);
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const requiresDetails = selected.includes("other");
  const canSubmit = selected.length > 0 && (!requiresDetails || details.trim().length > 0);

  /** "Outro" is exclusive: picking it clears the rest and vice versa. */
  function toggle(code: QuestionReportReason) {
    setFailed(false);
    setSelected((current) => {
      if (code === "other") return current.includes("other") ? [] : ["other"];
      const rest = current.filter((reason) => reason !== "other");
      return rest.includes(code) ? rest.filter((reason) => reason !== code) : [...rest, code];
    });
  }

  async function submit() {
    if (!canSubmit || sending) return;
    setSending(true);
    setFailed(false);
    try {
      await onSubmit(
        REASONS.filter((reason) => selected.includes(reason.code)).map((reason) => reason.code),
        details,
      );
      onSent();
    } catch {
      setFailed(true);
      setSending(false);
    }
  }

  return (
    <Dialog
      title="Reportar questão"
      description="Marque o que está errado. Pode ser mais de um."
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" size="md" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="md" onClick={() => void submit()} disabled={!canSubmit} loading={sending}>
            Enviar reporte
          </Button>
        </>
      }
    >
      <div className="-mt-2 divide-y divide-border" role="group" aria-label="Problemas da questão">
        {REASONS.map((reason) => {
          const checked = selected.includes(reason.code);
          return (
            <button
              key={reason.code}
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => toggle(reason.code)}
              className="flex w-full items-center gap-4 py-3.5 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold text-foreground">{reason.label}</span>
                <span className="mt-0.5 block text-[14px] leading-[1.3] text-muted">{reason.description}</span>
              </span>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border-[1.5px] transition-colors ${
                  checked ? "border-foreground bg-foreground text-background" : "border-muted"
                }`}
                aria-hidden
              >
                {checked && (
                  <svg className="shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <textarea
        value={details}
        onChange={(event) => {
          setDetails(event.target.value);
          setFailed(false);
        }}
        rows={3}
        maxLength={DETAILS_MAX_LENGTH}
        aria-label="Detalhes do problema"
        placeholder={requiresDetails ? "Descreva o problema (obrigatório)" : "Quer explicar melhor? (opcional)"}
        className="mt-4 block w-full resize-none rounded-[14px] border border-border bg-surface px-4 py-3 text-[16px] leading-[1.4] text-foreground outline-none transition placeholder:text-muted focus:border-foreground focus:shadow-[inset_0_0_0_0.5px_var(--foreground)]"
      />

      {failed && (
        <div className="mt-4">
          <MessageBox type="error">Não foi possível enviar o reporte agora. Tente novamente.</MessageBox>
        </div>
      )}
    </Dialog>
  );
}
