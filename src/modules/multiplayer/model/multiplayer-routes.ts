/** Multiplayer pages (the app's `multiplayer-create`, `multiplayer-join` and `multiplayer-match` routes). */
export const MULTIPLAYER_INTRO_HREF = "/treino/multiplayer";
export const MULTIPLAYER_CREATE_HREF = "/treino/multiplayer/criar";
export const MULTIPLAYER_JOIN_HREF = "/treino/multiplayer/entrar";
export const MULTIPLAYER_MATCH_PATH = "/treino/multiplayer/partida";

/** Where a room sends players once it ends for them (closed, removed, connection lost). */
export const MULTIPLAYER_EXIT_HREF = "/treino";

export function multiplayerMatchHref(roomId: number): string {
  return `${MULTIPLAYER_MATCH_PATH}/${roomId}`;
}

/** Like popping the app's route: back where the player came from, else the multiplayer intro. */
export function backFromMultiplayer(router: { back: () => void; replace: (href: string) => void }) {
  if (window.history.length > 1) router.back();
  else router.replace(MULTIPLAYER_INTRO_HREF);
}

/** `[roomId]` segment as a room id; null when it isn't a positive integer. */
export function parseRoomIdParam(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
