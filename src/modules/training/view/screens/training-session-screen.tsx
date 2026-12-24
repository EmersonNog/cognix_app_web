"use client";

import { useState } from "react";
import { useTrainingSession } from "@/src/modules/training/controller/use-training-session";
import {
  mixedSessionKind,
  notebookSessionFilter,
  trainingDetailHref,
  type MixedSessionKind,
} from "@/src/modules/training/model/training-routes";
import { errorNotebookHref } from "@/src/modules/error-notebook/model/error-notebook-types";
import { MENTORIA_HREF } from "@/src/modules/mentor/model/mentor-types";
import { useQuestionExplanations } from "@/src/modules/question-explanation/controller/use-question-explanations";
import { QuestionExplanationBlock } from "@/src/modules/question-explanation/view/components/question-explanation";
import type { TrailSessionSource, TrainingSessionMode } from "@/src/modules/training/model/training-types";
import { TRAIL_CHECKPOINT_SIZE } from "@/src/modules/trail/model/trail-types";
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
import { SessionActionBar, SessionTopBar } from "@/src/modules/training/view/components/training-session-action-bar";
import { tutorQuestionHelp } from "@/src/modules/training/model/training-tutor-context";
import { VoiceTutorCall } from "@/src/modules/voice-tutor/view/components/voice-tutor-call";
import { VoiceTutorHelpButton } from "@/src/modules/voice-tutor/view/components/voice-tutor-entry-points";
import type { VoiceTutorQuestionHelp } from "@/src/modules/voice-tutor/model/voice-tutor-types";
import { Button, LoadingBlock, MessageBox } from "@/src/shared/view/components/cognix-ui";
import { LockedContent } from "@/src/shared/view/components/locked-content";

interface Props {
  disciplina: string;
  subcategoria: string;
  mode: TrainingSessionMode;
  roundSize: number;
  temas: string[];
  /** Trail unit or checkpoint; the close button then goes back to the trail. */
  trail: TrailSessionSource | null;
  /** Caderno de erros session: the area of its matéria filter. */
  notebookArea: string | null;
}

const EMPTY_MESSAGES: Record<TrainingSessionMode, string> = {
  full: "Nenhuma questão encontrada para esta disciplina.",
  round: "Você já respondeu todas as questões deste assunto.",
  review: "Nenhum erro para revisar.",
  checkpoint: "Não há questões para este checkpoint agora.",
};

const RESTORED_MESSAGES: Record<TrainingSessionMode, string> = {
  full: "Simulado restaurado. Continue de onde parou.",
  round: "Rodada restaurada. Continue de onde parou.",
  review: "Revisão restaurada. Continue de onde parou.",
  checkpoint: "Checkpoint restaurado. Continue de onde parou.",
};

/** Empty round of a mixed session (the mode's message does not fit them). */
const MIXED_EMPTY_MESSAGES: Record<MixedSessionKind, string> = {
  random: "Não há questões para sortear agora.",
  reviews: "Nenhuma revisão para hoje.",
  notebook: "Nenhuma questão no caderno de erros.",
};

/** Where the close button goes: the screen the session was opened from (the notebook under the same filter). */
function closeHref(
  discipline: string,
  subcategory: string,
  trail: TrailSessionSource | null,
  notebookArea: string | null,
): string {
  if (trail) return "/trilha";
  switch (mixedSessionKind(discipline, subcategory)) {
    case "random":
      return "/treino";
    case "reviews":
      return MENTORIA_HREF;
    case "notebook":
      return errorNotebookHref({ origin: "treino", filter: notebookSessionFilter(subcategory, notebookArea) });
    case null:
      return trainingDetailHref(discipline, subcategory);
  }
}

