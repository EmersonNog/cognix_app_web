import type { Metadata } from "next";
import { PomodoroPageClient } from "./pomodoro-page-client";

export const metadata: Metadata = { title: "Pomodoro" };

export default function PomodoroPage() {
  return <PomodoroPageClient />;
}
