"use client";

import { useState } from "react";
import Link from "next/link";
import { auth } from "@/src/lib/firebase";
import type { OabArticle } from "@/src/modules/training/model/training-types";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { useOabArticles } from "@/src/modules/training/controller/use-oab-articles";
import { useTrainingDetail, type TrainingRoundOverview } from "@/src/modules/training/controller/use-training-detail";
import { useStudyMode } from "@/src/modules/study-guide/controller/use-study-mode";
import {
  ROUND_SIZES,
  trainingAreaHref,
  trainingSessionHref,
} from "@/src/modules/training/model/training-routes";
import type { TrainingSessionMode } from "@/src/modules/training/model/training-types";
import { TemaPicker } from "@/src/modules/training/view/components/training-detail-tema-picker";
import { trainingSubjectCover } from "@/src/modules/training/view/components/training-areas-covers";
import {
  Button,
  ButtonLink,
  Chevron,
  ChoiceChips,
  CoverCard,
  SectionTitle,
  Stat,
  StatRow,
} from "@/src/shared/view/components/cognix-ui";

interface Props {
  disciplina: string;
  subcategoria: string;
  /** Assuntos chosen before arriving (`?assunto=`). */
  initialTemas: string[];
}

/**
 * Subject page (training_detail_screen.dart): cover banner, the student's
 * numbers, the round launcher and visible assunto information; multiple
 * assuntos can be filtered when there are enough questions.
 */
export function TrainingDetailScreen({ disciplina, subcategoria, initialTemas }: Props) {
  const uid = auth.currentUser?.uid ?? null;
  const examCheck = useStudyExam(uid);
  const detail = useTrainingDetail(disciplina, subcategoria, examCheck !== null || uid === null, initialTemas);
  const { mode: studyMode } = useStudyMode(uid);
  const articles = useOabArticles(subcategoria, examCheck?.exam === "oab");
  const totalTemaQuestions = detail.temas.reduce((total, tema) => total + tema.total, 0);
  const canPickTemas = detail.temas.length > 1 && totalTemaQuestions >= 10;
  const showTemaInfo = detail.temas.length === 1 || canPickTemas;
  const sessionHref = (mode: TrainingSessionMode) =>
    trainingSessionHref({
      discipline: disciplina,
      subcategory: subcategoria,
      mode,
      roundSize: detail.roundSize,
      temas: mode === "full" ? [] : detail.chosenTemas,
    });
  const areaHref = trainingAreaHref(disciplina);

  return (
    <div>
      <Link
        href={areaHref}
        className="-ml-1 mb-5 inline-flex h-10 items-center gap-1.5 rounded-[14px] px-1 text-[15px] font-semibold text-foreground transition hover:text-muted"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        Matérias
      </Link>

      <CoverCard
        src={trainingSubjectCover(subcategoria, disciplina)}
        title={subcategoria}
        caption={
          detail.subjectTotal !== null
            ? `${detail.subjectTotal.toLocaleString("pt-BR")} questões disponíveis`
            : undefined
        }
        position="50% 35%"
        titleSize={30}
        className="h-[200px] rounded-[20px]! sm:h-[240px] xl:h-[260px]"
      />

      <div className="mt-8 grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_420px] 2xl:gap-10">
        <div className="min-w-0">
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <RoundSection
              overview={detail.overview}
              loading={detail.loading}
              roundSize={detail.roundSize}
              onRoundSizeChange={detail.setRoundSize}
              roundHref={sessionHref("round")}
              reviewHref={sessionHref("review")}
              // The full simulado covers the whole matéria.
              fullHref={detail.chosenTemas.length === 0 ? sessionHref("full") : null}
            />
          </div>

          <div className="mt-5 grid gap-2 border-t border-border pt-2">
            <Link href={areaHref} className="flex w-full items-center gap-4 rounded-[16px] px-2 py-3.5 transition hover:bg-surface-low">
              {/* CognixIconTile, highlight tone: lime tile, ink glyph (Icons.grid_view_rounded). */}
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" />
                  <rect x="13" y="3.5" width="7.5" height="7.5" rx="2" />
                  <rect x="3.5" y="13" width="7.5" height="7.5" rx="2" />
                  <rect x="13" y="13" width="7.5" height="7.5" rx="2" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold text-foreground">Outras matérias</span>
                {(detail.areaTotal !== null || detail.subjectTotal !== null) && (
                  <span className="mt-0.5 block text-[14px] text-muted">
                    {detail.areaTotal !== null
                      ? `${detail.areaTotal.toLocaleString("pt-BR")} questões na área`
                      : `${detail.subjectTotal?.toLocaleString("pt-BR")} questões disponíveis`}
                  </span>
                )}
              </span>
              <Chevron />
            </Link>
            <Link
              href={`/treino/resumo?${new URLSearchParams({ disciplina, subcategoria })}`}
              className="flex w-full items-center gap-4 rounded-[16px] px-2 py-3.5 transition hover:bg-surface-low"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="6" cy="19" r="3" />
                  <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
                  <circle cx="18" cy="5" r="3" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold text-foreground">Resumo</span>
                <span className="mt-0.5 block text-[14px] text-muted">Mapa mental interativo</span>
              </span>
              <Chevron />
            </Link>
          </div>
        </div>

        <aside className="grid min-w-0 gap-5 xl:sticky xl:top-8">
          {/* One assunto is the study context; multiple options remain selectable. */}
          {showTemaInfo && (
            <div className="rounded-[20px] border border-border bg-surface-low p-4 sm:p-5">
              <p className="mb-2 text-[18px] font-semibold text-foreground">Assuntos</p>
              <TemaPicker
                temas={detail.temas}
                chosen={detail.chosenTemas}
                locked={detail.overview?.activeMode != null}
                onChange={detail.chooseTemas}
                subcategory={subcategoria}
                // "O que mais cai" lists the most frequent assuntos first.
                sortByPct={studyMode === "mais_cai"}
              />
            </div>
          )}
          {articles.length > 0 && (
            <OabArticlesDisclosure key={subcategoria} articles={articles} />
          )}
        </aside>
      </div>
    </div>
  );
}

