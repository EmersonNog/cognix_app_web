"use client";

import Link from "next/link";
import { auth } from "@/src/lib/firebase";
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
  ListRow,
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
    <div className="mx-auto max-w-2xl">
      <Link
        href={areaHref}
        className="-ml-1 mb-4 inline-flex h-10 items-center gap-1.5 rounded-[14px] px-1 text-[15px] font-semibold text-foreground transition hover:text-muted"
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
        titleSize={26}
        className="h-[190px] rounded-[20px]! sm:h-[240px]"
      />

      <div className="mt-6 grid gap-6">
        {/* One assunto stays visible as information; multiple options stay selectable when useful. */}
        {showTemaInfo && (
          <TemaPicker
            temas={detail.temas}
            chosen={detail.chosenTemas}
            locked={detail.overview?.activeMode != null}
            onChange={detail.chooseTemas}
            subcategory={subcategoria}
            // "O que mais cai" lists the most frequent assuntos first.
            sortByPct={studyMode === "mais_cai"}
          />
        )}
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
        {articles.length > 0 && (
          <div>
            <div className="mb-6 border-t border-border" />
            <SectionTitle title="Artigos mais cobrados" subtitle={`Os artigos de lei que mais aparecem nas questões de ${subcategoria}.`} />
            <ol>
              {articles.map((article) => (
                <li key={`${article.norma}\u0000${article.artigo}`}>
                  <ListRow
                    title={/^art/i.test(article.artigo) ? article.artigo : `Art. ${article.artigo}`}
                    subtitle={article.norma}
                    trailing={`${article.questoes.toLocaleString("pt-BR")} ${article.questoes === 1 ? "questão" : "questões"}`}
                  />
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-border pt-2">
        <Link href={areaHref} className="flex w-full items-center gap-4 py-3.5 transition hover:bg-surface-low">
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

      <SectionTitle title={continuesRound ? "Rodada em andamento" : "Nova rodada"} />

      {!continuesRound && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px] text-muted">Questões por rodada</p>
          <ChoiceChips
            ariaLabel="Questões por rodada"
            options={ROUND_SIZES.map((size) => ({ value: size, label: String(size) }))}
            value={roundSize}
            onChange={onRoundSizeChange}
          />
        </div>
      )}

      <div className="grid gap-2">
        {loading ? (
          <Button block disabled>
            {roundLabel}
          </Button>
        ) : (
          <ButtonLink href={roundHref} block>
            {roundLabel}
          </ButtonLink>
        )}
        {reviewLabel && (
          <ButtonLink href={reviewHref} variant="outline" block>
            {reviewLabel}
          </ButtonLink>
        )}
        {fullHref && (
          <Link
            href={fullHref}
            className="mx-auto inline-flex min-h-11 items-center rounded-[10px] px-3 text-[15px] font-semibold text-muted transition hover:bg-surface-low hover:text-foreground"
          >
            {total > 0 ? `Simulado completo (${total.toLocaleString("pt-BR")} questões)` : "Simulado completo"}
          </Link>
        )}
      </div>
    </div>
  );
}
