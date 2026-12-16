"use client";

import dynamic from "next/dynamic";

const AiChatScreen = dynamic(
  () =>
    import("@/src/modules/ai-chat/view/screens/ai-chat-screen").then(
      (m) => ({ default: m.AiChatScreen })
    ),
  { ssr: false }
);

export function ChatPageClient() {
  return <AiChatScreen />;
}
