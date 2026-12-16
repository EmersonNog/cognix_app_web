/**
 * Web twin of the app's AI chat (`GET /ai/chat`/`POST /ai/chat`,
 * `lib/services/ai_chat/models.dart` and `parsers.dart`).
 */
export type AiChatRole = "user" | "assistant";

export interface AiChatAttachment {
  name: string;
  mimeType: string;
  dataBase64: string;
  sizeBytes: number;
}

export interface AiChatMessage {
  role: AiChatRole;
  content: string;
  createdAt: Date;
  attachments: AiChatAttachment[];
}

type ApiRecord = Record<string, unknown>;

function record(value: unknown): ApiRecord {
  return typeof value === "object" && value !== null ? (value as ApiRecord) : {};
}

function trimmed(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length > 0 ? text : null;
}

function parseRole(raw: unknown): AiChatRole | null {
  const value = trimmed(raw)?.toLowerCase();
  if (value === "user") return "user";
  if (value === "assistant" || value === "ai" || value === "ia") return "assistant";
  return null;
}

function parseApiDateTime(raw: unknown): Date | null {
  const value = trimmed(raw);
  if (!value) return null;
  const normalized = value.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function extractMessagePayload(payload: ApiRecord): unknown {
  const message = payload.message;
  if (typeof message === "object" && message !== null) return message;
  if (typeof message === "string" && message.trim()) return message;

  const choices = payload.choices;
  if (Array.isArray(choices)) {
    for (const rawChoice of choices) {
      const choice = record(rawChoice);
      const choiceMessage = choice.message;
      if (typeof choiceMessage === "object" && choiceMessage !== null) return choiceMessage;
      if (typeof choiceMessage === "string" && choiceMessage.trim()) return choiceMessage;
      const text = trimmed(choice.text) ?? trimmed(choice.content) ?? trimmed(choice.answer);
      if (text) return text;
    }
  }
  return payload;
}

function messageContent(raw: unknown): string | null {
  if (typeof raw === "string") return trimmed(raw);
  const body = record(raw);
  return trimmed(body.content) ?? trimmed(body.text) ?? trimmed(body.reply) ?? trimmed(body.answer);
}

export function parseAiChatReply(payload: unknown): AiChatMessage {
  const body = record(payload);
  const messagePayload = extractMessagePayload(body);
  const messageRecord = record(messagePayload);
  const role = parseRole(messageRecord.role) ?? "assistant";
  const content =
    messageContent(messagePayload) ??
    trimmed(body.reply) ??
    trimmed(body.answer) ??
    trimmed(body.content) ??
    trimmed(body.text) ??
    "Não consegui gerar uma resposta agora.";
  const createdAt =
    parseApiDateTime(messageRecord.created_at) ??
    parseApiDateTime(body.created_at) ??
    new Date();

  return { role, content, createdAt, attachments: [] };
}

export function messageToRequestJson(message: AiChatMessage) {
  return {
    role: message.role,
    content: message.content,
    ...(message.attachments.length > 0
      ? {
          attachments: message.attachments.map((attachment) => ({
            name: attachment.name,
            mime_type: attachment.mimeType,
            data_base64: attachment.dataBase64,
            size_bytes: attachment.sizeBytes,
          })),
        }
      : {}),
  };
}

const MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
  md: "text/markdown",
  csv: "text/csv",
  txt: "text/plain",
};

export const SUPPORTED_ATTACHMENT_MIME_TYPES = new Set(Object.values(MIME_BY_EXTENSION));

export function mimeTypeFromName(name: string): string {
  const extension = name.toLowerCase().trim().split(".").pop() ?? "";
  return MIME_BY_EXTENSION[extension] ?? "application/octet-stream";
}

export function isSupportedAttachmentMime(mimeType: string): boolean {
  return SUPPORTED_ATTACHMENT_MIME_TYPES.has(mimeType.toLowerCase().trim());
}

export function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`;
}

export function isImageAttachment(attachment: Pick<AiChatAttachment, "mimeType">): boolean {
  return attachment.mimeType.toLowerCase().startsWith("image/");
}

export function buildGreeting(userName?: string | null): string {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const trimmedName = userName?.trim();
  if (!trimmedName) return `${greeting}.`;
  if (trimmedName.toLowerCase().includes("usu")) return `${greeting}.`;
  return `${greeting},\n${trimmedName.split(/\s+/)[0]}.`;
}

export const AI_CHAT_SUGGESTIONS = [
  {
    label: "Explicar matéria",
    prompt: "Explique uma matéria de forma simples, com exemplo e passo a passo.",
  },
  {
    label: "Resolver questão",
    prompt: "Me ajude a resolver uma questão mostrando o raciocínio.",
  },
  {
    label: "Revisar para prova",
    prompt: "Monte uma revisão rápida para uma prova com os pontos mais importantes.",
  },
  {
    label: "Tirar dúvida",
    prompt: "Tenho uma dúvida e quero uma explicação direta com exemplos.",
  },
] as const;

export const AI_CHAT_WELCOME_NOTE = "O Cognix pode errar. Confira o que for importante.";
export const AI_CHAT_MAX_PENDING_ATTACHMENTS = 3;
export const AI_CHAT_MAX_ATTACHMENT_BYTES = 6 * 1024 * 1024;
