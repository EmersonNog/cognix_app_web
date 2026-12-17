"use client";

import dynamic from "next/dynamic";

const MultiplayerHostLobbyScreen = dynamic(
  () =>
    import("@/src/modules/multiplayer/view/screens/multiplayer-host-lobby-screen").then((m) => ({
      default: m.MultiplayerHostLobbyScreen,
    })),
  { ssr: false },
);

export function CriarSalaPageClient() {
  return <MultiplayerHostLobbyScreen />;
}
