"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { auth } from "@/src/lib/firebase";
import { useAiChat, type AiChatController } from "@/src/modules/ai-chat/controller/use-ai-chat";
import {
  AI_CHAT_SUGGESTIONS,
  AI_CHAT_WELCOME_NOTE,
  formatAttachmentSize,
  isImageAttachment,
  type AiChatAttachment,
  type AiChatMessage,
} from "@/src/modules/ai-chat/model/ai-chat";
import { AiChatReply } from "@/src/modules/ai-chat/view/components/ai-chat-reply";
import { formatTokens, monthlyProgress } from "@/src/modules/account/model/ai-usage";
import { Button, ButtonLink, CognixLogo, MessageBox } from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";

const HIDDEN_SCROLLBAR = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
const CHAT_SCROLLBAR =
  "overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--muted)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-muted/45 [&::-webkit-scrollbar-thumb:hover]:bg-muted/70 [&::-webkit-scrollbar-track]:bg-transparent";

/**
 * Who answers in a chat other than the default Cognix tutor (the mentor's
 * `/mentor/chat`): name, portrait, texts and the request. Text only, no attachments.
 */
export interface AiChatPersona {
  name: string;
  subtitle: string;
  portrait: string;
  /** Line under the greeting ("Como posso ajudar?"). */
  prompt: string;
  placeholder: string;
  suggestions: readonly { label: string; prompt: string }[];
  lockedTitle: string;
  lockedBody: string;
  /** The screen the chat was opened from (header back button). */
  backHref: string;
  /** Must keep its identity between renders (a module-level function). */
  send: (messages: AiChatMessage[]) => Promise<AiChatMessage>;
}

/** Traditional conversational chat: centered thread, greeting empty state and a bottom composer. */
export function AiChatScreen({ persona }: { persona?: AiChatPersona }) {
  const userName = auth.currentUser?.displayName ?? null;
  const chat = useAiChat(persona?.send);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const suggestions = persona?.suggestions ?? AI_CHAT_SUGGESTIONS;
  const portrait = persona?.portrait ?? null;

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }, [chat.messages.length, chat.sending]);

  const hasStarted = chat.messages.length > 0 || chat.error !== null || chat.pendingAttachments.length > 0;

  async function copyMessage(index: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex((current) => (current === index ? null : current)), 1600);
    } catch {
      // Clipboard can be unavailable in some browsers; the reply remains readable.
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-9.5rem)] w-full max-w-4xl flex-col md:h-[calc(100dvh-5rem)]">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {persona && (
            <Link
              href={persona.backHref}
              aria-label="Voltar"
              title="Voltar"
              className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </Link>
          )}
          <ReplyAvatar portrait={portrait} size={portrait ? 32 : 24} />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-foreground">{persona?.name ?? "Chat com IA"}</p>
            <p className="hidden truncate text-[12px] text-muted sm:block">
              {persona?.subtitle ?? "Tire dúvidas e peça explicações ao tutor."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <UsageMeter usage={chat.usage} loading={chat.usageLoading} />
          <Button variant="outline" size="sm" onClick={chat.clearConversation} disabled={!hasStarted}>
            Nova conversa
          </Button>
        </div>
      </header>

      <div ref={scrollRef} className={`min-h-0 flex-1 touch-pan-y overflow-y-auto ${CHAT_SCROLLBAR}`} tabIndex={0} aria-label="Histórico da conversa">
        {chat.messages.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center px-1 py-4">
            <div className="w-full max-w-2xl text-center">
              <span className="mx-auto mb-4 inline-flex" aria-hidden>
                <ReplyAvatar portrait={portrait} size={portrait ? 72 : 36} />
              </span>
              <h1 className="text-[30px] font-semibold leading-[1.12] tracking-[-0.02em] text-foreground sm:text-[34px]">
                {userName?.trim() ? `Olá, ${userName.trim().split(/\s+/)[0]}.` : "Olá."}
              </h1>
              <p className="mt-1 text-[18px] leading-[1.2] text-muted sm:text-[20px]">
                {persona?.prompt ?? "Como posso ajudar?"}
              </p>

              {chat.pendingAttachments.length === 0 && (
                <div className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-2 text-left sm:grid-cols-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion.label}
                      type="button"
                      disabled={chat.sending}
                      onClick={() => void chat.sendPrompt(suggestion.prompt)}
                      className="rounded-[14px] border border-border bg-surface px-3.5 py-2.5 text-left transition hover:bg-surface-low disabled:opacity-45"
                    >
                      <span className="block text-[13.5px] font-semibold text-foreground">
                        {suggestion.label}
                      </span>
                      <span className="mt-0.5 line-clamp-1 block text-[12px] leading-[1.35] text-muted">
                        {suggestion.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto grid w-full max-w-3xl gap-6 px-1 py-5 sm:px-0">
            {chat.messages.map((message, index) => (
              <ChatMessage
                key={index}
                message={message}
                portrait={portrait}
                copied={copiedIndex === index}
                onCopy={message.role === "assistant" ? () => void copyMessage(index, message.content) : undefined}
              />
            ))}
            {chat.sending && <TypingIndicator portrait={portrait} />}
          </div>
        )}
      </div>

      <div className="mx-auto w-full max-w-3xl shrink-0 pt-3">
        {chat.requiresSubscription ? (
          <div className="rounded-[20px] border border-border bg-surface-low px-5 py-4">
            <p className="text-[16px] font-semibold text-foreground">{persona?.lockedTitle ?? "Converse com a IA"}</p>
            <p className="mt-1 text-[14px] leading-[1.45] text-muted">
              {persona?.lockedBody ?? "Tire dúvidas e peça explicações com um plano ativo."}
            </p>
            <ButtonLink href="/assinatura" size="md" className="mt-4">
              Ver planos
            </ButtonLink>
          </div>
        ) : (
          <Composer chat={chat} persona={persona} />
        )}
      </div>
    </div>
  );
}

