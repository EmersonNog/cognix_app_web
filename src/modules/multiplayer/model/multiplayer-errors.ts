import { ApiError } from "@/src/lib/api-client";

/** `command.error` of the room socket: the API's `detail` and HTTP-like status. */
export class MultiplayerCommandError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
  ) {
    super(message);
    this.name = "MultiplayerCommandError";
  }
}

/** Fallbacks per request, used when the API gives no readable reason (requests.dart `errorMessage`). */
export const MULTIPLAYER_REQUEST_ERRORS = {
  create: "Não consegui criar a sala agora. Tente de novo em instantes.",
  join: "Não encontrei essa sala. Confira o PIN e tente novamente.",
  refresh: "Não consegui atualizar a sala agora.",
  remove: "Não consegui remover esse participante agora.",
  leave: "Não consegui tirar você da sala agora.",
  start: "Ainda não consegui iniciar a partida.",
  answer: "Não consegui enviar sua resposta agora.",
} as const;

const GENERIC_ERROR = "Não deu para concluir agora. Tente novamente em instantes.";
const SUBSCRIPTION_ERROR = "Evolua sua experiência com um plano de assinatura.";

/** The English `detail` strings a player can hit, in pt-BR (lib/services/multiplayer/errors.dart). */
const API_DETAILS_IN_PORTUGUESE: Record<string, string> = {
  "Room not found": "Não achamos uma sala com esse PIN. Confira os números.",
  "Room already started": "Essa partida já começou. Peça uma sala nova.",
  "Room is not accepting players": "Essa sala não aceita mais jogadores.",
  "Room is full": "Essa sala está cheia.",
  "Room is for another exam":
    "Essa sala é de outra prova. Você só joga com quem estuda para a mesma prova que você.",
  "Room is not in progress": "A partida não está acontecendo agora.",
  "Room has no active question": "Essa questão já foi encerrada.",
  "Question is not active": "Essa questão já foi encerrada.",
  "Question already answered": "Você já respondeu esta questão.",
  "Only room host can do this": "Só quem criou a sala pode fazer isso.",
  "No questions available": "Não há questões para a partida agora.",
  "Need at least 2 players": "A partida precisa de pelo menos 2 jogadores.",
  "Host cannot be removed": "Quem criou a sala não pode ser removido.",
  "Participant not found": "Esse jogador não está mais na sala.",
  "Could not allocate room pin": "Não deu para gerar um PIN. Tente de novo.",
};

/** Message for people: the API reason in pt-BR, else `fallback` (network errors, empty bodies). */
export function humanizeMultiplayerError(error: unknown, fallback = GENERIC_ERROR): string {
  if (error instanceof ApiError && error.isSubscriptionRequired) return error.userMessage ?? SUBSCRIPTION_ERROR;
  const raw =
    error instanceof ApiError ? error.userMessage : error instanceof MultiplayerCommandError ? error.message : null;
  const message = raw?.trim() ?? "";
  if (!message) return fallback;
  return API_DETAILS_IN_PORTUGUESE[message.replace(/\.$/, "")] ?? message;
}

/** The room no longer exists (host left or went offline), over REST or the socket. */
export function isRoomNotFoundError(error: unknown): boolean {
  if (error instanceof ApiError) return error.status === 404 && error.userMessage === "Room not found";
  return error instanceof MultiplayerCommandError && error.status === 404 && error.message === "Room not found";
}
