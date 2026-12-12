"use client";

import { useTrainingSession } from "@/src/modules/training/controller/use-training-session";
import { AnswerOption, type AnswerOptionState } from "@/src/modules/training/view/components/training-session-answer-option";
import { QuestionContent } from "@/src/modules/training/view/components/training-session-content";
import { SessionHeader } from "@/src/modules/training/view/components/training-session-header";
import { HintToggle } from "@/src/modules/training/view/components/training-session-hint-toggle";
import { SessionResult } from "@/src/modules/training/view/components/training-session-result";
import { Button, ButtonLink, LoadingBlock, MessageBox } from "@/src/shared/view/components/cognix-ui";
import type { AttemptResult } from "@/src/modules/training/model/training-types";

interface Props {
  disciplina: string;
  subcategoria: string;
}

/** Question session (pages/training/session): statement, cartão-resposta alternatives, hint, actions. */
export function TrainingSessionScreen({ disciplina, subcategoria }: Props) {
  const session = useTrainingSession(disciplina, subcategoria);

  if (session.phase === "loading" || session.phase === "restoring") {
    return <LoadingBlock label={session.phase === "restoring" ? "Restaurando simulado…" : undefined} />;
  }

  if (session.phase === "error") {
    return (
      <div className="mx-auto grid max-w-lg gap-4 py-16">
        <MessageBox type="error">{session.errorMsg}</MessageBox>
        <ButtonLink href="/treino" variant="outline" size="md" className="justify-self-start">
          Voltar ao treino
        </ButtonLink>
      </div>
    );
  }

  if (session.phase === "results") {
    return (
      <SessionResult
        disciplina={disciplina}
        subcategoria={subcategoria}
        totalCorrect={session.totalCorrect}
        totalAnswered={session.totalAnswered}
        questions={session.questions}
        results={session.results as Record<number, AttemptResult>}
        onRetry={session.retry}
      />
    );
  }

  const total = session.questions?.length ?? 0;
  const q = session.currentQuestion!;
  const inFeedback = session.phase === "feedback";
  const isSubmitting = session.phase === "submitting";
  const result = session.currentResult;
  const pending = session.pendingLetter;
  // Which letter is "active" on-screen
  const activeLetter = inFeedback ? session.confirmedLetter : pending;
  const isLast = session.currentIndex >= total - 1;
  const caption = [disciplina, subcategoria !== disciplina ? subcategoria : null, q.year ? `Ano ${q.year}` : null]
    .filter(Boolean)
    .join(" · ");
  const tip = q.tip?.trim() ?? "";

  return (
    <div className="mx-auto max-w-2xl">
      <SessionHeader currentIndex={session.currentIndex} total={total} />

      <div className="mt-3">
        <p className="mb-2 truncate text-[13px] text-muted">{caption}</p>
        <QuestionContent content={q.statement} />
        {q.alternativesIntroduction?.trim() && (
          <div className="mt-3">
            <QuestionContent content={q.alternativesIntroduction} emphasis />
          </div>
        )}
      </div>

      <div role="radiogroup" aria-label="Alternativas" className="mt-5 grid gap-2">
        {(q.alternatives ?? []).map((alt) => {
          const selected = activeLetter === alt.letter;
          let state: AnswerOptionState = selected ? "selected" : "default";
          if (inFeedback && result) {
            if (selected && result.is_correct === true) state = "correct";
            else if (selected && result.is_correct === false) state = "wrong";
            else if (result.is_correct === false && alt.letter === result.correct_letter) state = "correct";
          }
          return (
            <AnswerOption
              key={alt.letter}
              letter={alt.letter}
              text={alt.text}
              fileUrl={alt.fileUrl}
              state={state}
              selected={selected}
              locked={inFeedback}
              onSelect={() => session.selectOption(alt.letter)}
            />
          );
        })}
      </div>

      {tip && (
        <div className="mt-3">
          <HintToggle key={q.id} tip={tip} />
        </div>
      )}

      <div className="mt-6 flex gap-3 pb-4">
        {session.currentIndex > 0 && (
          <Button
            variant="outline"
            onClick={session.prev}
            disabled={inFeedback}
            aria-label="Questão anterior"
            title="Questão anterior"
            className="w-[52px] shrink-0 px-0"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </Button>
        )}
        {inFeedback ? (
          <Button block onClick={session.next}>
            {isLast ? "Ver resultado" : "Próxima"}
          </Button>
        ) : (
          <Button block onClick={session.confirm} disabled={!pending} loading={isSubmitting}>
            Responder
          </Button>
        )}
      </div>
    </div>
  );
}
