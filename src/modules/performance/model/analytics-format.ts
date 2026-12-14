import type {
  AnalyticsMonth,
  AnalyticsTrend,
  AnalyticsTrendPoint,
} from "@/src/modules/performance/model/analytics-types";

/** Same wording as the app's performance_format.dart. */

const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/** Calendar header, weeks starting on Sunday. */
export const CALENDAR_WEEKDAYS = WEEKDAY_SHORT;

const MONTH_NAMES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const pad2 = (value: number) => String(value).padStart(2, "0");

/** "Seg", "Ter"… */
function weekdayLabel(date: Date): string {
  return WEEKDAY_SHORT[date.getDay()];
}

/** "novembro de 2026". */
export function monthLabel({ year, month }: AnalyticsMonth): string {
  return `${MONTH_NAMES[month - 1]} de ${year}`;
}

/** "24/11". */
function dayMonthLabel(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
}

/** 1–4 for the calendar quarter of `date`. */
function quarterOf(date: Date): number {
  return Math.floor(date.getMonth() / 3) + 1;
}

/** "21.953": thousands separated by dots. */
export function formatCount(value: number): string {
  const digits = String(Math.abs(Math.trunc(value)));
  let out = value < 0 ? "-" : "";
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += ".";
    out += digits[i];
  }
  return out;
}

export function difficultyLabel(level: string): string {
  if (level === "facil") return "Fácil";
  if (level === "medio") return "Médio";
  if (level === "dificil") return "Difícil";
  return level;
}

const SKILL_LABELS: Record<string, string> = {
  interpretacao: "Interpretação",
  teoria: "Teoria",
  calculo: "Cálculo",
  formulas: "Fórmulas",
  raciocinio: "Raciocínio lógico",
};

export function skillLabel(skill: string): string {
  return SKILL_LABELS[skill] ?? skill;
}

/** "12h 35min", "5min 02s", "40s"; zero is "0min". */
export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "0min";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) return `${hours}h ${pad2(minutes)}min`;
  if (minutes > 0) return `${minutes}min ${pad2(secs)}s`;
  return `${secs}s`;
}

/** "67%", rounded half up like Dart's round(). */
export function formatPercent(value: number): string {
  return `${Math.sign(value) * Math.round(Math.abs(value))}%`;
}

/** "3,5" or "4": one decimal with a comma, dropped when whole. */
export function formatDecimal(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(1).replace(".", ",");
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${pluralForm}`;
}

/** "em cada um dos últimos 7 dias", "semana a semana, desde o começo"… */
export function trendSpan(trend: AnalyticsTrend): string {
  switch (trend.granularity) {
    case "day":
      return `em cada um dos últimos ${trend.points.length} dias`;
    case "week":
      return "semana a semana, desde o começo";
    case "month":
      return "mês a mês, desde o começo";
    case "quarter":
      return "trimestre a trimestre, desde o começo";
  }
}

/**
 * Axis label: weekday for a 7-day chart, "dd/MM" for 30 days and weeks,
 * "jan/27" for months, "1º tri/27" for quarters.
 */
export function trendAxisLabel(trend: AnalyticsTrend, point: AnalyticsTrendPoint): string {
  const year = pad2(point.start.getFullYear() % 100);
  switch (trend.granularity) {
    case "month":
      return `${MONTH_NAMES[point.start.getMonth()].slice(0, 3)}/${year}`;
    case "quarter":
      return `${quarterOf(point.start)}º tri/${year}`;
    case "day":
      if (trend.points.length <= 7) return weekdayLabel(point.start);
      return dayMonthLabel(point.start);
    case "week":
      return dayMonthLabel(point.start);
  }
}

/** "Ter, 24/11", "Semana de 16/11", "novembro de 2026", "1º trimestre de 2027". */
export function trendPointName(trend: AnalyticsTrend, point: AnalyticsTrendPoint): string {
  switch (trend.granularity) {
    case "day":
      return `${weekdayLabel(point.start)}, ${dayMonthLabel(point.start)}`;
    case "week":
      return `Semana de ${dayMonthLabel(point.start)}`;
    case "month":
      return monthLabel({ year: point.start.getFullYear(), month: point.start.getMonth() + 1 });
    case "quarter":
      return `${quarterOf(point.start)}º trimestre de ${point.start.getFullYear()}`;
  }
}
