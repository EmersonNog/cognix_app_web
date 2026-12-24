"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AiChatReply } from "@/src/modules/ai-chat/view/components/ai-chat-reply";
import type { QuestionExplanations } from "@/src/modules/question-explanation/controller/use-question-explanations";
import {
  sortExplainedAlternatives,
  type ExplanationVariant,
  type QuestionExplanation,
} from "@/src/modules/question-explanation/model/question-explanation-types";
import { Button, MessageBox, TextAction } from "@/src/shared/view/components/cognix-ui";
import { LockedContent } from "@/src/shared/view/components/locked-content";

/** From here on the skeleton says why it is taking long. */
const SLOW_AFTER_MS = 5000;

/**
 * "Entender a questão": closed, one button; opened, the AI's explanation of an
 * answered question, other ways of explaining it and "Isso ajudou?". The
 * screen owns `explanations` (useQuestionExplanations), one for all its questions.
 */
export function QuestionExplanationBlock({
  explanations,
  questionId,
  selectedLetter,
  correctLetter,
}: {
  explanations: QuestionExplanations;
  questionId: number;
  /** The student's answer; null when left blank. */
  selectedLetter: string | null;
  correctLetter: string | null;
}) {
  const { opened, loading, explanation, failure, voteFailed } = explanations.of(questionId);
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  // Every request comes from a button that leaves the screen: the focus goes to the block's title.
  const moveFocus = useRef(false);
  const message = useRef<HTMLDivElement>(null);
  // Set by the click, so coming back to the question does not scroll to an old message.
  const awaitingResult = useRef(false);

  useEffect(() => {
    if (loading || !awaitingResult.current) return;
    awaitingResult.current = false;
    // Below the explanation that stayed, the message could be out of sight.
    if (failure && explanation) message.current?.scrollIntoView({ block: "nearest" });
  }, [loading, failure, explanation]);

  useEffect(() => {
    if (!moveFocus.current || !heading.current) return;
    moveFocus.current = false;
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "start" });
  });

  function explain(variant: ExplanationVariant | null) {
    moveFocus.current = true;
    awaitingResult.current = true;
    void explanations.explain(questionId, variant);
  }

  if (!opened) {
    return (
      <Button variant="outline" size="md" onClick={() => explain(null)}>
        Explicar esta questão
      </Button>
    );
  }

  return (
    <section aria-labelledby={headingId} className="border-t border-border pt-5">
      <h2
        ref={heading}
        id={headingId}
        tabIndex={-1}
        className="scroll-mt-[68px] text-[20px] font-semibold text-foreground outline-none"
      >
        Entender a questão
      </h2>

      {loading && <ExplanationSkeleton />}
      {!loading && explanation?.lowConfidence && (
        <div className="mt-3">
          <MessageBox>Não tenho certeza desta explicação. Confira com o gabarito e outras fontes.</MessageBox>
        </div>
      )}

      {/* Always here while the block is open, so screen readers hear the text when it arrives. */}
      <div aria-live="polite" aria-busy={loading}>
        {!loading && explanation && (
          <ExplanationText explanation={explanation} selectedLetter={selectedLetter} correctLetter={correctLetter} />
        )}
      </div>

      {/* A version that did not come leaves the previous one above its message. */}
      {failure && (
        <div ref={message} className="mt-4 scroll-mb-24">
          {failure.kind === "locked" ? (
            <LockedContent />
          ) : (
            <div className="grid justify-items-start gap-3">
              <MessageBox type={failure.kind === "unavailable" ? "info" : "error"}>{failure.message}</MessageBox>
              {failure.kind === "other" && (
                <TextAction onClick={() => explain(failure.variant)}>Tentar de novo</TextAction>
              )}
            </div>
          )}
        </div>
      )}

      {!loading && explanation && (
        <>
          <div role="group" aria-label="Explicar de outro jeito" className="mt-5 flex flex-wrap gap-2">
            {explanation.simpler && (
              <Button variant="outline" size="md" onClick={() => explain(explanation.simpler)}>
                Mais simples
              </Button>
            )}
            {explanation.format !== "passo_a_passo" && (
              <Button
                variant="outline"
                size="md"
                onClick={() => explain({ level: explanation.level, format: "passo_a_passo" })}
              >
                Passo a passo
              </Button>
            )}
            {explanation.format !== "exemplo" && (
              <Button
                variant="outline"
                size="md"
                onClick={() => explain({ level: explanation.level, format: "exemplo" })}
              >
                Com um exemplo
              </Button>
            )}
          </div>
          {explanation.viewId !== null && (
            <HelpfulVote
              helpful={explanation.helpful}
              failed={voteFailed}
              onVote={(helpful) => void explanations.vote(questionId, helpful)}
            />
          )}
          <p className="mt-4 text-[13px] leading-[1.4] text-muted">Explicação feita por IA, pode ter erros.</p>
        </>
      )}
    </section>
  );
}

