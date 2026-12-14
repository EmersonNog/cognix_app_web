/** The API sends level names as plain keys ("Em Evolucao"); show them like the app (profile_format.dart). */
const LEVEL_LABELS: Record<string, string> = {
  iniciante: "Iniciante",
  "em evolucao": "Em evolução",
  dedicado: "Dedicado",
  avancado: "Avançado",
  "academico avancado": "Acadêmico avançado",
};

export function levelLabel(level: string): string {
  const key = level
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  return LEVEL_LABELS[key] ?? level;
}
