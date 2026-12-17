"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchAiUsage } from "@/src/modules/account/model/account-api";
import type { AiUsageSummary } from "@/src/modules/account/model/ai-usage";
import {
  AI_CHAT_MAX_ATTACHMENT_BYTES,
  AI_CHAT_MAX_PENDING_ATTACHMENTS,
  isSupportedAttachmentMime,
  mimeTypeFromName,
  type AiChatAttachment,
  type AiChatMessage,
} from "@/src/modules/ai-chat/model/ai-chat";
import { sendAiChatMessage } from "@/src/modules/ai-chat/model/ai-chat-api";

function fileToBase64(file: File): Promise<string> {
  const { promise, resolve, reject } = Promise.withResolvers<string>();
  const reader = new FileReader();
  reader.onerror = () => reject(new Error("read-failed"));
  reader.onload = () => {
    const result = String(reader.result ?? "");
    const comma = result.indexOf(",");
    resolve(comma >= 0 ? result.slice(comma + 1) : result);
  };
  reader.readAsDataURL(file);
  return promise;
}

export interface AiChatController {
  messages: AiChatMessage[];
  usage: AiUsageSummary | null;
  usageLoading: boolean;
  pendingAttachments: AiChatAttachment[];
  input: string;
  sending: boolean;
  requiresSubscription: boolean;
  error: string | null;
  notice: string | null;
  canSend: boolean;
  setInput: (value: string) => void;
  clearNotice: () => void;
  addFiles: (files: File[]) => Promise<void>;
  removeAttachment: (index: number) => void;
  send: () => Promise<void>;
  sendPrompt: (prompt: string) => Promise<void>;
  retry: () => Promise<void>;
  clearConversation: () => void;
  refreshUsage: () => Promise<void>;
}

/**
 * Web twin of `_AiChatScreenState`: conversation in memory (no server-side
 * chat history endpoint), usage re-fetched after each reply, attachment and
 * length limits from the API/app, and the lock when the account loses access.
 * `request` posts the conversation: `/ai/chat` by default, `/mentor/chat` for the mentor.
 */
export function useAiChat(
  request: (messages: AiChatMessage[]) => Promise<AiChatMessage> = sendAiChatMessage,
): AiChatController {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [usage, setUsage] = useState<AiUsageSummary | null>(null);
  const [usageLoading, setUsageLoading] = useState(true);
  const [pendingAttachments, setPendingAttachments] = useState<AiChatAttachment[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [requiresSubscription, setRequiresSubscription] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshUsage = useCallback(async () => {
    try {
      setUsage(await fetchAiUsage());
    } catch {
      // The meter stays hidden/empty; chat itself remains usable.
    } finally {
      setUsageLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAiUsage()
      .then((summary) => {
        if (!cancelled) {
          setUsage(summary);
          setUsageLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setUsageLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const addFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    setNotice(null);
    const currentCount = pendingAttachments.length;
    if (currentCount >= AI_CHAT_MAX_PENDING_ATTACHMENTS) {
      setNotice(`Você pode enviar até ${AI_CHAT_MAX_PENDING_ATTACHMENTS} anexos por mensagem.`);
      return;
    }

    const next: AiChatAttachment[] = [];
    for (const file of files.slice(0, AI_CHAT_MAX_PENDING_ATTACHMENTS - currentCount)) {
      const mimeType = file.type || mimeTypeFromName(file.name);
      if (!isSupportedAttachmentMime(mimeType)) {
        setNotice("Formato não suportado. Use PDF, TXT, MD, CSV ou imagem (JPEG, PNG ou WebP).");
        continue;
      }
      if (file.size > AI_CHAT_MAX_ATTACHMENT_BYTES) {
        setNotice("Arquivo muito grande. O limite é 6 MB por anexo.");
        continue;
      }
      try {
        const dataBase64 = await fileToBase64(file);
        next.push({
          name: file.name.trim() || "anexo",
          mimeType,
          dataBase64,
          sizeBytes: file.size,
        });
      } catch {
        setNotice(`Não foi possível ler ${file.name}.`);
      }
    }
    if (next.length > 0) setPendingAttachments((current) => [...current, ...next]);
  }, [pendingAttachments.length]);

  const removeAttachment = useCallback((index: number) => {
    setPendingAttachments((current) => current.filter((_, i) => i !== index));
  }, []);

  const sendWithText = useCallback(
    async (text: string) => {
      const trimmedText = text.trim();
      const attachments = [...pendingAttachments];
      if ((!trimmedText && attachments.length === 0) || sending) return;
      const content =
        trimmedText || "Leia os anexos enviados e me explique os pontos principais.";
      const userMessage: AiChatMessage = {
        role: "user",
        content,
        createdAt: new Date(),
        attachments,
      };
      const nextMessages = [...messages, userMessage];
      setMessages(nextMessages);
      setPendingAttachments([]);
      setInput("");
      setError(null);
      setRequiresSubscription(false);
      setSending(true);
      try {
        const reply = await request(nextMessages);
        setMessages((current) => [...current, reply]);
        await refreshUsage();
      } catch (err) {
        if (err instanceof ApiError && err.isSubscriptionRequired) {
          setRequiresSubscription(true);
          setError(null);
        } else {
          setError(err instanceof Error ? err.message : "Não foi possível conversar com a IA.");
        }
      } finally {
        setSending(false);
      }
    },
    [messages, pendingAttachments, refreshUsage, request, sending],
  );

  const send = useCallback(() => sendWithText(input), [input, sendWithText]);
  const sendPrompt = useCallback((prompt: string) => sendWithText(prompt), [sendWithText]);

  const retry = useCallback(async () => {
    if (messages.length === 0 || sending) return;
    setSending(true);
    setError(null);
    setRequiresSubscription(false);
    try {
      const reply = await request(messages);
      setMessages((current) => [...current, reply]);
      await refreshUsage();
    } catch (err) {
      if (err instanceof ApiError && err.isSubscriptionRequired) {
        setRequiresSubscription(true);
        setError(null);
      } else {
        setError(err instanceof Error ? err.message : "Não foi possível conversar com a IA.");
      }
    } finally {
      setSending(false);
    }
  }, [messages, refreshUsage, request, sending]);

  const clearConversation = useCallback(() => {
    setMessages([]);
    setPendingAttachments([]);
    setError(null);
    setRequiresSubscription(false);
    setNotice(null);
  }, []);

  return {
    messages,
    usage,
    usageLoading,
    pendingAttachments,
    input,
    sending,
    requiresSubscription,
    error,
    notice,
    canSend: (input.trim().length > 0 || pendingAttachments.length > 0) && !sending,
    setInput,
    clearNotice: () => setNotice(null),
    addFiles,
    removeAttachment,
    send,
    sendPrompt,
    retry,
    clearConversation,
    refreshUsage,
  };
}
