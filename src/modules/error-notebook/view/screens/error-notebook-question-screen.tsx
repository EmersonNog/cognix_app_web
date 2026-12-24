"use client";

import { BackLink } from "@/src/modules/account/view/components/back-link";
import { useErrorNotebookQuestion } from "@/src/modules/error-notebook/controller/use-error-notebook-question";
import {
  errorNotebookHref,
  nextReviewLabel,
  wrongAtLabel,
  type ErrorNotebookView,
} from "@/src/modules/error-notebook/model/error-notebook-types";
import { useQuestionExplanations } from "@/src/modules/question-explanation/controller/use-question-explanations";
import { QuestionExplanationBlock } from "@/src/modules/question-explanation/view/components/question-explanation";
import { AnswerOption, type AnswerOptionState } from "@/src/modules/training/view/components/training-session-answer-option";
import { QuestionContent } from "@/src/modules/training/view/components/training-session-content";
import { HintToggle } from "@/src/modules/training/view/components/training-session-hint-toggle";
import { Button, ButtonLink, LoadingBlock, MessageBox, Notice, TextAction } from "@/src/shared/view/components/cognix-ui";
import { LockedContent } from "@/src/shared/view/components/locked-content";

/**
 * One question of the Caderno de erros: the statement, the student's wrong
 * letter and the correct one on the same cartão-resposta as the session's
 * feedback, the hint when there is one, "Entender a questão" and "Já aprendi"
 * (with undo).
 */
export function ErrorNotebookQuestionScreen({ questionId, view }: { questionId: number; view: ErrorNotebookView }) {
  const entry = useErrorNotebookQuestion(questionId);
  const explanations = useQuestionExplanations();
  const listHref = errorNotebookHref(view);

  if (entry.loading) {
    return (
      <div>
        <BackLink href={listHref} />
        <LoadingBlock label="Abrindo a questão…" />
      </div>
    );
  }
  if (entry.locked) {
    return (
      <div>
        <BackLink href={listHref} />
        <LockedContent />
      </div>
    );
  }
  if (entry.notInNotebook) {
    return (
      <div className="max-w-2xl">
        <BackLink href={listHref} />
        <Notice
          title="Esta questão saiu do caderno"
          body="Você já marcou como aprendida ou acertou a questão depois do erro."
          action={
            <ButtonLink href={listHref} size="md">
              Voltar ao caderno
            </ButtonLink>
          }
        />
      </div>
    );
  }
  if (entry.failed || !entry.data) {
    return (
      <div>
        <BackLink href={listHref} />
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para abrir a questão.</p>
          <TextAction onClick={entry.reload}>Tentar de novo</TextAction>
        </div>
      </div>
    );
  }

  const { question, selectedLetter, correctLetter, wrongAt, nextReview } = entry.data;
  const subject = [question.discipline, question.subcategory].filter(Boolean).join(" · ");
  const details = [wrongAt ? wrongAtLabel(wrongAt) : null, nextReview && !entry.mastered ? nextReviewLabel(nextReview) : null].filter(
    Boolean,
  );
  const tip = question.tip?.trim() ?? "";
  const source = question.source?.trim() ?? "";

  return (
    <div className="max-w-2xl pb-6">
      <BackLink href={listHref} />
      {subject && <p className="mb-1 truncate text-[13px] text-muted">{subject}</p>}
      {details.length > 0 && <p className="mb-4 text-[13px] text-muted">{details.join(" · ")}</p>}

      <QuestionContent content={question.statement} />
      {question.alternativesIntroduction?.trim() && (
        <div className="mt-3">
          <QuestionContent content={question.alternativesIntroduction} emphasis />
        </div>
      )}

      {/* The session's feedback look: the wrong pick in red pen, the right one marked. */}
      <div role="radiogroup" aria-label="Alternativas" className="mt-4">
        {question.alternatives.map((alt) => {
          const state: AnswerOptionState =
            alt.letter === correctLetter ? "correct" : alt.letter === selectedLetter ? "wrong" : "default";
          return (
            <AnswerOption
              key={alt.letter}
              letter={alt.letter}
              text={alt.text}
              fileUrl={alt.fileUrl}
              state={state}
              selected={alt.letter === selectedLetter}
              locked
              onSelect={() => {}}
            />
          );
        })}
      </div>

      {source && <p className="mt-2.5 text-[11px] leading-[1.3] text-muted">Fonte: {source}</p>}
      {tip && (
        <div className="mt-2">
          <HintToggle tip={tip} />
        </div>
      )}
      <div className="mt-4">
        <QuestionExplanationBlock
          explanations={explanations}
          questionId={questionId}
          selectedLetter={selectedLetter || null}
          correctLetter={correctLetter || null}
        />
      </div>

      <div className="mt-8 border-t border-border pt-6">
        {entry.mastered ? (
          <div className="grid gap-3">
            <MessageBox type="success">Marcada como aprendida. Ela saiu do caderno e das revisões.</MessageBox>
            <div className="flex flex-wrap items-center gap-3">
              <ButtonLink href={listHref} size="md">
                Voltar ao caderno
              </ButtonLink>
              <Button variant="ghost" size="md" loading={entry.saving} onClick={() => void entry.undoMastered()}>
                Desfazer
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <p className="text-[15px] leading-[1.45] text-muted">
              Já entendeu onde errou? Marque como aprendida para tirar a questão do caderno e das revisões.
            </p>
            <div>
              <Button size="md" loading={entry.saving} onClick={() => void entry.markMastered()}>
                Já aprendi
              </Button>
            </div>
          </div>
        )}
        {entry.saveFailed && (
          <div className="mt-3">
            <MessageBox type="error">Não deu para salvar agora. Tente de novo.</MessageBox>
          </div>
        )}
      </div>
    </div>
  );
}
