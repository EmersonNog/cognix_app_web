import { api } from "@/src/lib/api-client";
import {
  parseWritingChecklist,
  parseWritingFeedback,
  parseWritingImageScanResult,
  parseWritingSubmissionDetail,
  parseWritingSubmissionsData,
  parseWritingThemesData,
  type WritingChecklistItem,
  type WritingDraft,
  type WritingFeedback,
  type WritingImageScanResult,
  type WritingSubmissionDetail,
  type WritingSubmissionsData,
  type WritingThemesData,
} from "@/src/modules/writing/model/writing-types";

const ANALYZE_TIMEOUT_MS = 45_000;
const CHECK_TIMEOUT_MS = 30_000;
const SCAN_TIMEOUT_MS = 75_000;

export async function fetchWritingThemes({
  category,
  search,
  limit = 10,
  offset = 0,
}: {
  category?: string | null;
  search?: string | null;
  limit?: number;
  offset?: number;
} = {}): Promise<WritingThemesData> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (category?.trim()) params.set("category", category.trim());
  if (search?.trim()) params.set("search", search.trim());
  const payload = await api.get<unknown>(`/writing/themes?${params}`);
  return parseWritingThemesData(payload);
}

export async function fetchWritingSubmissions({
  limit = 5,
  offset = 0,
}: { limit?: number; offset?: number } = {}): Promise<WritingSubmissionsData> {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  const payload = await api.get<unknown>(`/writing/submissions?${params}`);
  return parseWritingSubmissionsData(payload);
}

export async function fetchWritingSubmissionDetail(
  submissionId: number,
  { versionsLimit = 5, versionsOffset = 0 }: { versionsLimit?: number; versionsOffset?: number } = {},
): Promise<WritingSubmissionDetail> {
  const params = new URLSearchParams({
    versions_limit: String(versionsLimit),
    versions_offset: String(versionsOffset),
  });
  const payload = await api.get<unknown>(`/writing/submissions/${submissionId}?${params}`);
  return parseWritingSubmissionDetail(payload);
}

export async function analyzeWritingDraft(draft: WritingDraft): Promise<WritingFeedback> {
  const payload = await api.post<unknown>(
    "/writing/analyze",
    {
      ...(draft.submissionId != null ? { submission_id: draft.submissionId } : {}),
      theme: {
        id: draft.theme.id,
        title: draft.theme.title,
        category: draft.theme.category,
        description: draft.theme.description,
        keywords: draft.theme.keywords,
      },
      thesis: draft.thesis,
      repertoire: draft.repertoire,
      argument_one: draft.argumentOne,
      argument_two: draft.argumentTwo,
      intervention: draft.intervention,
      final_text: draft.finalText,
    },
    { signal: AbortSignal.timeout(ANALYZE_TIMEOUT_MS) },
  );
  return parseWritingFeedback(payload);
}

export async function checkWritingOutline(draft: WritingDraft): Promise<WritingChecklistItem[]> {
  const payload = await api.post<unknown>(
    "/writing/check",
    {
      theme: {
        id: draft.theme.id,
        title: draft.theme.title,
        category: draft.theme.category,
        description: draft.theme.description,
        keywords: draft.theme.keywords,
      },
      thesis: draft.thesis,
      repertoire: draft.repertoire,
      argument_one: draft.argumentOne,
      argument_two: draft.argumentTwo,
      intervention: draft.intervention,
      final_text: draft.finalText,
    },
    { signal: AbortSignal.timeout(CHECK_TIMEOUT_MS) },
  );
  return parseWritingChecklist(payload);
}

export async function scanWritingImage(file: File): Promise<WritingImageScanResult> {
  const imageBase64 = await fileToBase64(file);
  const mimeType = resolveImageMimeType(file);
  const payload = await api.post<unknown>(
    "/writing/scan-image",
    { image_base64: imageBase64, mime_type: mimeType },
    { signal: AbortSignal.timeout(SCAN_TIMEOUT_MS) },
  );
  return parseWritingImageScanResult(payload);
}

function resolveImageMimeType(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

async function fileToBase64(file: File): Promise<string> {
  const { promise, resolve, reject } = Promise.withResolvers<string>();
  const reader = new FileReader();
  reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
  reader.onload = () => {
    const result = typeof reader.result === "string" ? reader.result : "";
    const comma = result.indexOf(",");
    resolve(comma >= 0 ? result.slice(comma + 1) : result);
  };
  reader.readAsDataURL(file);
  return promise;
}
