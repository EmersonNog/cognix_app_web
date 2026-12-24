"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useQuestionProgress } from "@/src/modules/training/controller/use-question-progress";
import type { CheckpointReport } from "@/src/modules/training/controller/use-training-session";
import {
  NOTEBOOK_ALL_SUBCATEGORY,
  NOTEBOOK_DISCIPLINE,
  REVIEWS_SUBCATEGORY,
  mixedSessionKind,
} from "@/src/modules/training/model/training-routes";
import { SessionActionBar, SessionTopBar } from "@/src/modules/training/view/components/training-session-action-bar";
import { AnswerBubble } from "@/src/modules/training/view/components/training-session-answer-bubble";
import { isImageUrl } from "@/src/modules/training/view/components/training-session-content";
import { GabaritoDialog } from "@/src/modules/training/view/components/training-session-gabarito-dialog";
import { SessionCloseLink } from "@/src/modules/training/view/components/training-session-header";
import { useTrailUnitDone } from "@/src/modules/trail/controller/use-trail-unit-done";
import { TRAIL_CHECKPOINT_PASS_MARK, TRAIL_CHECKPOINT_SIZE } from "@/src/modules/trail/model/trail-types";
import { Button, ButtonLink, SectionTitle } from "@/src/shared/view/components/cognix-ui";
import { InlineMarkdown } from "@/src/shared/view/components/inline-markdown";
import { tutorRoundQuestion } from "@/src/modules/training/model/training-tutor-context";
import { VoiceTutorCall } from "@/src/modules/voice-tutor/view/components/voice-tutor-call";
import { VoiceTutorResultComment } from "@/src/modules/voice-tutor/view/components/voice-tutor-entry-points";
import type {
  AttemptResult,
  CompletedSessionResult,
  QuestionItem,
  TrailSessionSource,
  TrainingSessionMode,
} from "@/src/modules/training/model/training-types";

/** Up to this many questions the answer sheet fits on screen; longer ones get a strip. */
const INLINE_GABARITO_LIMIT = 20;

/** First text lines of a statement, without image URLs (empty for image-only statements). */
function statementPreview(statement: string): string {
  return statement
    .split(/\r?\n/)
    .filter((line) => !isImageUrl(line.trim()))
    .join(" ")
    .trim();
}

