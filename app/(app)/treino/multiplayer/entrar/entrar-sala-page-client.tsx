"use client";

import dynamic from "next/dynamic";

const MultiplayerGuestLobbyScreen = dynamic(
  () =>
    import("@/src/modules/multiplayer/view/screens/multiplayer-guest-lobby-screen").then((m) => ({
      default: m.MultiplayerGuestLobbyScreen,
    })),
  { ssr: false },
);

export function EntrarSalaPageClient() {
  return <MultiplayerGuestLobbyScreen />;
}
