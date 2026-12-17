"use client";

import dynamic from "next/dynamic";

const MentorScreen = dynamic(
  () => import("@/src/modules/mentor/view/screens/mentor-screen").then((m) => ({ default: m.MentorScreen })),
  { ssr: false },
);

/** The app's `mentoria` route: the Mestre Pirangi's day. */
export function MentorPageClient() {
  return <MentorScreen />;
}
