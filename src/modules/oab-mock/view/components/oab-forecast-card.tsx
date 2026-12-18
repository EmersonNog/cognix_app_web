import type { ReactNode } from "react";
import type { OabForecast } from "@/src/modules/oab-mock/model/oab-mock-types";

/** The 1st phase has 80 questions: the scale the range is drawn on. */
const SCALE = 80;

/**
 * Previsão de acertos (Mentoria and the simulado result): the API's sentence
 * ("Hoje você faria entre 38 e 46 acertos. Precisa de 40."), the range on the
 * 0–80 scale with the pass mark, the trend against 30 days ago and the three
 * matérias that would raise the score the most. Without enough answers it
 * says what is missing instead. The disclaimer always stays: no promises.
 */
export function OabForecastCard({ forecast, action }: { forecast: OabForecast; action?: ReactNode }) {
  if (forecast.status === "insufficient_data") {
    return (
      <div>
        <p className="text-[17px] leading-[1.4] text-foreground">{forecast.text}</p>
        {forecast.missingWeight > 0 && (
          <p className="mt-1.5 text-[15px] leading-[1.45] text-muted">
            Responda também matérias que valem mais {forecast.missingWeight}{" "}
            {forecast.missingWeight === 1 ? "questão" : "questões"} da prova
            {forecast.suggestedSubjects.length > 0 ? `, como ${joinNames(forecast.suggestedSubjects)}.` : "."}
          </p>
        )}
        <p className="mt-2 text-[13px] leading-[1.4] text-muted">
          A previsão usa as suas respostas de questões da OAB dos últimos 90 dias. {forecast.disclaimer}
        </p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    );
  }

  const { low, high, passMark } = forecast;
  const pct = (value: number) => `${(Math.max(0, Math.min(SCALE, value)) / SCALE) * 100}%`;

  return (
    <div>
      <p className="text-[17px] leading-[1.4] text-foreground">{forecast.text}</p>

      {/* The 0–80 scale: the range as a marca-texto band, the pass mark as an ink tick. */}
      <div className="mt-4" aria-hidden>
        <div className="relative h-3 rounded-full bg-surface-high">
          <span
            className="absolute inset-y-0 rounded-full bg-highlight ring-1 ring-foreground/20"
            style={{ left: pct(low), width: `max(6px, calc(${pct(high)} - ${pct(low)}))` }}
          />
          <span className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground" style={{ left: pct(passMark) }} />
        </div>
        <div className="relative mt-1.5 h-4 text-[12px] tabular-nums text-muted">
          <span className="absolute left-0">0</span>
          <span className="absolute -translate-x-1/2 font-semibold text-foreground" style={{ left: pct(passMark) }}>
            {passMark}
          </span>
          <span className="absolute right-0">{SCALE}</span>
        </div>
      </div>

      {forecast.trendText && <p className="mt-3 text-[14px] text-muted">Tendência: {forecast.trendText}</p>}

      {forecast.focus.length > 0 && (
        <div className="mt-4">
          <p className="text-[14px] font-semibold text-foreground">O que mais sobe a sua nota</p>
          <ul className="mt-1">
            {forecast.focus.map((item) => (
              <li
                key={item.subject}
                className="flex items-baseline justify-between gap-3 border-b border-border py-2.5 last:border-b-0"
              >
                <span className="min-w-0 truncate text-[15px] text-foreground">{item.subject}</span>
                <span className="shrink-0 text-[13px] tabular-nums text-muted">
                  {item.officialCount} na prova · {item.accuracy}% de acerto
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3 text-[13px] leading-[1.4] text-muted">{forecast.disclaimer}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** "A, B e C". */
function joinNames(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}