function UsageMeter({
  usage,
  loading,
}: {
  usage: ReturnType<typeof useAiChat>["usage"];
  loading: boolean;
}) {
  if (loading) {
    return <Spinner size={16} />;
  }
  if (!usage) return null;
  const { monthly } = usage;
  const overLimit = monthly.percentUsed >= 100;
  return (
    <span
      className="hidden h-9 items-center gap-2 rounded-[10px] px-2 text-[12px] tabular-nums text-muted sm:inline-flex"
      title={`IA: ${formatTokens(monthly.totalTokens)} de ${formatTokens(monthly.limit)} tokens usados este mês, ${Math.round(monthly.percentUsed)}%`}
    >
      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-surface-high" aria-hidden>
        <span
          className={`block h-full ${overLimit ? "bg-danger" : "bg-foreground"}`}
          style={{ width: `${monthlyProgress(monthly)}%` }}
        />
      </span>
      {Math.round(monthly.percentUsed)}%
    </span>
  );
}

function ChatMessage({
  message,
  portrait,
  copied,
  onCopy,
}: {
  message: AiChatMessage;
  portrait: string | null;
  copied: boolean;
  onCopy?: () => void;
}) {
  const isUser = message.role === "user";
  const hasText = message.content.trim().length > 0;

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-[18px] bg-surface-container px-4 py-2.5 sm:max-w-[75%]">
          {message.attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {message.attachments.map((attachment, index) => (
                <MessageAttachment key={index} attachment={attachment} />
              ))}
            </div>
          )}
          {hasText && (
            <p className="whitespace-pre-wrap text-[15.5px] leading-[1.5] text-foreground">{message.content}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3">
      <span className="mt-0.5 shrink-0" aria-hidden>
        <ReplyAvatar portrait={portrait} size={portrait ? 32 : 24} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="font-[family-name:var(--font-reading)] text-[16.5px] leading-[1.55] text-foreground">
          <AiChatReply text={message.content} />
        </div>
        {onCopy && (
          <button
            type="button"
            onClick={onCopy}
            className="mt-2 inline-flex h-7 items-center rounded-[8px] px-2 text-[12px] font-medium text-muted opacity-60 transition hover:bg-surface-low hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
          >
            {copied ? "Copiado" : "Copiar"}
          </button>
        )}
      </div>
    </div>
  );
}

/** The persona's portrait, or the Cognix logo for the default tutor. */
function ReplyAvatar({ portrait, size }: { portrait: string | null; size: number }) {
  if (!portrait) return <CognixLogo size={size} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static public portrait, like the tutors'
    <img src={portrait} alt="" width={size} height={size} className="shrink-0 rounded-full bg-surface-low object-contain" />
  );
}

function TypingIndicator({ portrait }: { portrait: string | null }) {
  return (
    <div className="flex items-center gap-3">
      <span className="shrink-0" aria-hidden>
        <ReplyAvatar portrait={portrait} size={portrait ? 32 : 24} />
      </span>
      <span className="flex items-center gap-1.5 py-1 text-[14px] text-muted">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted" />
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted [animation-delay:300ms]" />
        <span className="ml-1">Pensando…</span>
      </span>
    </div>
  );
}

function FileIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function AttachmentThumbnail({ attachment, className }: { attachment: AiChatAttachment; className: string }) {
  if (isImageAttachment(attachment)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- data URL preview
      <img
        src={`data:${attachment.mimeType};base64,${attachment.dataBase64}`}
        alt={attachment.name}
        className={className}
      />
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center bg-surface-container text-foreground ${className}`}
      aria-hidden
    >
      <FileIcon size={18} />
    </span>
  );
}

function MessageAttachment({ attachment }: { attachment: AiChatAttachment }) {
  if (isImageAttachment(attachment)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- data URL attachment
      <img
        src={`data:${attachment.mimeType};base64,${attachment.dataBase64}`}
        alt={attachment.name}
        className="max-h-[180px] max-w-full rounded-[12px] border border-border object-contain"
      />
    );
  }
  return (
    <span className="flex max-w-[220px] items-center gap-2 rounded-[10px] border border-border bg-surface px-2.5 py-2">
      <span className="shrink-0 text-foreground" aria-hidden>
        <FileIcon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-foreground">{attachment.name}</span>
        <span className="block text-[12px] text-muted">{formatAttachmentSize(attachment.sizeBytes)}</span>
      </span>
    </span>
  );
}

function PendingAttachment({
  attachment,
  onRemove,
}: {
  attachment: AiChatAttachment;
  onRemove: () => void;
}) {
  return (
    <div className="flex max-w-[230px] shrink-0 items-center gap-2 rounded-[12px] border border-border bg-surface p-1.5 pr-1">
      <AttachmentThumbnail attachment={attachment} className="h-9 w-9 rounded-[8px] border border-border object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-semibold text-foreground">{attachment.name}</span>
        <span className="block text-[11px] leading-[1.3] text-muted">
          {formatAttachmentSize(attachment.sizeBytes)}
        </span>
      </span>
      <button
        type="button"
        aria-label={`Remover ${attachment.name}`}
        onClick={onRemove}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[15px] text-muted transition hover:bg-surface-container hover:text-foreground"
      >
        ×
      </button>
    </div>
  );
}

function Composer({ chat, persona }: { chat: AiChatController; persona?: AiChatPersona }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(180, element.scrollHeight)}px`;
  }, [chat.input]);

  return (
    <div>
      {chat.error && (
        <div className="mb-2.5 flex items-start gap-3 rounded-[14px] border border-border bg-surface-low px-3.5 py-2.5">
          <p className="min-w-0 flex-1 text-[13.5px] leading-[1.4] text-danger">{chat.error}</p>
          <button
            type="button"
            disabled={chat.sending || chat.messages.length === 0}
            onClick={() => void chat.retry()}
            className="shrink-0 text-[13.5px] font-semibold text-foreground hover:underline disabled:opacity-45"
          >
            Tentar de novo
          </button>
        </div>
      )}
      {chat.notice && (
        <div className="mb-2.5">
          <MessageBox type="error">{chat.notice}</MessageBox>
        </div>
      )}

      {chat.pendingAttachments.length > 0 && (
        <div className={`mb-2 flex gap-2 overflow-x-auto pb-1 ${HIDDEN_SCROLLBAR}`}>
          {chat.pendingAttachments.map((attachment, index) => (
            <PendingAttachment
              key={index}
              attachment={attachment}
              onRemove={() => chat.removeAttachment(index)}
            />
          ))}
        </div>
      )}

      <div className="rounded-[22px] border border-border bg-surface px-3 py-2.5 transition focus-within:border-foreground">
        <div className="flex items-end gap-2">
          {!persona && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.txt,.md,.csv,image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  void chat.addFiles(files);
                }}
              />
              <button
                type="button"
                aria-label="Anexar foto ou arquivo"
                title="Anexar foto ou arquivo"
                disabled={chat.sending}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface-low hover:text-foreground disabled:opacity-45"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M21.44 11.05 12.25 20.24a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                </svg>
              </button>
            </>
          )}

          <textarea
            ref={textareaRef}
            value={chat.input}
            onChange={(event) => chat.setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (chat.canSend) void chat.send();
              }
            }}
            disabled={chat.sending}
            rows={1}
            placeholder={persona?.placeholder ?? "Pergunte alguma coisa"}
            aria-label={`Mensagem para o ${persona?.name ?? "Cognix"}`}
            className="min-h-[40px] min-w-0 flex-1 resize-none bg-transparent px-1 py-2 font-[family-name:var(--font-reading)] text-[16px] leading-[1.45] text-foreground outline-none placeholder:font-sans placeholder:text-[15.5px] placeholder:text-muted disabled:opacity-60"
          />

          <button
            type="button"
            aria-label="Enviar"
            title="Enviar"
            disabled={!chat.canSend}
            onClick={() => void chat.send()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition hover:opacity-85 disabled:cursor-not-allowed disabled:bg-surface-container disabled:text-muted"
          >
            {chat.sending ? (
              <Spinner size={18} />
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
            )}
          </button>
        </div>
      </div>
      <p className="mt-2 text-center text-[11.5px] text-muted">{AI_CHAT_WELCOME_NOTE}</p>
    </div>
  );
}
