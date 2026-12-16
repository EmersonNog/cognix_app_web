"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePersonalSummary } from "@/src/modules/summaries/controller/use-personal-summary";
import { SummaryMindMap } from "@/src/modules/summaries/view/components/summary-mind-map";
import {
  formatShortDateTime,
  type SummaryData,
  type SummaryStats,
} from "@/src/modules/summaries/model/summary-types";
import { trainingAreaHref, trainingDetailHref } from "@/src/modules/training/model/training-routes";
import { ButtonLink, Chevron, LoadingBlock, PageTitle, TextAction } from "@/src/shared/view/components/cognix-ui";

interface Props {
  disciplina: string;
  subcategoria: string;
}

/** Web twin of `TrainingSummaryScreen` (lib/pages/training/summary/training_summary_screen.dart). */
export function SummaryScreen({ disciplina, subcategoria }: Props) {
  const { state, reload } = usePersonalSummary(disciplina, subcategoria);
  const subjectHref = trainingDetailHref(disciplina, subcategoria);
  const areaHref = trainingAreaHref(disciplina);

  return (
    <div>
      <Link
        href={subjectHref}
        className="-ml-1 mb-4 inline-flex h-10 items-center gap-1.5 rounded-[14px] px-1 text-[15px] font-semibold text-foreground transition hover:text-muted"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        {subcategoria}
      </Link>

      <PageTitle title="Mapa mental" subtitle={subcategoria} />

      {state.status === "loading" && <LoadingBlock label="Montando seu mapa…" />}

      {state.status === "error" && (
        <MessagePanel
          title="Não deu para carregar"
          body="Verifique a conexão e abra o mapa de novo."
          action={<TextAction onClick={() => void reload()}>Tentar de novo</TextAction>}
        />
      )}

      {state.status === "locked" && (
        <MessagePanel
          title="Mapa mental"
          body={`Um mapa de ${subcategoria} montado a partir das suas respostas, com o que revisar. Disponível com um plano ativo.`}
          action={<ButtonLink href="/assinatura" size="md">Ver planos</ButtonLink>}
        />
      )}

      {state.status === "ready" && state.summary.lockedUntilComplete && (
        <MessagePanel
          title="Seu mapa ainda está fechado"
          body={
            state.summary.lockedMessage ??
            `Termine uma rodada de ${subcategoria} para liberar. O mapa é montado a partir das suas respostas e mostra o que revisar.`
          }
          action={
            <ButtonLink href={subjectHref} size="md">
              Ir para {subcategoria}
            </ButtonLink>
          }
        />
      )}

      {state.status === "ready" && !state.summary.lockedUntilComplete && state.summary.nodes.length === 0 && (
        <MessagePanel
          title="Sem mapa para esta matéria"
          body="Ainda não há um resumo disponível aqui."
        />
      )}

      {state.status === "ready" && !state.summary.lockedUntilComplete && state.summary.nodes.length > 0 && (
        <SummaryContent summary={state.summary} subject={subcategoria} areaHref={areaHref} />
      )}
    </div>
  );
}

function SummaryContent({
  summary,
  subject,
  areaHref,
}: {
  summary: SummaryData;
  subject: string;
  areaHref: string;
}) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <SummaryMindMap summary={summary} subject={subject} />
      </div>

      <aside className="grid gap-5">
        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <h2 className="text-[18px] font-semibold text-foreground">Seus números</h2>
          <div className="mt-4">
            <SummaryNumbers stats={summary.stats} />
          </div>
        </div>

        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <h2 className="text-[18px] font-semibold text-foreground">Tópicos do mapa</h2>
          <ol className="mt-3 grid gap-2.5">
            {summary.nodes.map((node, index) => (
              <li key={node.title} className="rounded-[14px] border border-border bg-surface px-3.5 py-3">
                <p className="text-[14px] font-semibold text-foreground">
                  {index + 1}. {node.title}
                </p>
                <p className="mt-1 text-[13px] leading-[1.4] text-muted">{node.items.join(" · ")}</p>
              </li>
            ))}
          </ol>
        </div>

        <Link
          href={areaHref}
          className="flex items-center gap-3 rounded-[16px] border border-border px-4 py-3 text-[15px] font-semibold text-foreground transition hover:bg-surface-low"
        >
          <span className="min-w-0 flex-1">Outras matérias</span>
          <Chevron />
        </Link>
      </aside>
    </div>
  );
}

function SummaryNumbers({ stats }: { stats: SummaryStats }) {
  const hasAttempts = stats.totalAttempts > 0;
  return (
    <div>
      <div className="grid grid-cols-3 divide-x divide-border">
        <div className="pr-3">
          <p className="text-[24px] font-semibold tabular-nums text-foreground">
            {hasAttempts ? `${Math.round(stats.accuracyPercent)}%` : "–"}
          </p>
          <p className="mt-0.5 text-[13px] text-muted">de acerto</p>
        </div>
        <div className="px-3">
          <p className="text-[24px] font-semibold tabular-nums text-foreground">{stats.totalCorrect}</p>
          <p className="mt-0.5 text-[13px] text-muted">acertos</p>
        </div>
        <div className="pl-3">
          <p className="text-[24px] font-semibold tabular-nums text-foreground">{stats.totalAttempts}</p>
          <p className="mt-0.5 text-[13px] text-muted">tentativas</p>
        </div>
      </div>
      {hasAttempts && (
        <p className="mt-3 text-[13px] text-muted">Última atividade: {formatShortDateTime(stats.lastAttemptAt)}</p>
      )}
    </div>
  );
}

function MessagePanel({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-surface-container text-foreground" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="19" r="3" />
            <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
            <circle cx="18" cy="5" r="3" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold text-foreground">{title}</p>
          <p className="mt-1 text-[15px] leading-[1.45] text-muted">{body}</p>
          {action && <div className="mt-4">{action}</div>}
        </div>
      </div>
    </div>
  );
}
