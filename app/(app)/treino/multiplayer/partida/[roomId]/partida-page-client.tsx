"use client";

import dynamic from "next/dynamic";

const MultiplayerMatchScreen = dynamic(
  () =>
    import("@/src/modules/multiplayer/view/screens/multiplayer-match-screen").then((m) => ({
      default: m.MultiplayerMatchScreen,
    })),
  { ssr: false },
);

export function PartidaPageClient({ roomId }: { roomId: number }) {
  // Another room id is another match, not an update of this one.
  return <MultiplayerMatchScreen key={roomId} roomId={roomId} />;
}