/**
 * Numbers, then the round launcher (training_detail_round_section.dart):
 * round size, start/continue, review errors and, quietly, the full simulado.
 */
function RoundSection({
  overview,
  loading,
  roundSize,
  onRoundSizeChange,
  roundHref,
  reviewHref,
  fullHref,
}: {
  overview: TrainingRoundOverview | null;
  loading: boolean;
  roundSize: number;
  onRoundSizeChange: (size: number) => void;
  roundHref: string;
  reviewHref: string;
  /** Null hides the full simulado (assuntos chosen). */
  fullHref: string | null;
}) {
  const progress = overview?.progress ?? null;
  const continuesRound = overview?.activeMode === "round";
  const wrong = progress?.wrong ?? 0;
  const reviewLabel =
    overview?.activeMode === "review"
      ? "Continuar revisão"
      : wrong > 0
        ? `Revisar ${wrong} ${wrong === 1 ? "erro" : "erros"}`
        : null;
  const total = progress?.total ?? 0;
  const accuracy =
    progress === null || progress.answered === 0
      ? "–"
      : `${Math.round(((progress.answered - progress.wrong) * 100) / progress.answered)}%`;
  const roundLabel = continuesRound ? "Continuar rodada" : "Começar rodada";

  return (
    <div>
      {/* Dashes while loading or when the progress call failed. */}
      <StatRow>
        <Stat value={progress === null ? "–" : progress.answered.toLocaleString("pt-BR")} label="respondidas" />
        <Stat value={accuracy} label="de acerto" />
        <Stat value={progress === null ? "–" : progress.wrong.toLocaleString("pt-BR")} label="para revisar" />
      </StatRow>

      <div className="my-6 border-t border-border" />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionTitle title={continuesRound ? "Rodada em andamento" : "Nova rodada"} />
        {!continuesRound && (
          <div className="mb-4 flex items-center gap-3">
            <p className="text-[14px] text-muted">Questões por rodada</p>
            <ChoiceChips
              ariaLabel="Questões por rodada"
              options={ROUND_SIZES.map((size) => ({ value: size, label: String(size) }))}
              value={roundSize}
              onChange={onRoundSizeChange}
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {loading ? (
          <Button disabled size="md" className="min-w-[180px]">
            {roundLabel}
          </Button>
        ) : (
          <ButtonLink href={roundHref} size="md" className="min-w-[180px]">
            {roundLabel}
          </ButtonLink>
        )}
        {reviewLabel && (
          <ButtonLink href={reviewHref} variant="outline" size="md">
            {reviewLabel}
          </ButtonLink>
        )}
        {fullHref && (
          <Link
            href={fullHref}
            className="inline-flex min-h-11 items-center rounded-[10px] px-3 text-[15px] font-semibold text-muted transition hover:bg-surface hover:text-foreground"
          >
            {total > 0 ? `Simulado completo (${total.toLocaleString("pt-BR")} questões)` : "Simulado completo"}
          </Link>
        )}
      </div>
    </div>
  );
}

function OabArticlesDisclosure({ articles }: { articles: OabArticle[] }) {
  const [showAll, setShowAll] = useState(false);
  const remaining = articles.length - 5;
  const visibleArticles = showAll ? articles : articles.slice(0, 5);

  return (
    <div className="rounded-[20px] border border-border bg-surface-low p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h2 className="text-[20px] font-semibold text-foreground">Artigos mais cobrados</h2>
            <span className="text-[13px] tabular-nums text-muted">
              {articles.length} {articles.length === 1 ? "artigo" : "artigos"}
            </span>
          </div>
          <p className="mt-1 text-[13px] leading-[1.4] text-muted">Os dispositivos mais citados nas questões da matéria.</p>
        </div>
        {articles.length > 5 && (
          <button
            type="button"
            className="shrink-0 rounded-[10px] px-2 py-1 text-[13px] font-semibold text-foreground underline-offset-4 transition hover:bg-surface-high hover:underline"
            aria-expanded={showAll}
            onClick={() => setShowAll((value) => !value)}
          >
            {showAll ? "Mostrar menos" : `Ver +${remaining}`}
          </button>
        )}
      </div>

      <ol className="mt-4 grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {visibleArticles.map((article) => (
          <li
            key={`${article.norma}\u0000${article.artigo}`}
            className="flex items-start gap-3 border-t border-border py-3 first:border-t-0 sm:[&:nth-child(2)]:border-t-0"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold leading-[1.3] text-foreground">
                {/^art/i.test(article.artigo) ? article.artigo : `Art. ${article.artigo}`}
              </span>
              {article.norma && <span className="mt-0.5 block text-[12px] leading-[1.35] text-muted">{article.norma}</span>}
            </span>
            <span className="shrink-0 rounded-full bg-surface-container px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-muted">
              {article.questoes.toLocaleString("pt-BR")} {article.questoes === 1 ? "questão" : "questões"}
            </span>
          </li>
        ))}
      </ol>

      {articles.length > 5 && (
        <p className="mt-2 text-[12px] text-muted">
          {showAll ? "Lista completa exibida." : `Mostrando os 5 mais cobrados de ${articles.length}.`}
        </p>
      )}
    </div>
  );
}
