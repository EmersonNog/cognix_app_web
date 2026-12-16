"use client";

import dynamic from "next/dynamic";

const WritingModeScreen = dynamic(
  () => import("@/src/modules/writing/view/screens/writing-mode-screen").then((m) => ({ default: m.WritingModeScreen })),
  { ssr: false },
);

export function WritingModePageClient() {
  return <WritingModeScreen />;
}
