/** This month's AI token usage against the plan limit (lib/services/ai_usage/models.dart). */
export type AiUsageMonthly = {
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  requests: number;
  limit: number;
  percentUsed: number;
};

/** `GET /ai/usage`: lifetime totals plus the current month. */
export type AiUsageSummary = {
  totalTokens: number;
  firstRecordedAt: Date | null;
  monthly: AiUsageMonthly;
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function asNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function asInt(value: unknown): number {
  return Math.trunc(asNumber(value));
}

/** API timestamps without a zone are UTC (parseApiDateTime in the app). */
function asDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const raw = value.trim();
  const hasZone = raw.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(raw);
  const date = new Date(hasZone ? raw : `${raw}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseAiUsageSummary(payload: unknown): AiUsageSummary {
  const body = asRecord(payload);
  const monthly = asRecord(body.monthly);
  return {
    totalTokens: asInt(body.total_tokens),
    firstRecordedAt: asDate(body.first_recorded_at),
    monthly: {
      totalTokens: asInt(monthly.total_tokens),
      inputTokens: asInt(monthly.input_tokens),
      outputTokens: asInt(monthly.output_tokens),
      requests: asInt(monthly.requests),
      limit: asInt(monthly.limit),
      percentUsed: asNumber(monthly.percent_used),
    },
  };
}

/** Share of the monthly limit already used, 0–100 (AiUsageMonthly.progress). */
export function monthlyProgress(monthly: AiUsageMonthly): number {
  return monthly.limit > 0 ? Math.min(100, Math.max(0, (monthly.totalTokens / monthly.limit) * 100)) : 0;
}

/** "950", "12,5 mil", "1 mi" (_tokens in profile_details_screen.dart). */
export function formatTokens(tokens: number): string {
  const scaled = (value: number, unit: string) => {
    const text = value.toFixed(1);
    const trimmed = text.endsWith(".0") ? text.slice(0, -2) : text;
    return `${trimmed.replace(".", ",")} ${unit}`;
  };
  if (tokens >= 1_000_000) return scaled(tokens / 1_000_000, "mi");
  if (tokens >= 1000) return scaled(tokens / 1000, "mil");
  return `${tokens}`;
}

/** dd/mm/aaaa in local time. */
export function formatUsageDate(value: Date): string {
  const day = String(value.getDate()).padStart(2, "0");
  const month = String(value.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${value.getFullYear()}`;
}
