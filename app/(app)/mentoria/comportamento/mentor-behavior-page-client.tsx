"use client";

import dynamic from "next/dynamic";

const MentorBehaviorScreen = dynamic(
  () => import("@/src/modules/mentor/view/screens/mentor-behavior-screen").then((m) => ({ default: m.MentorBehaviorScreen })),
  { ssr: false },
);

/** The app's `mentoria-comportamento` route: how the student studies, signal by signal. */
export function MentorBehaviorPageClient() {
  return <MentorBehaviorScreen />;
}
