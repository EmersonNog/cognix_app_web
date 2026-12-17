import type { Metadata } from "next";
import { MentorChatPageClient } from "./mentor-chat-page-client";

export const metadata: Metadata = { title: "Conversar com o Mestre Pirangi" };

export default function MentorChatPage() {
  return <MentorChatPageClient />;
}
