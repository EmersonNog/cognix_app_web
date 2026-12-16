"use client";

import dynamic from "next/dynamic";

const FlashcardsScreen = dynamic(
  () => import("@/src/modules/flashcards/view/screens/flashcards-screen").then((m) => ({ default: m.FlashcardsScreen })),
  { ssr: false },
);

export function FlashcardsPageClient() {
  return <FlashcardsScreen />;
}
