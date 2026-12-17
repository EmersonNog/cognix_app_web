"use client";

import { ApiError, api } from "@/src/lib/api-client";
import {
  messageToRequestJson,
  parseAiChatReply,
  type AiChatMessage,
} from "@/src/modules/ai-chat/model/ai-chat";

export const AI_CHAT_ERROR_MESSAGE = "Não foi possível conversar com a IA";

/**
 * Posts the whole conversation to a chat endpoint (`/ai/chat`, `/mentor/chat`)
 * and parses the reply, with the app's 45 s timeout and error texts.
 */
export async function postChatMessages(
  path: string,
  messages: AiChatMessage[],
  errorMessage: string = AI_CHAT_ERROR_MESSAGE,
): Promise<AiChatMessage> {
  try {
    const payload = await api.post<unknown>(
      path,
      {
        messages: messages
          .filter((message) => message.content.trim().length > 0 || message.attachments.length > 0)
          .map(messageToRequestJson),
      },
      { signal: AbortSignal.timeout(45_000) },
    );
    return parseAiChatReply(payload);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.isSubscriptionRequired) throw error;
      if (error.status === 504) throw new Error("A resposta demorou demais. Tente de novo.");
      if (error.status === 429) throw new Error("Você atingiu o limite de uso da IA neste mês.");
      throw new Error(error.userMessage ?? errorMessage);
    }
    throw new Error(`${errorMessage}. Confira sua conexão e tente novamente.`);
  }
}

/** `POST /ai/chat` (lib/services/ai_chat/requests.dart). */
export function sendAiChatMessage(messages: AiChatMessage[]): Promise<AiChatMessage> {
  return postChatMessages("/ai/chat", messages);
}