/** `m:ss`, or `h:mm:ss` from one hour up (trainingResultsFormatElapsed). */
function formatElapsed(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${Math.floor(seconds / 60)}:${rest}`;
}

/** "3 acertos, 1 erro, 2 em branco". */
function countsLabel(outcomes: (boolean | null)[]): string {
  const correct = outcomes.filter((outcome) => outcome === true).length;
  const wrong = outcomes.filter((outcome) => outcome === false).length;
  const blank = outcomes.length - correct - wrong;
  return [
    `${correct} ${correct === 1 ? "acerto" : "acertos"}`,
    `${wrong} ${wrong === 1 ? "erro" : "erros"}`,
    ...(blank > 0 ? [`${blank} em branco`] : []),
  ].join(", ");
}

/** The line under the score: what kind of session this was. */
function sessionTitle(discipline: string, subcategory: string, mode: TrainingSessionMode): string {
  switch (mixedSessionKind(discipline, subcategory)) {
    case "random":
      return "Rodada aleatória";
    case "reviews":
      return REVIEWS_SUBCATEGORY;
    case "notebook":
      return subcategory === NOTEBOOK_ALL_SUBCATEGORY ? NOTEBOOK_DISCIPLINE : `${NOTEBOOK_DISCIPLINE}: ${subcategory}`;
    case null:
      break;
  }
  if (!subcategory.trim() || subcategory === discipline) return discipline;
  if (mode === "round") return `Rodada de ${subcategory}`;
  if (mode === "review") return `Revisão de ${subcategory}`;
  if (mode === "checkpoint") return subcategory;
  return `Simulado de ${subcategory}`;
}

/** Flat result view (training_results_screen.dart): big score, gabarito, time, next step. */
export function SessionResult({
  discipline,
  subcategory,
  mode,
  roundSize,
  temas,
  result,
  questions,
  isCorrect,
  results,
  levelText,
  detailHref,
  onRestart,
  trail,
  checkpointReport,
}: {
  discipline: string;
  subcategory: string;
  mode: TrainingSessionMode;
  roundSize: number;
  temas: string[];
  result: CompletedSessionResult;
  /** Empty when only the summary was saved (finished elsewhere): no gabarito then. */
  questions: QuestionItem[];
  isCorrect: Record<number, boolean | null>;
  results: Record<number, AttemptResult>;
  /** How the round was fitted to the student's level; null when it was not or is unknown. */
  levelText: string | null;
  detailHref: string;
  onRestart: () => void;
  /** Trail sessions go back to the trail instead of offering subject rounds. */
  trail: TrailSessionSource | null;
  /** Checkpoint score as recorded by the API: undefined while sending, null when not saved. */
  checkpointReport: CheckpointReport;
}) {
  const [gabaritoOpen, setGabaritoOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const outcomes = questions.map((question) => isCorrect[question.id] ?? null);
  const title = sessionTitle(discipline, subcategory, mode);
  const perQuestion =
    result.answeredQuestions === 0 ? "—" : formatElapsed(result.elapsedSeconds / result.answeredQuestions);
  return (
    // Like the app: close row on top, scrolling content, actions pinned at the bottom.
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <SessionTopBar>
        <div className="flex h-[52px] items-center">
          <SessionCloseLink href={detailHref} />
        </div>
      </SessionTopBar>

      {/* App's scroll padding: 56 on top, 24 below. */}
      <div className="flex-1 pb-6">
        <div className="pt-14">
          <p className="text-[56px] font-bold leading-none tracking-[-0.02em] tabular-nums text-foreground sm:text-[64px]">
            {result.correctAnswers} de {result.totalQuestions}
          </p>
          <p className="mt-3 text-[17px] leading-[1.4] text-muted">{title}</p>
          {levelText && <p className="mt-1 text-[14px] leading-[1.4] text-muted">{levelText}</p>}
        </div>

        {outcomes.length > 0 && outcomes.length <= INLINE_GABARITO_LIMIT && (
          <div
            className="mt-12 grid grid-cols-5 justify-items-center gap-y-6 pl-3 sm:grid-cols-10"
            aria-label={`Gabarito: ${countsLabel(outcomes)}`}
            role="img"
          >
            {outcomes.map((outcome, i) => (
              <AnswerBubble
                key={questions[i].id}
                label={String(i + 1)}
                width={44}
                markedWhenWrong={false}
                penVariant={i}
                state={outcome === true ? "correct" : outcome === false ? "wrong" : "empty"}
              />
            ))}
          </div>
        )}

        {outcomes.length > INLINE_GABARITO_LIMIT && (
          <div className="mt-10">
            <div
              role="img"
              aria-label={`Gabarito: ${countsLabel(outcomes)}`}
              className="flex h-7 w-full overflow-hidden border border-foreground dark:border-transparent"
            >
              {outcomes.map((outcome, i) => (
                <span
                  key={questions[i].id}
                  className={`h-full min-w-0 flex-1 ${outcome === true ? "bg-highlight" : outcome === false ? "bg-danger" : "bg-surface-high"}`}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-[15px] text-muted">{countsLabel(outcomes)}</p>
              <button
                type="button"
                onClick={() => setGabaritoOpen(true)}
                className="-mr-2 inline-flex min-h-11 shrink-0 items-center rounded-[10px] px-2 text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
              >
                Ver gabarito
              </button>
            </div>
          </div>
        )}

        <div className="mt-11 grid grid-cols-2 border-t border-border pt-6">
          <div>
            <p className="text-[28px] font-bold leading-none tabular-nums text-foreground">
              {formatElapsed(result.elapsedSeconds)}
            </p>
            <p className="mt-1.5 text-[13px] text-muted">Tempo total</p>
          </div>
          <div>
            <p className="text-[28px] font-bold leading-none tabular-nums text-foreground">{perQuestion}</p>
            <p className="mt-1.5 text-[13px] text-muted">Por questão</p>
          </div>
        </div>

        {result.totalQuestions > 0 && (
          <div className="mt-7">
            <VoiceTutorResultComment
              correct={result.correctAnswers}
              total={result.totalQuestions}
              onTalk={() => setTutorOpen(true)}
            />
          </div>
        )}

        {/* Web only: the round's questions, below the stats. */}
        {questions.length > 0 && (
          <section className="mt-12">
            <SectionTitle title="Questões" count={questions.length} />
            <ol>
              {questions.map((q, i) => {
                const r = results[q.id];
                const outcome = r?.is_correct ?? null;
                return (
                  <li key={q.id} className="flex items-start gap-4 border-b border-border py-4 last:border-b-0">
                    <span className="w-6 shrink-0 pt-0.5 text-right text-[15px] font-semibold tabular-nums text-muted">
                      {i + 1}
                    </span>
                    <p className="line-clamp-2 min-w-0 flex-1 font-[family-name:var(--font-reading)] text-[15px] leading-[1.5] text-foreground">
                      <InlineMarkdown text={statementPreview(q.statement) || q.alternativesIntroduction?.trim() || ""} />
                    </p>
                    <span className="shrink-0 pt-0.5 text-[15px] font-semibold tabular-nums">
                      {r ? (
                        <>
                          <span className={outcome === true ? "text-success" : outcome === false ? "text-danger" : "text-foreground"}>
                            {r.selected_letter}
                          </span>
                          {outcome === false && r.correct_letter && (
                            <span className="text-success"> → {r.correct_letter}</span>
                          )}
                        </>
                      ) : (
                        <span className="font-normal text-muted">Em branco</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>

      <SessionActionBar variant="result">
        {trail ? (
          <TrailActions
            trail={trail}
            correctAnswers={result.correctAnswers}
            checkpointReport={checkpointReport}
            onNext={onRestart}
          />
        ) : mode === "full" ? (
          <Button block onClick={onRestart}>
            Refazer simulado
          </Button>
        ) : (
          <RoundActions
            discipline={discipline}
            subcategory={subcategory}
            isReview={mode === "review"}
            roundSize={roundSize}
            temas={temas}
            detailHref={detailHref}
            onNext={onRestart}
          />
        )}
      </SessionActionBar>

      {gabaritoOpen && <GabaritoDialog outcomes={outcomes} onClose={() => setGabaritoOpen(false)} />}
      {tutorOpen && (
        <VoiceTutorCall
          round={
            questions.length === 0
              ? null
              : {
                  title,
                  correctCount: result.correctAnswers,
                  total: result.totalQuestions,
                  questions: questions.map((question) => tutorRoundQuestion(question, results[question.id], isCorrect[question.id])),
                }
          }
          onClose={() => setTutorOpen(false)}
        />
      )}
    </div>
  );
}

/**
 * Next-round actions (_RoundActions): live progress decides whether "Mais N"
 * / "Revisar mais" is still offered. On a failed progress call the action
 * stays: an empty round shows its own message.
 */
function RoundActions({
  discipline,
  subcategory,
  isReview,
  roundSize,
  temas,
  detailHref,
  onNext,
}: {
  discipline: string;
  subcategory: string;
  isReview: boolean;
  roundSize: number;
  temas: string[];
  detailHref: string;
  onNext: () => void;
}) {
  // Mixed rounds (random, due reviews, Caderno de erros) have no subject progress:
  // the action stays and an empty next round says so.
  const { loading, progress } = useQuestionProgress(
    discipline,
    subcategory,
    temas,
    mixedSessionKind(discipline, subcategory) === null,
  );
  const hasMore =
    progress === null ||
    (isReview ? progress.wrong > 0 : progress.answered < progress.total);

  if (!loading && !hasMore) {
    return (
      <div className="grid gap-4">
        <p className="text-[15px] leading-[1.4] text-muted">
          {isReview ? "Nenhum erro para revisar." : "Você já respondeu todas as questões deste assunto."}
        </p>
        <ButtonLink href={detailHref} block>
          Parar por hoje
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="grid gap-1">
      <Button block onClick={onNext} disabled={loading}>
        {isReview ? "Revisar mais" : `Mais ${roundSize}`}
      </Button>
      <Link
        href={detailHref}
        className="flex h-12 items-center justify-center rounded-[14px] text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
      >
        Parar por hoje
      </Link>
    </div>
  );
}

/**
 * Trail results (_TrailActions): the checkpoint verdict, or the next round of
 * the same unit while it has questions left; always a way back to the trail.
 */
function TrailActions({
  trail,
  correctAnswers,
  checkpointReport,
  onNext,
}: {
  trail: TrailSessionSource;
  correctAnswers: number;
  checkpointReport: CheckpointReport;
  onNext: () => void;
}) {
  if (trail.kind === "checkpoint") {
    if (checkpointReport === undefined) {
      return (
        <Button block loading>
          Voltar à trilha
        </Button>
      );
    }
    const passed = checkpointReport?.passed ?? false;
    const message =
      checkpointReport === null
        ? "Não deu para salvar o resultado agora. Tente de novo mais tarde."
        : passed
          ? "Passou! O próximo bloco da trilha foi liberado."
          : `Para liberar o próximo bloco, acerte ${TRAIL_CHECKPOINT_PASS_MARK} de ${TRAIL_CHECKPOINT_SIZE}. Faltaram ${TRAIL_CHECKPOINT_PASS_MARK - correctAnswers}.`;
    return (
      <TrailActionsColumn
        message={message}
        primary={
          <ButtonLink href="/trilha" block>
            Voltar à trilha
          </ButtonLink>
        }
        secondary={passed ? null : <SecondaryButton onClick={onNext}>Tentar de novo</SecondaryButton>}
      />
    );
  }
  return <TrailUnitActions slug={trail.slug} unitId={trail.unitId} onNext={onNext} />;
}

function TrailUnitActions({ slug, unitId, onNext }: { slug: string; unitId: string; onNext: () => void }) {
  const { loading, unitDone } = useTrailUnitDone(slug, unitId);
  if (unitDone) {
    return (
      <TrailActionsColumn
        message="Unidade concluída! A próxima já está liberada na trilha."
        primary={
          <ButtonLink href="/trilha" block>
            Voltar à trilha
          </ButtonLink>
        }
        secondary={null}
      />
    );
  }
  // On a failed call "Próxima rodada" stays: an empty round says so.
  return (
    <TrailActionsColumn
      message={null}
      primary={
        <Button block onClick={onNext} disabled={loading}>
          Próxima rodada
        </Button>
      }
      secondary={
        <Link
          href="/trilha"
          className="flex h-12 items-center justify-center rounded-[14px] text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
        >
          Voltar à trilha
        </Link>
      }
    />
  );
}

/** _ActionsColumn: optional muted message, primary action, quiet secondary action. */
function TrailActionsColumn({
  message,
  primary,
  secondary,
}: {
  message: string | null;
  primary: ReactNode;
  secondary: ReactNode;
}) {
  return (
    <div className="grid gap-1">
      {message && <p className="mb-3 text-[15px] leading-[1.4] text-muted">{message}</p>}
      {primary}
      {secondary}
    </div>
  );
}

function SecondaryButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 items-center justify-center rounded-[14px] text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
    >
      {children}
    </button>
  );
}