function ExplanationText({
  explanation,
  selectedLetter,
  correctLetter,
}: {
  explanation: QuestionExplanation;
  selectedLetter: string | null;
  correctLetter: string | null;
}) {
  const others = sortExplainedAlternatives(explanation.others, selectedLetter);
  const titleClass = "text-[16px] font-semibold text-foreground";
  const textClass = "font-[family-name:var(--font-reading)] text-[16px] leading-[1.5] text-foreground";
  return (
    <div className="mt-3 grid gap-5">
      <div>
        {explanation.formatReason && (
          <p className="mb-3 text-[13px] leading-[1.4] text-muted">{explanation.formatReason}</p>
        )}
        <h3 className={titleClass}>{correctLetter ? `Por que é a ${correctLetter}` : "Por que é a correta"}</h3>
        <div className={`mt-1.5 ${textClass}`}>
          <AiChatReply text={explanation.why} />
        </div>
      </div>
      {others.length > 0 && (
        <div>
          <h3 className={titleClass}>Por que não as outras</h3>
          <ul className="mt-2 grid gap-3">
            {others.map((item) => (
              <li key={item.letter} className="flex gap-3">
                <span className="w-4 shrink-0 text-[16px] font-semibold leading-[1.5] text-foreground">{item.letter}</span>
                <div className={`min-w-0 flex-1 ${textClass}`}>
                  {item.letter === selectedLetter && (
                    <p className="font-sans text-[13px] font-semibold text-danger dark:text-muted">sua resposta</p>
                  )}
                  <AiChatReply text={item.text} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {explanation.keep && (
        <div className="rounded-[14px] border border-border bg-surface-low p-4">
          <h3 className={titleClass}>Para guardar</h3>
          <div className={`mt-1 ${textClass}`}>
            <AiChatReply text={explanation.keep} />
          </div>
        </div>
      )}
    </div>
  );
}

function HelpfulVote({
  helpful,
  failed,
  onVote,
}: {
  helpful: boolean | null;
  failed: boolean;
  onVote: (helpful: boolean) => void;
}) {
  return (
    <div className="mt-5">
      <div role="group" aria-label="Isso ajudou?" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[15px] text-foreground" aria-hidden>
          Isso ajudou?
        </span>
        {[true, false].map((value) => (
          <Button
            key={String(value)}
            variant={helpful === value ? "ink" : "outline"}
            size="md"
            aria-pressed={helpful === value}
            onClick={() => onVote(value)}
          >
            {value ? "Sim" : "Não"}
          </Button>
        ))}
      </div>
      {failed && (
        <div className="mt-3">
          <MessageBox type="error">Não deu para salvar agora. Tente de novo.</MessageBox>
        </div>
      )}
    </div>
  );
}

/** Same shape as the text that is coming: a title and lines, twice. */
function ExplanationSkeleton() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="mt-3">
      <p role="status" className="text-[15px] text-muted">
        {slow ? "Estou escrevendo com calma para não errar…" : "Preparando a explicação…"}
      </p>
      <div aria-hidden className="mt-4 grid gap-6">
        {[0, 1].map((block) => (
          <div key={block} className="grid gap-2.5">
            <div className="h-4 w-36 animate-pulse rounded-full bg-surface-high" />
            <div className="h-3.5 w-full animate-pulse rounded-full bg-surface-container" />
            <div className="h-3.5 w-11/12 animate-pulse rounded-full bg-surface-container" />
            <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
  );
}