/** Question session (pages/training/session): statement, cartão-resposta alternatives, hint, actions. */
export function TrainingSessionScreen({ disciplina, subcategoria, mode, roundSize, temas, trail, notebookArea }: Props) {
  const session = useTrainingSession(disciplina, subcategoria, { mode, roundSize, temas, trail, notebookArea });
  // Trail sessions return to the trail (app's _close pops back to TrailTab); mixed ones to where they started.
  const mixed = mixedSessionKind(disciplina, subcategoria);
  const detailHref = closeHref(disciplina, subcategoria, trail, notebookArea);
  const explanations = useQuestionExplanations();
  const [reportOpen, setReportOpen] = useState(false);
  // Question whose report went through: its confirmation shows while it is on screen.
  const [reportedQuestionId, setReportedQuestionId] = useState<number | null>(null);
  // "Pedir ajuda": the call about this question, and whether opening it paused the clock.
  const [tutorHelp, setTutorHelp] = useState<{ help: VoiceTutorQuestionHelp; pausedHere: boolean } | null>(null);

  if (session.phase === "loading") {
    return (
      <div className="mx-auto max-w-2xl">
        <CloseBar href={detailHref} />
        <LoadingBlock label="Restaurando simulado…" />
      </div>
    );
  }

  if (session.phase === "error" || session.phase === "empty") {
    // Full screen (no tab bar): the close button stays the way back.
    if (session.locked) {
      return (
        <div className="mx-auto w-full max-w-2xl">
          <CloseBar href={detailHref} />
          <LockedContent />
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-2xl">
        <CloseBar href={detailHref} />
        <p className="py-16 text-center font-[family-name:var(--font-reading)] text-[15px] text-muted">
          {session.phase === "empty"
            ? mixed
              ? MIXED_EMPTY_MESSAGES[mixed]
              : EMPTY_MESSAGES[session.mode]
            : "Não foi possível carregar as questões."}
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
        levelText={session.levelText}
        onRestart={() => {
          explanations.reset();
          void session.restart();
        }}
        trail={session.trail}
        checkpointReport={
          // The app only reports a full 10-question checkpoint; anything else reads as "not saved".
          session.result.totalQuestions === TRAIL_CHECKPOINT_SIZE ? session.checkpointReport : null
        }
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
  const source = q.source?.trim() ?? "";
  const tip = q.tip?.trim() ?? "";

  return (
    // Column filling the viewport: header pinned on top, content scrolling, actions pinned below.
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <SessionTopBar>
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
      </SessionTopBar>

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

      {/* App's ListView padding: 12 on top, 24 below the last item. */}
      <div className="flex-1 pb-6 pt-3">
        {session.restoredNotice && (
          <div className="mb-3">
            <MessageBox type="success">{RESTORED_MESSAGES[session.mode]}</MessageBox>
          </div>
        )}

        {reportedQuestionId === q.id && (
          <div className="mb-3">
            <MessageBox type="success">Reporte enviado. Obrigado por ajudar a revisar essa questão.</MessageBox>
          </div>
        )}

        {session.levelText && session.currentIndex === 0 && (
          <p className="mb-3 text-[13px] leading-[1.4] text-muted">{session.levelText}</p>
        )}

        {/* Like the app (TrainingSessionQuestionCard): one muted line, the discipline only; a mixed round names each question's matéria. */}
        <p className="mb-2 truncate text-[13px] text-muted">
          {mixed ? [q.discipline, q.subcategory].filter(Boolean).join(" · ") : disciplina}
        </p>
        <QuestionContent content={q.statement} />
        {q.alternativesIntroduction?.trim() && (
          <div className="mt-3">
            <QuestionContent content={q.alternativesIntroduction} emphasis />
          </div>
        )}

        <div role="radiogroup" aria-label="Alternativas" className="mt-4">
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

        {/* training_question_source.dart: discreet credit, 11px muted, 10 above. */}
        {source && <p className="mt-2.5 text-[11px] leading-[1.3] text-muted">Fonte: {source}</p>}

        {tip && (
          <div className="mt-2">
            <HintToggle key={q.id} tip={tip} onOpened={session.markHintOpened} />
          </div>
        )}

        {inFeedback && result && (
          <div className="mt-4">
            <QuestionExplanationBlock
              key={q.id}
              explanations={explanations}
              questionId={q.id}
              selectedLetter={result.selected_letter}
              correctLetter={result.correct_letter ?? null}
            />
          </div>
        )}

        {session.submitFailed && (
          <div className="mt-4">
            <MessageBox type="error">Não foi possível salvar sua resposta. Tente novamente.</MessageBox>
          </div>
        )}
      </div>

      <SessionActionBar variant="session">
        <div className="flex gap-3">
          {session.currentIndex > 0 && (
            <Button
              variant="outline"
              size="icon"
              onClick={session.prev}
              // App: no going back while the answer just sent is on screen.
              disabled={isSubmitting || session.freshFeedback}
              aria-label="Questão anterior"
              title="Questão anterior"
            >
              <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </Button>
          )}
          <VoiceTutorHelpButton
            onClick={() => {
              session.markTutorUsed();
              const pausedHere = !session.clock.paused;
              if (pausedHere) session.togglePause();
              setTutorHelp({
                help: tutorQuestionHelp(q, session.currentIndex + 1, disciplina, session.results[q.id], session.isCorrect[q.id]),
                pausedHere,
              });
            }}
          />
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
      </SessionActionBar>

      {tutorHelp && (
        <VoiceTutorCall
          question={tutorHelp.help}
          onClose={() => {
            // The clock resumes only if the call paused it.
            if (tutorHelp.pausedHere && session.clock.paused) session.togglePause();
            setTutorHelp(null);
          }}
        />
      )}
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
