"use client";

import Link from "next/link";
import { useState } from "react";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { errorNotebookHref } from "@/src/modules/error-notebook/model/error-notebook-types";
import { useOabMockResult } from "@/src/modules/oab-mock/controller/use-oab-mock-result";
import {
  OAB_MOCK_HREF,
  formatDuration,
  formatMockDate,
  oabMockResultHref,
  type OabMockResult,
  type OabMockReviewItem,
} from "@/src/modules/oab-mock/model/oab-mock-types";
import { OabForecastCard } from "@/src/modules/oab-mock/view/components/oab-forecast-card";
import {
  useQuestionExplanations,
  type QuestionExplanations,
} from "@/src/modules/question-explanation/controller/use-question-explanations";
import { QuestionExplanationBlock } from "@/src/modules/question-explanation/view/components/question-explanation";
import { AnswerBubble } from "@/src/modules/training/view/components/training-session-answer-bubble";
import { AnswerOption, type AnswerOptionState } from "@/src/modules/training/view/components/training-session-answer-option";
import { QuestionContent } from "@/src/modules/training/view/components/training-session-content";
import { HintToggle } from "@/src/modules/training/view/components/training-session-hint-toggle";
import {
  ButtonLink,
  ChoiceChips,
  Chevron,
  LoadingBlock,
  Notice,
  ProgressBar,
  Section,
  SectionTitle,
  Stat,
  StatRow,
  TextAction,
  textLinkClass,
} from "@/src/shared/view/components/cognix-ui";

type ReviewFilter = "all" | "wrong" | "blank" | "correct";

/**
 * Result of a delivered simulado: the score against the pass mark (the one on
 * the difficulties has none), the previous one, time, accuracy per matéria
 * (with the exam's count, or the accuracy before the simulado), the score
 * forecast and the question-by-question review with the marked letter, the
 * correct one, the hint and, for subscribers, "Entender a questão".
 */
export function OabMockResultScreen({ mockId }: { mockId: number }) {
  const result = useOabMockResult(mockId);

  if (result.loading) {
    return (
      <div>
        <BackLink href={OAB_MOCK_HREF} />
        <LoadingBlock label="Abrindo o resultado…" />
      </div>
    );
  }
  if (result.notFound) {
    return (
      <div className="max-w-2xl">
        <BackLink href={OAB_MOCK_HREF} />
        <Notice
          title="Resultado não encontrado"
          body="Este simulado não existe, não é seu ou ainda não foi entregue."
          action={
            <ButtonLink href={OAB_MOCK_HREF} size="md">
              Voltar ao Simulado OAB
            </ButtonLink>
          }
        />
      </div>
    );
  }
  if (result.failed || !result.data) {
    return (
      <div>
        <BackLink href={OAB_MOCK_HREF} />
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para abrir o resultado.</p>
          <TextAction onClick={result.reload}>Tentar de novo</TextAction>
        </div>
      </div>
    );
  }

  return <ResultBody data={result.data} />;
}

