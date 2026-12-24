import type { OabMockQuestion } from "@/src/modules/oab-mock/model/oab-mock-types";

/**
 * Folha de respostas: the numbered grid. Answered numbers are ink-filled (with the
 * letter), "para revisar" ones carry a marca-texto corner, the current one a
 * ring. Tapping a number opens that question.
 */
export function OabMockAnswerSheet({
  questions,
  answers,
  flagged,
  currentIndex,
  onSelect,
}: {
  questions: OabMockQuestion[];
  answers: Record<number, string>;
  flagged: ReadonlySet<number>;
  currentIndex: number;
  onSelect: (index: number) => void;
}) {
  const answered = questions.filter((item) => answers[item.question.id]).length;
  const flaggedCount = questions.filter((item) => flagged.has(item.question.id)).length;

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
        <span className="tabular-nums">
          <span className="font-semibold text-foreground">{answered}</span> de {questions.length} respondidas
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-highlight ring-1 ring-foreground/30" aria-hidden />
          {flaggedCount} para revisar
        </span>
      </div>
      <ol className="grid grid-cols-8 gap-1.5 sm:grid-cols-10" aria-label="Folha de respostas">
        {questions.map((item, index) => {
          const letter = answers[item.question.id];
          const isFlagged = flagged.has(item.question.id);
          const current = index === currentIndex;
          const state = [
            `Questão ${item.number}`,
            letter ? `marcada ${letter}` : "em branco",
            isFlagged ? "para revisar" : null,
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <li key={item.question.id}>
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-label={state}
                aria-current={current ? "step" : undefined}
                title={state}
                className={`relative flex h-10 w-full flex-col items-center justify-center rounded-[10px] border text-[13px] font-semibold leading-none tabular-nums transition ${
                  letter
                    ? "border-foreground bg-foreground text-background"
                    : "border-border text-foreground hover:bg-surface-low"
                } ${current ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""}`}
              >
                <span>{item.number}</span>
                {letter && <span className="mt-0.5 text-[10.5px] font-bold opacity-80">{letter}</span>}
                {isFlagged && (
                  <span
                    className="absolute right-0 top-0 h-2.5 w-2.5 rounded-bl-[6px] rounded-tr-[9px] bg-highlight ring-1 ring-foreground/30"
                    aria-hidden
                  />
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
