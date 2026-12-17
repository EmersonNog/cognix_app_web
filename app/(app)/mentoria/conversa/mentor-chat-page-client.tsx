"use client";

import dynamic from "next/dynamic";

const MentorChatScreen = dynamic(
  () => import("@/src/modules/mentor/view/screens/mentor-chat-screen").then((m) => ({ default: m.MentorChatScreen })),
  { ssr: false },
);

/** "Conversar com o Mestre Pirangi" from the Mentoria screen. */
export function MentorChatPageClient() {
  return <MentorChatScreen />;
}
