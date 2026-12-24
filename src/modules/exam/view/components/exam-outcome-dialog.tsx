"use client";

import { useState } from "react";
import { EXAM_DATE_HREF, type ExamOutcome } from "@/src/modules/exam/model/exam-types";
import { Button, ButtonLink, MessageBox } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

/**
 * Asked once the result date has come (`ask_outcome`): "Saiu o resultado!
 * Você foi aprovado?". Yes → congratulations; no → support and an invitation
 * to set the next exam date on the plan.
 */
export function ExamOutcomeDialog({
  saving,
  saveError,
  onAnswer,
  onClose,
}: {
  saving: boolean;
  saveError: boolean;
  /** Resolves true once the answer is saved. */
  onAnswer: (outcome: ExamOutcome) => Promise<boolean>;
  onClose: () => void;
}) {
  const [answered, setAnswered] = useState<ExamOutcome | null>(null);

  async function answer(outcome: ExamOutcome) {
    if (await onAnswer(outcome)) setAnswered(outcome);
  }

  if (answered === "aprovado") {
    return (
      <Dialog
        title="Parabéns!"
        description="Estamos aqui para o que vier."
        onClose={onClose}
        footer={
          <Button size="md" onClick={onClose} autoFocus>
            Obrigado
          </Button>
        }
      />
    );
  }

  if (answered === "nao_aprovado") {
    return (
      <Dialog
        title="Faz parte do caminho"
        description="Não foi dessa vez, e tudo bem. Muita gente aprovada passou por isso antes. Quando souber a data da próxima prova, cadastre aqui que a gente segue junto com você."
        onClose={onClose}
        footer={
          <>
            <Button variant="ghost" size="md" onClick={onClose}>
              Agora não
            </Button>
            <ButtonLink href={EXAM_DATE_HREF} size="md">
              Cadastrar próxima data
            </ButtonLink>
          </>
        }
      />
    );
  }

  return (
    <Dialog
      title="Saiu o resultado!"
      description="Você foi aprovado?"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" size="md" disabled={saving} onClick={() => void answer("nao_aprovado")}>
            Não
          </Button>
          <Button size="md" loading={saving} onClick={() => void answer("aprovado")}>
            Sim
          </Button>
        </>
      }
    >
      {saveError && <MessageBox type="error">Não foi possível salvar. Tente de novo.</MessageBox>}
    </Dialog>
  );
}
