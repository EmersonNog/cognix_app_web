import Link from "next/link";
import { AnswerBubble } from "@/src/modules/training/view/components/training-session-answer-bubble";
import { isImageUrl } from "@/src/modules/training/view/components/training-session-content";
import { SectionTitle, Stat, StatRow, buttonClass } from "@/src/shared/view/components/cognix-ui";
import type { AttemptResult, QuestionItem } from "@/src/modules/training/model/training-types";

/** Up to this many questions the answer sheet fits on screen; longer ones get a strip. */
const INLINE_GABARITO_LIMIT = 20;

/** First text lines of a statement, without image URLs. */
function statementPreview(statement: string): string {
  return statement
    .split(/\r?\n/)
    .filter((line) => !isImageUrl(line.trim()))
    .join(" ")
    .trim();
}

/** Flat result view (training_results_screen.dart): big score, gabarito, hairline stats. */
export function SessionResult({
  disciplina,
  subcategoria,
  totalCorrect,
  totalAnswered,
  questions,
  results,
  onRetry,
}: {
  disciplina: string;
  subcategoria: string;
  totalCorrect: number;
  totalAnswered: number;
  questions: QuestionItem[];
  results: Record<number, AttemptResult>;
  onRetry: () => void;
}) {
  const outcomes: (boolean | null)[] = questions.map((q) => results[q.id]?.is_correct ?? null);
  const wrongCount = outcomes.filter((o) => o === false).length;
  const blankCount = outcomes.filter((o) => o === null).length;
  const pct = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
  const title =
    !subcategoria.trim() || subcategoria === disciplina ? disciplina : `Simulado de ${subcategoria}`;
  const retryHref = `/treino/sessao?disciplina=${encodeURIComponent(disciplina)}&subcategoria=${encodeURIComponent(subcategoria)}`;

  return (
    <div className="mx-auto max-w-2xl pt-6 sm:pt-12">
      <p className="text-[64px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-foreground">
        {totalCorrect} de {questions.length}
      </p>
      <p className="mt-3 text-[17px] leading-[1.4] text-muted">{title}</p>

      {outcomes.length > 0 && outcomes.length <= INLINE_GABARITO_LIMIT && (
        <div
          className="mt-12 grid grid-cols-5 justify-items-center gap-y-6 pl-3 sm:grid-cols-10"
          aria-label={`Gabarito: ${totalCorrect} acertos, ${wrongCount} erros${blankCount > 0 ? `, ${blankCount} em branco` : ""}`}
          role="img"
        >
          {outcomes.map((outcome, i) => (
            <AnswerBubble
              key={questions[i].id}
              label={String(i + 1)}
              width={44}
              markedWhenWrong={false}
              penVariant={i}
              state={outcome === true ? "correct" : outcome === false ? "wrong" : "empty"}
            />
          ))}
        </div>
      )}

      {outcomes.length > INLINE_GABARITO_LIMIT && (
        <div className="mt-10">
          <div
            role="img"
            aria-label={`Gabarito: ${totalCorrect} acertos, ${wrongCount} erros${blankCount > 0 ? `, ${blankCount} em branco` : ""}`}
            className="flex h-7 w-full overflow-hidden border border-foreground dark:border-transparent"
          >
            {outcomes.map((outcome, i) => (
              <span
                key={questions[i].id}
                className={`h-full min-w-0 flex-1 ${outcome === true ? "bg-highlight" : outcome === false ? "bg-danger" : "bg-surface-high"}`}
              />
            ))}
          </div>
          <p className="mt-3 text-[15px] text-muted">
            {totalCorrect} {totalCorrect === 1 ? "acerto" : "acertos"}, {wrongCount} {wrongCount === 1 ? "erro" : "erros"}
            {blankCount > 0 && `, ${blankCount} em branco`}
          </p>
        </div>
      )}

      <div className="mt-11 border-t border-border pt-6">
        <StatRow>
          <Stat value={totalCorrect} label="Acertos" />
          <Stat value={wrongCount} label="Erros" />
          <Stat value={pct} suffix="%" label="Aproveitamento" />
        </StatRow>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link href={retryHref} onClick={onRetry} className={buttonClass({ block: true })}>
          Refazer simulado
        </Link>
        <Link href="/treino" className={buttonClass({ variant: "outline", block: true })}>
          Outras áreas
        </Link>
      </div>

      {questions.length > 0 && (
        <section className="mt-12">
          <SectionTitle title="Questões" count={questions.length} />
          <ol>
            {questions.map((q, i) => {
              const r = results[q.id];
              const outcome = r?.is_correct ?? null;
              return (
                <li key={q.id} className="flex items-start gap-4 border-b border-border py-4 last:border-b-0">
                  <span className="w-6 shrink-0 pt-0.5 text-right text-[15px] font-semibold tabular-nums text-muted">
                    {i + 1}
                  </span>
                  <p className="line-clamp-2 min-w-0 flex-1 font-[family-name:var(--font-reading)] text-[15px] leading-[1.5] text-foreground">
                    {statementPreview(q.statement)}
                  </p>
                  <span className="shrink-0 pt-0.5 text-[15px] font-semibold tabular-nums">
                    {r ? (
                      <>
                        <span className={outcome === true ? "text-success" : outcome === false ? "text-danger" : "text-foreground"}>
                          {r.selected_letter}
                        </span>
                        {outcome === false && r.correct_letter && (
                          <span className="text-success"> → {r.correct_letter}</span>
                        )}
                      </>
                    ) : (
                      <span className="font-normal text-muted">Em branco</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <div className="mt-8 pb-4">
        <Link href="/dashboard" className="text-[15px] font-semibold text-foreground underline-offset-4 hover:underline">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
