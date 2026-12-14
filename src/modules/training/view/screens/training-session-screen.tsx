"use client";

import { useState } from "react";
import { useTrainingSession } from "@/src/modules/training/controller/use-training-session";
import { trainingDetailHref } from "@/src/modules/training/model/training-routes";
import type { TrainingSessionMode } from "@/src/modules/training/model/training-types";
import { AnswerOption, type AnswerOptionState } from "@/src/modules/training/view/components/training-session-answer-option";
import { QuestionContent } from "@/src/modules/training/view/components/training-session-content";
import {
  SessionCloseLink,
  SessionHeader,
  SessionReportButton,
} from "@/src/modules/training/view/components/training-session-header";
import { HintToggle } from "@/src/modules/training/view/components/training-session-hint-toggle";
import { ReportQuestionDialog } from "@/src/modules/training/view/components/training-session-report-dialog";
import { SessionResult } from "@/src/modules/training/view/components/training-session-result";
import { SessionTimer } from "@/src/modules/training/view/components/training-session-timer";
import { Button, LoadingBlock, MessageBox } from "@/src/shared/view/components/cognix-ui";
import { LockedContent } from "@/src/shared/view/components/locked-content";

interface Props {
  disciplina: string;
  subcategoria: string;
  mode: TrainingSessionMode;
  roundSize: number;
  temas: string[];
}

const EMPTY_MESSAGES: Record<TrainingSessionMode, string> = {
  full: "Nenhuma questão encontrada para esta disciplina.",
  round: "Você já respondeu todas as questões deste assunto.",
  review: "Nenhum erro para revisar.",
};

const RESTORED_MESSAGES: Record<TrainingSessionMode, string> = {
  full: "Simulado restaurado. Continue de onde parou.",
  round: "Rodada restaurada. Continue de onde parou.",
  review: "Revisão restaurada. Continue de onde parou.",
};

/** Question session (pages/training/session): statement, cartão-resposta alternatives, hint, actions. */
export function TrainingSessionScreen({ disciplina, subcategoria, mode, roundSize, temas }: Props) {
  const session = useTrainingSession(disciplina, subcategoria, { mode, roundSize, temas });
  const detailHref = trainingDetailHref(disciplina, subcategoria);
  const [reportOpen, setReportOpen] = useState(false);
  // Question whose report went through: its confirmation shows while it is on screen.
  const [reportedQuestionId, setReportedQuestionId] = useState<number | null>(null);

  if (session.phase === "loading") {
    return (
      <div className="mx-auto max-w-2xl">
        <CloseBar href={detailHref} />
        <LoadingBlock label="Restaurando simulado…" />
      </div>
    );
  }

  if (session.phase === "error" || session.phase === "empty") {
    if (session.locked) return <LockedContent />;
    return (
      <div className="mx-auto max-w-2xl">
        <CloseBar href={detailHref} />
        <p className="py-16 text-center font-[family-name:var(--font-reading)] text-[15px] text-muted">
          {session.phase === "empty" ? EMPTY_MESSAGES[session.mode] : "Não foi possível carregar as questões."}
        </p>
      </div>
    );
  }

  if (session.phase === "results" && session.result) {
    return (
      <SessionResult
        discipline={disciplina}
        subcategory={subcategoria}
        mode={session.mode}
        roundSize={session.roundSize}
        temas={session.temas}
        result={session.result}
        questions={session.questions}
        isCorrect={session.isCorrect}
        results={session.results}
        detailHref={detailHref}
        onRestart={() => void session.restart()}
      />
    );
  }

  const q = session.currentQuestion;
  if (!q) return null;

  const total = session.questions.length;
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
      <SessionHeader
        currentIndex={session.currentIndex}
        total={total}
        closeHref={detailHref}
        actions={
          <>
            <SessionTimer clock={session.clock} disabled={isSubmitting} onToggle={session.togglePause} />
            <SessionReportButton onClick={() => setReportOpen(true)} />
          </>
        }
      />

      {session.restoredNotice && (
        <div className="mt-2">
          <MessageBox type="success">{RESTORED_MESSAGES[session.mode]}</MessageBox>
        </div>
      )}

      {reportedQuestionId === q.id && (
        <div className="mt-2">
          <MessageBox type="success">Reporte enviado. Obrigado por ajudar a revisar essa questão.</MessageBox>
        </div>
      )}

      {reportOpen && (
        <ReportQuestionDialog
          onSubmit={session.reportCurrentQuestion}
          onSent={() => {
            setReportOpen(false);
            setReportedQuestionId(q.id);
          }}
          onClose={() => setReportOpen(false)}
        />
      )}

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
              locked={inFeedback || isSubmitting}
              onSelect={() => session.selectOption(alt.letter)}
            />
          );
        })}
      </div>

      {tip && (
        <div className="mt-3">
          <HintToggle key={q.id} tip={tip} onOpened={session.markHintOpened} />
        </div>
      )}

      {session.submitFailed && (
        <div className="mt-4">
          <MessageBox type="error">Não foi possível salvar sua resposta. Tente novamente.</MessageBox>
        </div>
      )}

      <div className="mt-6 flex gap-3 pb-4">
        {session.currentIndex > 0 && (
          <Button
            variant="outline"
            size="icon"
            onClick={session.prev}
            disabled={isSubmitting}
            aria-label="Questão anterior"
            title="Questão anterior"
          >
            <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </Button>
        )}
        {/* Kit buttons never shrink: the wrapper takes the space left by the back button. */}
        <div className="min-w-0 flex-1">
          {inFeedback ? (
            <Button block onClick={session.next}>
              {isLast ? "Ver resultado" : "Próxima"}
            </Button>
          ) : (
            <Button block onClick={() => void session.confirm()} disabled={!pending} loading={isSubmitting}>
              Responder
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Close button alone, over loading and message states (app's _withCloseBar). */
function CloseBar({ href }: { href: string }) {
  return (
    <div className="flex h-[52px] items-center">
      <SessionCloseLink href={href} />
    </div>
  );
}
