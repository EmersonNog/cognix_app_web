"use client";

import { useMultiplayerMatch } from "@/src/modules/multiplayer/controller/use-multiplayer-match";
import {
  MatchFinishedPanel,
  MatchHeader,
  MatchQuestionPanel,
  MatchScoreboard,
  MatchTopBar,
} from "@/src/modules/multiplayer/view/components/multiplayer-match-panels";
import {
  MultiplayerConfirmDialog,
  MultiplayerConnectionOverlay,
  MultiplayerErrorPanel,
  MultiplayerLoadingPanel,
} from "@/src/modules/multiplayer/view/components/multiplayer-room-widgets";
import { SessionActionBar, SessionTopBar } from "@/src/modules/training/view/components/training-session-action-bar";
import { Button } from "@/src/shared/view/components/cognix-ui";

/** Web twin of `MultiplayerMatchScreen`: question, live scoreboard and the final ranking, full screen. */
export function MultiplayerMatchScreen({ roomId }: { roomId: number }) {
  const match = useMultiplayerMatch(roomId);
  const { room, round, currentQuestion } = match;
  const total = match.questions.length;
  const timeUp = match.remainingSeconds <= 0 && !round.submitted;

  const buttonLabel = round.submitting
    ? "Enviando..."
    : timeUp
      ? "Tempo esgotado"
      : round.submitted
        ? "Esperando os outros"
        : "Responder";
  const canSubmit =
    !!currentQuestion && !match.questionsLoading && !round.submitting && !round.submitted && !!round.selected && !timeUp;

  return (
    // Column filling the viewport: top bar pinned, content scrolling, action pinned below (like a solo session).
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <SessionTopBar>
        <MatchTopBar
          showProgress={!match.finished}
          questionIndex={match.questionIndex}
          totalQuestions={total}
          remainingSeconds={match.remainingSeconds}
          onClose={match.requestExit}
        />
      </SessionTopBar>

      <div className="flex-1 pb-8">
        {!room ? (
          match.loadError ? (
            <div className="pt-3">
              <MultiplayerErrorPanel
                title="Não deu para carregar a questão"
                message={match.loadError}
                onRetry={match.retryLoad}
              />
            </div>
          ) : (
            <MultiplayerLoadingPanel message="Carregando as questões..." />
          )
        ) : match.finished ? (
          <MatchFinishedPanel room={room} uid={match.uid} />
        ) : (
          <>
            <MatchHeader questionIndex={match.questionIndex} totalQuestions={total} score={match.score} />
            <div className="mt-5">
              {match.questionsLoading ? (
                <MultiplayerLoadingPanel message="Carregando as questões..." />
              ) : match.questionsError || !currentQuestion ? (
                <MultiplayerErrorPanel
                  title="Não deu para carregar a questão"
                  message={match.questionsError ?? "Nenhuma questão chegou para esta rodada."}
                  onRetry={match.retryQuestions}
                />
              ) : (
                <MatchQuestionPanel
                  key={round.key}
                  question={currentQuestion}
                  selected={round.selected}
                  submitted={round.submitted}
                  locked={round.submitted || round.submitting || match.remainingSeconds <= 0}
                  isCorrect={round.isCorrect}
                  correctLetter={round.correctLetter}
                  onSelect={match.select}
                />
              )}
            </div>
            <MatchScoreboard room={room} uid={match.uid} />
          </>
        )}
      </div>

      <SessionActionBar variant="session">
        {match.finished ? (
          <Button block onClick={match.requestExit} loading={match.leaving}>
            Voltar para o início
          </Button>
        ) : (
          <Button block disabled={!canSubmit} onClick={() => void match.submit()}>
            {buttonLabel}
          </Button>
        )}
      </SessionActionBar>

      {match.confirmingExit && (
        <MultiplayerConfirmDialog
          title={match.isHost ? "Encerrar a partida?" : "Sair da partida?"}
          message={
            match.isHost
              ? "Você criou a sala: se sair agora, a partida acaba para todos."
              : "Você deixa a partida e não volta mais para ela. Os outros continuam jogando."
          }
          confirmLabel={match.isHost ? "Encerrar" : "Sair"}
          cancelLabel="Continuar jogando"
          busy={match.leaving}
          onConfirm={match.confirmExit}
          onCancel={match.cancelExit}
        />
      )}

      {match.showConnectionOverlay && (
        <MultiplayerConnectionOverlay
          title="Reconectando"
          message="Confira sua internet. Estamos trazendo a partida de volta."
          remainingSeconds={match.graceSeconds}
        />
      )}
    </div>
  );
}