function ResultBody({ data }: { data: OabMockResult }) {
  const wrong = Math.max(0, data.total - data.correctCount - data.blankCount);
  const date = formatMockDate(data.finishedAt);

  return (
    <div className="pb-6">
      <BackLink href={OAB_MOCK_HREF} />
      <p className="text-[14px] text-muted">
        {data.title}
        {date && ` · ${date}`}
      </p>

      <div className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-2">
        <h1 className="text-[44px] font-semibold leading-none tracking-[-0.01em] tabular-nums text-foreground">
          {data.correctCount}
          <span className="text-[22px] font-normal text-muted"> de {data.total}</span>
        </h1>
        {data.passed !== null && (
          <span
            className={`mb-1 rounded-[8px] border-[1.5px] px-2.5 py-1 text-[14px] font-bold ${
              data.passed ? "border-highlight bg-highlight text-on-highlight" : "border-border text-foreground"
            }`}
          >
            {data.verdict}
          </span>
        )}
      </div>
      <p className="mt-2 text-[15px] text-muted">
        {data.passMark === null
          ? `${Math.round((data.correctCount / data.total) * 100)}% de acerto. As questões saem dos assuntos mais difíceis para você, por isso a nota não se compara com a da prova.`
          : `A aprovação na 1ª fase é com ${data.passMark} acertos.`}
        {data.autoSubmitted && " O tempo acabou e o simulado foi entregue automaticamente."}
      </p>
      {data.previous && (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[15px] text-foreground">
          {data.previous.text}
          <Link href={oabMockResultHref(data.previous.id)} className={textLinkClass}>
            Ver o anterior
          </Link>
        </p>
      )}

      <div className="mt-6 max-w-2xl">
        <StatRow>
          <Stat value={data.correctCount} label="Acertos" />
          <Stat value={wrong} label="Erros" />
          <Stat value={data.blankCount} label="Em branco" />
          <Stat value={formatDuration(data.elapsedSeconds)} label="Tempo" />
        </StatRow>
      </div>

      <div className="mt-8 grid items-start gap-x-10 xl:grid-cols-[minmax(0,1fr)_minmax(340px,0.8fr)]">
        <div className="min-w-0">
          <Section>
            <SectionTitle title="Por matéria" subtitle="Seus acertos em cada matéria, na ordem da prova." />
            <ul>
              {data.subjects.map((subject) => (
                <li key={subject.subject} className="border-b border-border py-3 last:border-b-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate text-[15px] text-foreground">{subject.subject}</span>
                    <span className="shrink-0 text-[14px] tabular-nums text-muted">
                      <span className="font-semibold text-foreground">{subject.correct}</span> de {subject.total}
                      {data.passMark !== null && subject.officialCount > 0 && subject.officialCount !== subject.total
                        ? ` (${subject.officialCount} no edital)`
                        : ""}
                    </span>
                  </div>
                  <ProgressBar
                    value={subject.total > 0 ? (subject.correct / subject.total) * 100 : 0}
                    tone="ink"
                    className="mt-2 h-1.5!"
                  />
                  {subject.beforePercent !== null && subject.total > 0 && (
                    <p className="mt-1.5 text-[13px] tabular-nums text-muted">
                      {Math.round((subject.correct / subject.total) * 100)}% neste simulado, {subject.beforePercent}% nos 90
                      dias antes
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Section>
          {/* The forecast only comes with full access, which the explanations need too. */}
          <ReviewSection items={data.review} canExplain={data.forecast !== null} />
        </div>

        <div className="min-w-0">
          <Section>
            <SectionTitle title="Previsão de acertos" />
            {data.forecast ? (
              <OabForecastCard forecast={data.forecast} />
            ) : (
              <div>
                <p className="text-[15px] leading-[1.45] text-muted">
                  Com um plano ativo, a Mentoria estima quantos acertos você faria hoje e mostra as matérias que mais
                  sobem a sua nota.
                </p>
                <ButtonLink href="/assinatura" variant="outline" size="md" className="mt-4">
                  Ver planos
                </ButtonLink>
              </div>
            )}
          </Section>
          <Section>
            <SectionTitle title="E agora?" />
            <p className="text-[15px] leading-[1.45] text-muted">
              Suas respostas já entraram no seu histórico. As que você errou foram para o caderno de erros e voltam nas
              revisões.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <ButtonLink href={OAB_MOCK_HREF} size="md">
                Novo simulado
              </ButtonLink>
              <ButtonLink href={errorNotebookHref({ origin: "treino", filter: null })} variant="outline" size="md">
                Caderno de erros
              </ButtonLink>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

const FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "wrong", label: "Erradas" },
  { value: "blank", label: "Em branco" },
  { value: "correct", label: "Certas" },
];

function matches(item: OabMockReviewItem, filter: ReviewFilter): boolean {
  if (filter === "all") return true;
  if (filter === "blank") return item.selectedLetter === null;
  if (filter === "correct") return item.isCorrect;
  return !item.isCorrect && item.selectedLetter !== null;
}

/** Question by question: one row each (number, matéria, marked × correct); a tap opens the whole question. */
function ReviewSection({ items, canExplain }: { items: OabMockReviewItem[]; canExplain: boolean }) {
  const explanations = useQuestionExplanations();
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [open, setOpen] = useState<number | null>(null);
  const visible = items.filter((item) => matches(item, filter));

  return (
    <Section>
      <SectionTitle title="Revisão" subtitle="Sua resposta, a correta e a dica de cada questão." />
      <ChoiceChips options={FILTERS} value={filter} onChange={setFilter} ariaLabel="Filtrar questões" />
      {visible.length === 0 ? (
        <p className="mt-4 text-[15px] text-muted">Nenhuma questão neste filtro.</p>
      ) : (
        <ul className="mt-3">
          {visible.map((item) => (
            <li key={item.question.id} className="border-b border-border last:border-b-0">
              <button
                type="button"
                aria-expanded={open === item.number}
                onClick={() => setOpen(open === item.number ? null : item.number)}
                className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-surface-low"
              >
                <span className="w-7 shrink-0 text-right text-[15px] font-semibold tabular-nums text-foreground">
                  {item.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] text-foreground">{item.question.subcategory}</span>
                  <span className="block text-[13px] text-muted">
                    {item.selectedLetter === null
                      ? `Em branco · correta ${item.correctLetter}`
                      : item.isCorrect
                        ? `Você marcou ${item.selectedLetter} · certa`
                        : `Você marcou ${item.selectedLetter} · correta ${item.correctLetter}`}
                  </span>
                </span>
                <AnswerBubble
                  label={item.selectedLetter ?? "–"}
                  state={item.isCorrect ? "correct" : item.selectedLetter === null ? "empty" : "wrong"}
                  width={30}
                  penVariant={item.number % 3}
                />
                <Chevron className={`transition-transform ${open === item.number ? "rotate-90" : ""}`} />
              </button>
              {open === item.number && <ReviewQuestion item={item} explanations={canExplain ? explanations : null} />}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function ReviewQuestion({
  item,
  explanations,
}: {
  item: OabMockReviewItem;
  /** Null without full access: no explanations then. */
  explanations: QuestionExplanations | null;
}) {
  const { question, selectedLetter, correctLetter } = item;
  const tip = question.tip?.trim() ?? "";
  return (
    <div className="pb-5 pl-10">
      <QuestionContent content={question.statement} />
      {question.alternativesIntroduction?.trim() && (
        <div className="mt-3">
          <QuestionContent content={question.alternativesIntroduction} emphasis />
        </div>
      )}
      <div role="radiogroup" aria-label="Alternativas" className="mt-4">
        {question.alternatives.map((alt) => {
          const state: AnswerOptionState =
            alt.letter === correctLetter ? "correct" : alt.letter === selectedLetter ? "wrong" : "default";
          return (
            <AnswerOption
              key={alt.letter}
              letter={alt.letter}
              text={alt.text}
              fileUrl={alt.fileUrl}
              state={state}
              selected={alt.letter === selectedLetter}
              locked
              onSelect={() => {}}
            />
          );
        })}
      </div>
      {question.source?.trim() && <p className="mt-2.5 text-[11px] leading-[1.3] text-muted">Fonte: {question.source}</p>}
      {tip && (
        <div className="mt-2">
          <HintToggle tip={tip} />
        </div>
      )}
      {explanations && (
        <div className="mt-4">
          <QuestionExplanationBlock
            explanations={explanations}
            questionId={question.id}
            selectedLetter={selectedLetter}
            correctLetter={correctLetter || null}
          />
        </div>
      )}
    </div>
  );
}
