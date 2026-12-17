"use client";

import dynamic from "next/dynamic";

const PomodoroScreen = dynamic(
  () => import("@/src/modules/pomodoro/view/screens/pomodoro-screen").then((m) => ({ default: m.PomodoroScreen })),
  { ssr: false },
);

export function PomodoroPageClient() {
  return <PomodoroScreen />;
}
