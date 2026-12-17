"use client";

import { useMultiplayerGuestLobby } from "@/src/modules/multiplayer/controller/use-multiplayer-guest-lobby";
import { MULTIPLAYER_PIN_LENGTH, type MultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-types";
import {
  MultiplayerAppBar,
  MultiplayerBackButton,
  MultiplayerConfirmDialog,
  MultiplayerConnectionOverlay,
  MultiplayerParticipantsSection,
  MultiplayerPinHero,
  MultiplayerRefreshButton,
  MultiplayerRoomStatusCard,
} from "@/src/modules/multiplayer/view/components/multiplayer-room-widgets";
import { Button, PageTitle } from "@/src/shared/view/components/cognix-ui";
import { LockedPreview } from "@/src/shared/view/components/locked-preview";

/** Sample lobby shown blurred behind the lock; shape only. */
const PREVIEW_ROOM: MultiplayerRoom = {
  id: 0,
  pin: "482193",
  hostFirebaseUid: "",
  status: "waiting",
  maxParticipants: 8,
  participants: ["Marina Costa", "Você", "Lucas Almeida", "Beatriz Souza"].map((name, index) => ({
    id: index + 1,
    firebaseUid: "",
    name,
    isHost: index === 0,
    score: 0,
    correctAnswers: 0,
    answeredCurrentQuestion: false,
  })),
  ranking: [],
  questionIds: [],
  currentQuestionIndex: 0,
  roundDurationSeconds: 60,
  serverTime: null,
  roundStartedAt: null,
};

/** Web twin of `MultiplayerJoinRoomScreen`: PIN form, then the room as a player sees it. */
export function MultiplayerGuestLobbyScreen() {
  const lobby = useMultiplayerGuestLobby();
  const { room } = lobby;
  const locked = !room && lobby.locked;

  const [title, subtitle] = locked
    ? ["Entrar na sala", "Jogue ao vivo com quem criou a sala."]
    : !room
      ? ["Entrar na sala", "Digite o PIN de 6 números que quem criou a sala mandou."]
      : lobby.wasRemoved
        ? ["Você saiu da sala", "Quem criou a sala tirou você da lista."]
        : ["Você está na sala", "A partida abre aqui sozinha quando quem criou a sala começar."];

  const canRefresh = !!room && room.status !== "in_progress" && !lobby.wasRemoved;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <MultiplayerAppBar
        leading={<MultiplayerBackButton onClick={lobby.back} disabled={lobby.leaving} />}
        actions={
          canRefresh && (
            <MultiplayerRefreshButton
              label="Atualizar sala"
              refreshing={lobby.refreshing}
              onClick={() => void lobby.refresh()}
            />
          )
        }
      />
      <PageTitle title={title} subtitle={subtitle} />

      {locked ? (
        <LockedPreview title="Multiplayer" body="Entre em salas e jogue ao vivo com um plano ativo.">
          <JoinedRoom room={PREVIEW_ROOM} wasRemoved={false} />
        </LockedPreview>
      ) : !room ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void lobby.join();
          }}
        >
          <input
            value={lobby.pin}
            onChange={(event) => lobby.changePin(event.target.value)}
            autoFocus
            inputMode="numeric"
            autoComplete="off"
            maxLength={MULTIPLAYER_PIN_LENGTH}
            placeholder="000000"
            aria-label="PIN da sala"
            aria-invalid={!!lobby.errorMessage}
            aria-describedby={lobby.errorMessage ? "multiplayer-pin-error" : undefined}
            className={`w-full rounded-[20px] border bg-transparent py-5 pl-[10px] text-center text-[40px] font-bold tracking-[10px] text-foreground tabular-nums outline-none transition placeholder:text-surface-high ${
              lobby.errorMessage
                ? "border-danger focus:shadow-[inset_0_0_0_0.5px_var(--danger)]"
                : "border-surface-high focus:border-foreground focus:shadow-[inset_0_0_0_0.5px_var(--foreground)]"
            }`}
          />
          {lobby.errorMessage && (
            <p id="multiplayer-pin-error" role="alert" className="mt-2.5 text-[14px] text-danger">
              {lobby.errorMessage}
            </p>
          )}
          <div className="mt-8">
            <Button type="submit" block loading={lobby.joining} disabled={!lobby.canJoin}>
              Entrar na sala
            </Button>
          </div>
        </form>
      ) : (
        <>
          <JoinedRoom room={room} wasRemoved={lobby.wasRemoved} />
          <div className="mt-8">
            <Button
              variant="outline"
              block
              loading={lobby.leaving}
              disabled={room.status === "in_progress" || lobby.wasRemoved}
              onClick={lobby.leave}
            >
              Sair da sala
            </Button>
          </div>
        </>
      )}

      {lobby.confirmingLeave && (
        <MultiplayerConfirmDialog
          title="Sair da sala?"
          message="Você sai da sala e precisa do PIN de novo para voltar."
          confirmLabel="Sair da sala"
          cancelLabel="Ficar"
          busy={lobby.leaving}
          onConfirm={() => void lobby.confirmLeave()}
          onCancel={lobby.cancelLeave}
        />
      )}

      {room && lobby.interrupted && (
        <MultiplayerConnectionOverlay
          title="Voltando para a sala"
          message="A conexão caiu por um instante. Estamos buscando a sala de novo."
          remainingSeconds={lobby.graceSeconds}
        />
      )}
    </div>
  );
}

/** Lobby as seen by a player who joined: PIN, state, who else is in. */
function JoinedRoom({ room, wasRemoved }: { room: MultiplayerRoom; wasRemoved: boolean }) {
  const started = room.status === "in_progress";
  return (
    <div>
      <MultiplayerPinHero
        pin={room.pin}
        label="PIN da sala"
        caption="Todos respondem as mesmas 10 questões, ao mesmo tempo."
      />
      <div className="mt-6">
        {wasRemoved ? (
          <MultiplayerRoomStatusCard title="Fora da sala" subtitle="Peça um novo convite para entrar de novo." icon="removed" />
        ) : started ? (
          <MultiplayerRoomStatusCard title="Partida começando" subtitle="A primeira questão já vai aparecer." icon="started" />
        ) : (
          <MultiplayerRoomStatusCard
            title="Esperando começar"
            subtitle="Seu nome já aparece para todos. A lista se atualiza sozinha."
            icon="waiting"
          />
        )}
      </div>
      <MultiplayerParticipantsSection participants={room.participants} maxParticipants={room.maxParticipants} />
    </div>
  );
}
