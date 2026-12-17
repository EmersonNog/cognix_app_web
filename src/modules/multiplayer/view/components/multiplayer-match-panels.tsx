"use client";

import {
  formatRoundClock,
  sortByScore,
  type MultiplayerParticipant,
  type MultiplayerRoom,
} from "@/src/modules/multiplayer/model/multiplayer-types";
import { CloseGlyph, MultiplayerAvatar } from "@/src/modules/multiplayer/view/components/multiplayer-room-widgets";
import { AnswerOption, type AnswerOptionState } from "@/src/modules/training/view/components/training-session-answer-option";
import { QuestionContent } from "@/src/modules/training/view/components/training-session-content";
import type { QuestionItem } from "@/src/modules/training/model/training-types";

/** Match panels (pages/multiplayer/match/widgets/match_panels/*). */

/**
 * Same top bar as a solo question (match_header.dart `MatchTopBar`): close, segmented
 * progress and a countdown that can't be paused, since everyone shares the clock.
 */
export function MatchTopBar({
  showProgress,
  questionIndex,
  totalQuestions,
  remainingSeconds,
  onClose,
}: {
  showProgress: boolean;
  questionIndex: number;
  totalQuestions: number;
  remainingSeconds: number;
  onClose: () => void;
}) {
  const filled = Math.min(totalQuestions, Math.max(0, questionIndex + 1));
  const urgent = remainingSeconds <= 10;
  return (
    <div className="flex h-[52px] items-center gap-3">
      <button
        type="button"
        onClick={onClose}
        aria-label="Sair da partida"
        title="Sair da partida"
        className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
      >
        <CloseGlyph />
      </button>
      {showProgress && totalQuestions > 0 && (
        <>
          <div className="min-w-0 flex-1" role="group" aria-label={`Questão ${questionIndex + 1} de ${totalQuestions}`}>
            <div className="flex gap-[3px]" aria-hidden>
              {Array.from({ length: totalQuestions }, (_, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-[2px] transition-colors ${i < filled ? "bg-foreground" : "bg-surface-high"}`}
                />
              ))}
            </div>
          </div>
          <div
            role="timer"
            aria-label={`Faltam ${remainingSeconds} segundos`}
            className="ml-1 flex shrink-0 items-center gap-1"
          >
            <svg className="shrink-0 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <line x1="10" y1="2" x2="14" y2="2" />
              <line x1="12" y1="14" x2="15" y2="11" />
              <circle cx="12" cy="14" r="8" />
            </svg>
            <span
              aria-hidden
              className={`text-[15px] tabular-nums ${urgent ? "font-bold text-foreground" : "font-semibold text-muted"}`}
            >
              {formatRoundClock(remainingSeconds)}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

/** "Questão 3 de 10" on the left, the player's points on the right. */
export function MatchHeader({
  questionIndex,
  totalQuestions,
  score,
}: {
  questionIndex: number;
  totalQuestions: number;
  score: number;
}) {
  return (
    <div className="flex items-center gap-3">
      <p className="min-w-0 flex-1 text-[14px] text-muted">
        {totalQuestions === 0 ? "Preparando a partida" : `Questão ${questionIndex + 1} de ${totalQuestions}`}
      </p>
      <p className="text-[15px] font-semibold text-foreground tabular-nums">{score} pts</p>
    </div>
  );
}

function feedbackMessage(isCorrect: boolean | null): string {
  if (isCorrect === true) {
    return "Acertou: +100 pontos. A próxima questão abre quando o tempo acabar ou todos responderem.";
  }
  if (isCorrect === false) return "Não foi dessa vez. A alternativa certa está marcada.";
  return "Resposta enviada. Esperando os outros jogadores.";
}

/** Statement and alternatives with the solo widgets; after the answer, what happens next. */
export function MatchQuestionPanel({
  question,
  selected,
  submitted,
  locked,
  isCorrect,
  correctLetter,
  onSelect,
}: {
  question: QuestionItem;
  selected: string | null;
  submitted: boolean;
  /** No more picking: sent, sending or out of time. */
  locked: boolean;
  isCorrect: boolean | null;
  correctLetter: string | null;
  onSelect: (letter: string) => void;
}) {
  const revealed = (correctLetter ?? question.answerKey ?? "").trim().toUpperCase();
  const source = question.source?.trim() ?? "";

  return (
    <div>
      {/* TrainingSessionQuestionCard: discipline line, statement, alternatives introduction. */}
      {question.discipline && <p className="mb-2 truncate text-[13px] text-muted">{question.discipline}</p>}
      <QuestionContent content={question.statement} />
      {question.alternativesIntroduction?.trim() && (
        <div className="mt-3">
          <QuestionContent content={question.alternativesIntroduction} emphasis />
        </div>
      )}

      <div role="radiogroup" aria-label="Alternativas" className="mt-4 grid gap-2">
        {question.alternatives.map((alternative) => {
          const isSelected = selected === alternative.letter;
          let state: AnswerOptionState = isSelected ? "selected" : "default";
          if (submitted && isSelected && isCorrect === true) state = "correct";
          else if (submitted && isSelected && isCorrect === false) state = "wrong";
          else if (submitted && isCorrect === false && alternative.letter.trim().toUpperCase() === revealed) {
            state = "correct";
          }
          return (
            <AnswerOption
              key={alternative.letter}
              letter={alternative.letter}
              text={alternative.text}
              fileUrl={alternative.fileUrl}
              state={state}
              selected={isSelected}
              locked={locked}
              onSelect={() => onSelect(alternative.letter)}
            />
          );
        })}
      </div>

      {source && <p className="mt-2.5 text-[11px] leading-[1.3] text-muted">Fonte: {source}</p>}

      {submitted && <p className="mt-4 text-[14px] leading-[1.35] text-muted">{feedbackMessage(isCorrect)}</p>}
    </div>
  );
}

/** Live scoreboard under the question: who already answered and the points. */
export function MatchScoreboard({ room, uid }: { room: MultiplayerRoom; uid: string | null }) {
  const players = sortByScore(room.participants);
  const answered = players.filter((player) => player.answeredCurrentQuestion).length;
  return (
    <section className="mt-7 border-t border-surface-high pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[22px] font-semibold text-foreground">Placar</h2>
        <span className="text-[15px] tabular-nums text-muted">
          {answered} de {players.length} responderam
        </span>
      </div>
      <ul className="mt-1 divide-y divide-surface-high">
        {players.map((player) => (
          <ScoreRow
            key={player.id}
            participant={player}
            isYou={!!uid && player.firebaseUid === uid}
            status={player.answeredCurrentQuestion ? "Respondeu" : "Pensando"}
          />
        ))}
      </ul>
    </section>
  );
}

/** End of match: who won, then the full ranking with the winner on the lime marker. */
export function MatchFinishedPanel({ room, uid }: { room: MultiplayerRoom; uid: string | null }) {
  const ranking = room.ranking.length ? room.ranking : sortByScore(room.participants);
  const winner = ranking[0];
  const title = !winner ? "Fim da partida" : uid && winner.firebaseUid === uid ? "Você venceu!" : `${winner.name} venceu`;
  const rounds = room.questionIds.length;

  return (
    <div className="pt-3">
      <h1 className="text-[34px] font-semibold leading-[1.1] text-foreground">{title}</h1>
      <p className="mt-1.5 text-[15px] text-muted">
        {rounds} {rounds === 1 ? "questão" : "questões"} · {ranking.length} {ranking.length === 1 ? "jogador" : "jogadores"}
      </p>
      <section className="mt-6 border-t border-surface-high pt-6">
        <h2 className="text-[22px] font-semibold text-foreground">Ranking</h2>
        <ol className="mt-1 divide-y divide-surface-high">
          {ranking.map((participant, index) => (
            <ScoreRow
              key={participant.id}
              participant={participant}
              position={index + 1}
              isYou={!!uid && participant.firebaseUid === uid}
              status={`${participant.correctAnswers} ${participant.correctAnswers === 1 ? "acerto" : "acertos"}`}
            />
          ))}
        </ol>
      </section>
    </div>
  );
}

/** Avatar (or ranking position), name ("Você" for yourself), a muted status line and the points. */
function ScoreRow({
  participant,
  isYou,
  status,
  position,
}: {
  participant: MultiplayerParticipant;
  isYou: boolean;
  status: string;
  position?: number;
}) {
  const name = isYou ? "Você" : participant.name;
  const first = position === 1;
  return (
    <li
      aria-label={`${position ? `${position}º lugar. ` : ""}${name}. ${status}. ${participant.score} pontos`}
      className="flex items-center gap-3.5 py-3"
    >
      {position === undefined ? (
        <MultiplayerAvatar name={participant.name} emphasized={isYou} />
      ) : (
        <span
          aria-hidden
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[16px] font-bold tabular-nums ${
            first ? "bg-highlight text-on-highlight" : "border border-surface-high text-foreground"
          }`}
        >
          {position}
        </span>
      )}
      <div aria-hidden className="min-w-0 flex-1">
        <p className={`truncate text-[17px] text-foreground ${isYou ? "font-bold" : "font-semibold"}`}>{name}</p>
        <p className="mt-0.5 text-[14px] text-muted">{status}</p>
      </div>
      <p aria-hidden className="ml-3 text-[17px] font-semibold text-foreground tabular-nums">
        {participant.score} pts
      </p>
    </li>
  );
}
