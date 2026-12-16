"use client";

import { api } from "@/src/lib/api-client";
import { parseSummaryData, type SummaryData } from "@/src/modules/summaries/model/summary-types";

/** `GET /summaries/personal?discipline=&subcategory=&auto_generate=true` (lib/services/summaries/requests.dart). */
export async function fetchPersonalSummary({
  discipline,
  subcategory,
}: {
  discipline: string;
  subcategory: string;
}): Promise<SummaryData> {
  const params = new URLSearchParams({
    discipline,
    subcategory,
    auto_generate: "true",
  });
  const payload = await api.get<unknown>(`/summaries/personal?${params}`);
  return parseSummaryData(payload, discipline, subcategory);
}
