import type {
  QuestionAlternative,
  QuestionItem,
  SubcategoryItem,
} from "@/src/modules/training/model/training-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ApiRecord = Record<string, any>;

export function normalizeSubcategoryItem(
  item: ApiRecord,
  fallbackDiscipline = "",
): SubcategoryItem {
  return {
    name: String(item.name ?? "").trim(),
    total: Number(item.total ?? 0),
    discipline: String(item.discipline ?? fallbackDiscipline).trim(),
  };
}

export function normalizeQuestion(
  row: ApiRecord,
  fallbackDiscipline = "",
  fallbackSubcategory = "",
): QuestionItem {
  const alternatives = extractAlternativesFromRow(row);

  return {
    id: Number(row.id ?? 0),
    statement: String(row.enunciado ?? row.statement ?? ""),
    alternatives,
    subcategory: String(row.subcategoria ?? row.subcategory ?? fallbackSubcategory),
    discipline: String(row.disciplina ?? row.discipline ?? fallbackDiscipline),
    year: row.ano ?? row.year ? Number(row.ano ?? row.year) : undefined,
    alternativesIntroduction: optionalText(row.introducao_alternativas ?? row.alternativesIntroduction),
    answerKey: extractAnswerKey(row.gabarito ?? row.answerKey, alternatives),
    tip: optionalText(row.dica ?? row.tip),
  };
}

function extractAlternativesFromRow(row: ApiRecord): QuestionAlternative[] {
  const keyed = ["a", "b", "c", "d", "e"]
    .map((key) => ({
      letter: key.toUpperCase(),
      text: optionalText(row[`alternativa_${key}`]) ?? "",
      fileUrl: optionalText(row[`alternativa_${key}_arquivo`]),
    }))
    .filter((alt) => alt.text.length > 0 || alt.fileUrl);

  if (keyed.length > 0) return keyed;

  if (Array.isArray(row.alternatives)) {
    const parsed = parseStructuredAlternatives(row.alternatives);
    if (parsed.length > 0) return parsed;
  }

  return parseAlternatives(String(row.alternativas ?? ""));
}

function parseAlternatives(raw: string): QuestionAlternative[] {
  const text = raw.trim();
  if (!text) return [];

  try {
    const decoded = JSON.parse(text);
    if (Array.isArray(decoded)) {
      return parseStructuredAlternatives(decoded);
    }
    if (decoded && typeof decoded === "object") {
      const parsed = Object.entries(decoded).map(([key, value], index) => ({
        letter: normalizeAlternativeLetter(key) ?? letterFromIndex(index),
        text: String(value ?? "").trim(),
      }));
      return parsed
        .filter((item) => item.text.length > 0)
        .sort((a, b) => a.letter.localeCompare(b.letter));
    }
  } catch {
    // Segue para os formatos textuais legados.
  }

  const byLine = text.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  if (byLine.length > 1) return buildIndexedAlternatives(byLine);

  const bySemicolon = text.split(";").map((item) => item.trim()).filter(Boolean);
  if (bySemicolon.length > 1) return buildIndexedAlternatives(bySemicolon);

  const normalized = text.replace(/\s+/g, " ").trim();
  const optionRegex = /([A-E])\s*[\).:\-]\s*(.*?)(?=\s+[A-E]\s*[\).:\-]\s*|$)/gi;
  const matches = [...normalized.matchAll(optionRegex)];
  if (matches.length > 1) {
    return matches
      .map((match) => ({
        letter: normalizeAlternativeLetter(match[1]) ?? "A",
        text: String(match[2] ?? "").trim(),
      }))
      .filter((item) => item.text.length > 0);
  }

  return buildIndexedAlternatives([text]);
}

function parseStructuredAlternatives(raw: unknown[]): QuestionAlternative[] {
  const parsed: QuestionAlternative[] = [];

  raw.forEach((item, index) => {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      const row = item as ApiRecord;
      const letter = normalizeAlternativeLetter(row.letter ?? row.id ?? row.key ?? row.label) ?? letterFromIndex(index);
      const text = optionalText(row.text ?? row.value ?? row.content) ?? "";
      const fileUrl = optionalText(row.fileUrl ?? row.file_url ?? row.arquivo ?? row.url);
      if (text.length > 0 || fileUrl) {
        parsed.push({ letter, text, fileUrl });
      }
      return;
    }

    const text = String(item ?? "").trim();
    if (text.length > 0) {
      parsed.push({ letter: letterFromIndex(index), text });
    }
  });

  return parsed;
}

function extractAnswerKey(
  raw: unknown,
  alternatives: QuestionAlternative[],
): string | undefined {
  const value = optionalText(raw);
  if (!value) return undefined;

  const direct = normalizeAlternativeLetter(value);
  if (direct) return direct;

  const numeric = Number(value);
  if (Number.isInteger(numeric) && numeric > 0 && numeric <= 26) {
    return String.fromCharCode(64 + numeric);
  }

  const letterMatch = /(?:alternativa|opcao|option)?\s*([A-Z])(?:\b|[\).:\-])/i.exec(value);
  const matchedLetter = normalizeAlternativeLetter(letterMatch?.[1]);
  if (matchedLetter) return matchedLetter;

  const normalizedAnswer = normalizeComparableText(value);
  return alternatives.find((alternative) => {
    return normalizeComparableText(alternative.text) === normalizedAnswer;
  })?.letter;
}

function buildIndexedAlternatives(values: string[]): QuestionAlternative[] {
  return values.map((text, index) => ({ letter: letterFromIndex(index), text }));
}

function letterFromIndex(index: number): string {
  const normalizedIndex = Math.min(Math.max(index, 0), 25);
  return String.fromCharCode(65 + normalizedIndex);
}

function normalizeAlternativeLetter(raw: unknown): string | undefined {
  const value = optionalText(raw)?.toUpperCase();
  if (!value) return undefined;
  if (value.length === 1 && /^[A-Z]$/.test(value)) return value;
  return /\b([A-Z])\b/.exec(value)?.[1];
}

function normalizeComparableText(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

function optionalText(raw: unknown): string | undefined {
  const value = raw?.toString().trim();
  return value ? value : undefined;
}
