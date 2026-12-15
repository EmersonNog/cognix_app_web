import { api } from "@/src/lib/api-client";
import type {
  HomeRecommendationItem,
  HomeRecommendationsData,
} from "@/src/modules/dashboard/model/dashboard-types";
import { normalizeProfile } from "@/src/modules/profile/model/profile-normalizers";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

export function fetchProfile(): Promise<ProfileScoreData> {
  return api.get<ApiRecord>("/users/profile").then(normalizeProfile);
}

function normalizeRecommendationItem(raw: ApiRecord): HomeRecommendationItem {
  return {
    title: String(raw.title ?? "").trim(),
    discipline: String(raw.discipline ?? "").trim(),
    subcategory: String(raw.subcategory ?? "").trim(),
    description: String(raw.description ?? "").trim(),
    badgeLabel: String(raw.badge_label ?? raw.badgeLabel ?? "Moderado").trim(),
    badgeTone: String(raw.badge_tone ?? raw.badgeTone ?? "moderate").trim(),
    countLabel: String(raw.count_label ?? raw.countLabel ?? "").trim(),
    reasonLabel: String(raw.reason_label ?? raw.reasonLabel ?? "").trim(),
    source: String(raw.source ?? "").trim(),
    accuracyPercent: raw.accuracy_percent != null
      ? Number(raw.accuracy_percent)
      : raw.accuracyPercent != null
        ? Number(raw.accuracyPercent)
        : undefined,
    totalAttempts: Number(raw.total_attempts ?? raw.totalAttempts ?? 0),
    totalQuestions: Number(raw.total_questions ?? raw.totalQuestions ?? 0),
    kind: raw.kind === "random" ? "random" : "subject",
    tema: String(raw.tema ?? "").trim() || null,
  };
}

export function fetchRecommendations(): Promise<HomeRecommendationsData> {
  return api
    .get<{ title: string; subtitle: string; items: ApiRecord[] }>("/users/recommendations")
    .then((res) => ({
      title: String(res.title ?? "").trim() || "Recomendado para Hoje",
      subtitle: String(res.subtitle ?? "").trim() || "Sem recomendações disponíveis por enquanto.",
      items: (res.items ?? [])
        .map(normalizeRecommendationItem)
        .filter((item) => item.title.length > 0 && (item.kind === "random" || item.discipline.length > 0)),
    }));
}
