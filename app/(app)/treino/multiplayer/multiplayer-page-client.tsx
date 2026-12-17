"use client";

import dynamic from "next/dynamic";

const MultiplayerIntroScreen = dynamic(
  () =>
    import("@/src/modules/multiplayer/view/screens/multiplayer-intro-screen").then((m) => ({
      default: m.MultiplayerIntroScreen,
    })),
  { ssr: false },
);

export function MultiplayerPageClient() {
  return <MultiplayerIntroScreen />;
}
