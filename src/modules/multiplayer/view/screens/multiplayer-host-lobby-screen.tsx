"use client";

import { useMultiplayerHostLobby } from "@/src/modules/multiplayer/controller/use-multiplayer-host-lobby";
import type { MultiplayerParticipant, MultiplayerRoom } from "@/src/modules/multiplayer/model/multiplayer-types";
import {
  MultiplayerAppBar,
  MultiplayerBackButton,
  MultiplayerConfirmDialog,
  MultiplayerConnectionOverlay,
  MultiplayerErrorPanel,
  MultiplayerLoadingPanel,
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
  participants: ["Você", "Marina Costa", "Lucas Almeida", "Beatriz Souza"].map((name, index) => ({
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

/** Web twin of `MultiplayerCreateRoomScreen`: creates a room on open, then the host's lobby. */
export function MultiplayerHostLobbyScreen() {
  const lobby = useMultiplayerHostLobby();
  const { room } = lobby;
  const locked = !room && lobby.phase === "locked";

  const [title, subtitle] = locked
    ? ["Criar sala", "Mande o PIN para a galera e joguem juntos ao vivo."]
    : !room
      ? ["Criar sala", "Preparando uma sala nova para você."]
      : ["Sua sala", "Mande o PIN para a galera e comece quando todos entrarem."];

  return (
    <div className="mx-auto w-full max-w-2xl">
      <MultiplayerAppBar
        leading={<MultiplayerBackButton onClick={lobby.back} disabled={lobby.closing} />}
        actions={
          room?.status === "waiting" && (
            <MultiplayerRefreshButton
              label="Atualizar participantes"
              refreshing={lobby.refreshing}
              onClick={() => void lobby.refresh()}
            />
          )
        }
      />
      <PageTitle title={title} subtitle={subtitle} />

      {lobby.phase === "loading" ? (
        <MultiplayerLoadingPanel message="Criando a sala..." />
      ) : locked ? (
        <LockedPreview title="Multiplayer" body="Crie salas e jogue ao vivo com amigos com um plano ativo.">
          <HostLobby room={PREVIEW_ROOM} removingIds={[]} onRemove={() => {}} />
        </LockedPreview>
      ) : !room ? (
        <MultiplayerErrorPanel
          title="Não deu para criar a sala"
          message={lobby.errorMessage || "Tente de novo em instantes."}
          onRetry={lobby.retry}
        />
      ) : (
        <>
          <HostLobby room={room} removingIds={lobby.removingIds} onRemove={(p) => void lobby.remove(p)} />
          <div className="mt-8">
            <Button
              block
              loading={lobby.starting}
              disabled={room.status !== "waiting" || room.participants.length < 2}
              onClick={() => void lobby.start()}
            >
              {room.status === "in_progress"
                ? "Partida iniciada"
                : room.participants.length > 1
                  ? "Começar partida"
                  : "Esperando jogadores"}
            </Button>
          </div>
        </>
      )}

      {lobby.confirmingClose && (
        <MultiplayerConfirmDialog
          title="Encerrar a sala?"
          message="Se você sair agora, a sala fecha para todo mundo."
          confirmLabel="Encerrar sala"
          cancelLabel="Ficar"
          busy={lobby.closing}
          onConfirm={() => void lobby.confirmClose()}
          onCancel={lobby.cancelClose}
        />
      )}

      {room && lobby.interrupted && (
        <MultiplayerConnectionOverlay
          title="Segurando a sala"
          message="Sua conexão oscilou. Confira a internet enquanto tentamos voltar."
          remainingSeconds={lobby.graceSeconds}
        />
      )}
    </div>
  );
}

/** The host's lobby: PIN, room state and the participant list with remove buttons. */
function HostLobby({
  room,
  removingIds,
  onRemove,
}: {
  room: MultiplayerRoom;
  removingIds: number[];
  onRemove: (participant: MultiplayerParticipant) => void;
}) {
  const started = room.status === "in_progress";
  return (
    <div>
      <MultiplayerPinHero pin={room.pin} label="PIN da sala" caption="Quem tiver esse código entra na partida." />
      <div className="mt-6">
        <MultiplayerRoomStatusCard
          title={started ? "Partida iniciada" : "Sala aberta"}
          subtitle={
            started
              ? "Ninguém mais entra até o fim da partida."
              : "A lista se atualiza sozinha. Você pode tirar alguém antes de começar."
          }
          icon={started ? "started" : "open"}
        />
      </div>
      <MultiplayerParticipantsSection
        participants={room.participants}
        maxParticipants={room.maxParticipants}
        removingIds={removingIds}
        onRemove={onRemove}
      />
    </div>
  );
}
