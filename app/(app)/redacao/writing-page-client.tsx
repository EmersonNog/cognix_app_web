"use client";

import dynamic from "next/dynamic";

const WritingThemesScreen = dynamic(
  () => import("@/src/modules/writing/view/screens/writing-themes-screen").then((m) => ({ default: m.WritingThemesScreen })),
  { ssr: false },
);

export function WritingPageClient() {
  return <WritingThemesScreen />;
}
