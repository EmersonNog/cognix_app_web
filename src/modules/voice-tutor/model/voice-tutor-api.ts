import { api, ApiError } from "@/src/lib/api-client";
import { isJsonObject } from "@/src/lib/json";
import {
  questionRequestJson,
  requestHistory,
  roundRequestJson,
  type VoiceTutorId,
  type VoiceTutorMessage,
  type VoiceTutorQuestionHelp,
  type VoiceTutorRoundContext,
  type VoiceTutorStatus,
} from "@/src/modules/voice-tutor/model/voice-tutor-types";

/** How long the natural voice may take before the browser voice speaks instead. */
export const SPEECH_TIMEOUT_MS = 8000;

function nullableInt(raw: unknown): number | null {
  const value = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? ""), 10);
  return Number.isFinite(value) ? Math.trunc(value) : null;
}

export function parseVoiceTutorStatus(payload: unknown): VoiceTutorStatus {
  const body = isJsonObject(payload) ? payload : {};
  const hasFullAccess = body.has_full_access === true;
  return {
    hasFullAccess,
    limitPeriod: body.limit_period === "month" ? "month" : body.limit_period === "day" ? "day" : hasFullAccess ? "month" : "day",
    limitSeconds: nullableInt(body.limit_seconds),
    usedSeconds: nullableInt(body.used_seconds) ?? 0,
    remainingSeconds: nullableInt(body.remaining_seconds),
  };
}

export async function fetchVoiceTutorStatus(): Promise<VoiceTutorStatus> {
  return parseVoiceTutorStatus(await api.get<unknown>("/voice-tutor/status"));
}

export type VoiceTutorLimitKind = "dailyVoice" | "monthlyVoice" | "monthlyAi";

/** A usage limit the student hit, with the server's friendly message. */
export class VoiceTutorLimitError extends Error {
  constructor(
    public readonly kind: VoiceTutorLimitKind,
    message: string,
  ) {
    super(message);
    this.name = "VoiceTutorLimitError";
  }
}

function limitFromApiError(error: ApiError): VoiceTutorLimitError | null {
  const message = error.userMessage ?? "";
  if (error.code === "voice_monthly_limit") return new VoiceTutorLimitError("monthlyVoice", message);
  if (error.code === "voice_daily_limit" || error.status === 402) return new VoiceTutorLimitError("dailyVoice", message);
  if (error.code === "ai_monthly_limit") return new VoiceTutorLimitError("monthlyAi", message);
  return null;
}

export interface VoiceTutorTurnReply {
  reply: string;
  usedSeconds: number;
  remainingSeconds: number | null;
}

/** One turn; throws `VoiceTutorLimitError` when a usage limit was hit. */
export async function sendVoiceTutorTurn({
  messages,
  audioSeconds,
  tutor,
  round,
  question,
}: {
  messages: readonly VoiceTutorMessage[];
  /** The student's speech only; the server adds the reply's length. */
  audioSeconds: number;
  tutor: VoiceTutorId;
  round: VoiceTutorRoundContext | null;
  question: VoiceTutorQuestionHelp | null;
}): Promise<VoiceTutorTurnReply> {
  try {
    const payload = await api.post<unknown>(
      "/voice-tutor/turn",
      {
        messages: requestHistory(messages).map((message) => ({ role: message.role, content: message.content })),
        audio_seconds: Math.round(audioSeconds * 10) / 10,
        tutor,
        ...(round ? { round: roundRequestJson(round) } : {}),
        ...(question ? { question: questionRequestJson(question) } : {}),
      },
      { signal: AbortSignal.timeout(45_000) },
    );
    const body = isJsonObject(payload) ? payload : {};
    return {
      reply: String(body.reply ?? "").trim(),
      usedSeconds: nullableInt(body.used_seconds) ?? 0,
      remainingSeconds: nullableInt(body.remaining_seconds),
    };
  } catch (error: unknown) {
    if (error instanceof ApiError) throw limitFromApiError(error) ?? error;
    throw error;
  }
}

export interface VoiceTutorSpeechAudio {
  blob: Blob;
  durationMs: number;
}

/** The tutor's natural voice (Google TTS on the API) for one sentence. */
export async function fetchVoiceTutorSpeech({
  text,
  tutor,
  voice,
  speed,
}: {
  text: string;
  tutor: VoiceTutorId;
  voice: string;
  speed: number;
}): Promise<VoiceTutorSpeechAudio> {
  const response = await api.postForResponse(
    "/voice-tutor/speech",
    { text, tutor, voice, speed: Math.round(speed * 100) / 100 },
    { signal: AbortSignal.timeout(SPEECH_TIMEOUT_MS) },
  );
  const seconds = Number.parseFloat(response.headers.get("x-audio-duration") ?? "");
  const blob = await response.blob();
  if (blob.size === 0 || !Number.isFinite(seconds) || seconds <= 0) throw new Error("Invalid voice tutor speech response");
  return { blob, durationMs: Math.round(seconds * 1000) };
}
