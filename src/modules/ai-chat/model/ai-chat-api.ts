"use client";

import { ApiError, api } from "@/src/lib/api-client";
import {
  messageToRequestJson,
  parseAiChatReply,
  type AiChatMessage,
} from "@/src/modules/ai-chat/model/ai-chat";

export const AI_CHAT_ERROR_MESSAGE = "Não foi possível conversar com a IA";

/** `POST /ai/chat` (lib/services/ai_chat/requests.dart). 45 s timeout like the app. */
export async function sendAiChatMessage(messages: AiChatMessage[]): Promise<AiChatMessage> {
  try {
    const payload = await api.post<unknown>(
      "/ai/chat",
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
      throw new Error(error.userMessage ?? AI_CHAT_ERROR_MESSAGE);
    }
    if (error instanceof DOMException && (error.name === "AbortError" || error.name === "TimeoutError")) {
      throw new Error(`${AI_CHAT_ERROR_MESSAGE}. Confira sua conexão e tente novamente.`);
    }
    throw new Error(`${AI_CHAT_ERROR_MESSAGE}. Confira sua conexão e tente novamente.`);
  }
}
