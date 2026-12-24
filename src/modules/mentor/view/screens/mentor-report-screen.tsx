"use client";

import type { ReactNode } from "react";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { useMentorReport } from "@/src/modules/mentor/controller/use-mentor-report";
import {
  MENTOR_MOODS,
  MENTOR_NAME,
  MENTOR_PORTRAIT,
  MENTOR_REPORTS_HREF,
  mentorReportsHref,
  mentorSubjectLabel,
  type MentorReport,
  type MentorReportData,
  type MentorReportKind,
  type MentorReportTopic,
} from "@/src/modules/mentor/model/mentor-types";
import { formatDuration } from "@/src/modules/performance/model/analytics-format";
import { Trend } from "@/src/modules/performance/view/components/performance-parts";
import { trainingDetailHref } from "@/src/modules/training/model/training-routes";
import {
  Button,
  ButtonLink,
  LoadingBlock,
  MessageBox,
  Notice,
  PageTitle,
  ProgressBar,
  Section,
  SectionTitle,
  Stat,
  StatRow,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import { Spinner } from "@/src/shared/view/components/spinner";

/** Comparison captions: with or without a previous period that had answers. */
const COMPARISON_NOTE: Record<MentorReportKind, { compared: string; none: string }> = {
  weekly: {
    compared: "As setas comparam com a semana anterior.",
    none: "Sem questões na semana anterior, então ainda não há comparação.",
  },
  monthly: {
    compared: "As setas comparam com o mês anterior.",
    none: "Sem questões no mês anterior, então ainda não há comparação.",
  },
};

/**
 * One report of the Mentoria (`/mentoria/relatorios/{id}`): the mentor's
 * opinion, the main numbers with arrows versus the previous period, goals,
 * reviews and check-ins, then by matéria, difficulties and evolution, and
 * "Baixar PDF" (a direct download of the server's PDF).
 */
export function MentorReportScreen({ reportId }: { reportId: number }) {
  const report = useMentorReport(reportId);
  const listHref = report.data ? mentorReportsHref(report.data.kind) : MENTOR_REPORTS_HREF;

  if (report.loading) {
    return (
      <div>
        <BackLink href={listHref} />
        {/* The first open also writes the opinion, so it says who is working. */}
        <LoadingBlock label={`O ${MENTOR_NAME} está lendo o seu relatório…`} />
      </div>
    );
  }
  if (report.locked) {
    return (
      <div>
        <BackLink href={listHref} />
        <LockedContent />
      </div>
    );
  }
  if (report.notFound) {
    return (
      <div className="max-w-2xl">
        <BackLink href={listHref} />
        <Notice
          title="Relatório não encontrado"
          body="Ele pode ter sido removido ou o link está incompleto."
          action={
            <ButtonLink href={listHref} size="md">
              Ver relatórios
            </ButtonLink>
          }
        />
      </div>
    );
  }
  if (report.failed || !report.data) {
    return (
      <div>
        <BackLink href={listHref} />
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para abrir o relatório.</p>
          <TextAction onClick={report.reload}>Tentar de novo</TextAction>
        </div>
      </div>
    );
  }

  const { data } = report.data;
  return (
    <div className="pb-6">
      <BackLink href={listHref} />
      <PageTitle
        title={report.data.title}
        subtitle={report.data.kind === "weekly" ? "Relatório semanal" : "Relatório mensal"}
        actions={
          <Button size="md" loading={report.downloading} onClick={() => void report.downloadPdf()}>
            Baixar PDF
          </Button>
        }
      />
      {report.downloadFailed && (
        <div className="-mt-3 mb-5">
          <MessageBox type="error">Não deu para baixar o PDF. Tente de novo.</MessageBox>
        </div>
      )}

      <OpinionCard report={report.data} retrying={report.retryingOpinion} onRetry={report.retryOpinion} />

      <div className="grid items-start gap-x-8 xl:grid-cols-[minmax(0,1fr)_minmax(340px,1fr)]">
        <div className="min-w-0">
          <NumbersSection data={data} kind={report.data.kind} />
          <GoalsSection data={data} />
          <ReviewsSection data={data} />
        </div>
        <div className="min-w-0">
          <SubjectsSection data={data} />
          <DifficultiesSection items={data.difficulties} />
          <EvolutionSection items={data.evolution} />
        </div>
      </div>
    </div>
  );
}

/* ─── Parecer do mentor: ready, writing again, no quota, failed ─── */

function OpinionCard({ report, retrying, onRetry }: { report: MentorReport; retrying: boolean; onRetry: () => void }) {
  let body: ReactNode;
  if (report.opinion) {
    body = (
      <p className="mt-2 whitespace-pre-line font-[family-name:var(--font-reading)] text-[17px] leading-[1.5] text-foreground">
        {report.opinion}
      </p>
    );
  } else if (retrying) {
    body = (
      <p className="mt-2 flex items-center gap-2 text-[15px] text-muted">
        <Spinner size={18} />
        Escrevendo o parecer…
      </p>
    );
  } else {
    body = (
      <div className="mt-2">
        <p className="text-[15px] leading-[1.45] text-muted">
          {report.opinionStatus === "no_quota"
            ? "O parecer do mentor volta quando sua cota renovar."
            : "Não deu para escrever o parecer agora."}
        </p>
        <TextAction onClick={onRetry} className="mt-2">
          Tentar de novo
        </TextAction>
      </div>
    );
  }
  return (
    <section
      aria-label="Parecer do mentor"
      className="mb-7 flex items-start gap-4 rounded-[20px] border border-border bg-surface-low p-5 sm:p-6"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static public portrait, like the tutors' */}
      <img
        src={MENTOR_PORTRAIT}
        alt=""
        width={56}
        height={56}
        className="h-12 w-12 shrink-0 rounded-full bg-surface object-contain sm:h-14 sm:w-14"
      />
      <div className="min-w-0 flex-1">
        <h2 className="text-[17px] font-semibold text-foreground">Parecer do {MENTOR_NAME}</h2>
        {body}
      </div>
    </section>
  );
}

/* ─── Números principais, with arrows versus the previous period ─── */

/** Arrow and amount of a change; nothing when there is no previous period. */
function Change({ value, text }: { value: number | null; text: (abs: number) => string }) {
  if (value === null) return null;
  return (
    <p className="mt-1">
      <Trend change={value} text={value === 0 ? "igual" : text(Math.abs(value))} />
    </p>
  );
}

function NumbersSection({ data, kind }: { data: MentorReportData; kind: MentorReportKind }) {
  const { totals, deltas } = data;
  return (
    <Section>
      <SectionTitle
        title="Números principais"
        subtitle={data.previous ? COMPARISON_NOTE[kind].compared : COMPARISON_NOTE[kind].none}
      />
      <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
        <div>
          <Stat value={totals.answered} label={totals.answered === 1 ? "questão" : "questões"} />
          <Change value={deltas.answered} text={(n) => `${n} vs anterior`} />
        </div>
        <div>
          <Stat value={`${totals.accuracy}%`} label={`de acerto (${totals.correct} certas)`} />
          <Change value={deltas.accuracyPoints} text={(n) => `${n} p.p.`} />
        </div>
        <div>
          <Stat value={formatDuration(totals.studySeconds)} label="de estudo" />
          <Change value={deltas.studySeconds} text={formatDuration} />
        </div>
        <div>
          <Stat value={totals.studiedDays} suffix={`de ${data.periodDays}`} label="dias estudados" />
          <Change value={deltas.studiedDays} text={(n) => `${n} ${n === 1 ? "dia" : "dias"}`} />
        </div>
        <div>
          <Stat value={totals.bestStreak} label={totals.bestStreak === 1 ? "dia seguido, no máximo" : "dias seguidos, no máximo"} />
        </div>
      </div>
      {deltas.difficultyNote && (
        <p className="mt-5 text-[13px] leading-[1.4] text-muted">{deltas.difficultyNote}</p>
      )}
    </Section>
  );
}

/* ─── Metas ─── */

function GoalLine({ title, done, target, percent, met }: { title: string; done: number; target: number; percent: number; met: boolean }) {
  return (
    <div className="mt-5">
      <p className="mb-2 flex items-baseline justify-between gap-3 text-[15px] text-foreground">
        <span>
          {title}:{" "}
          <span className="tabular-nums">
            {done} de {target} ({Math.round(percent)}%)
          </span>
        </span>
        <span className={met ? "font-semibold" : "text-muted"}>{met ? "Cumprida" : "Não cumprida"}</span>
      </p>
      <ProgressBar value={percent} />
    </div>
  );
}

function GoalsSection({ data }: { data: MentorReportData }) {
  const { goals, totals } = data;
  return (
    <Section>
      <SectionTitle title="Metas" />
      <p className="text-[15px] leading-[1.45] text-foreground">
        {goals.dailyTarget > 0
          ? `Meta diária de ${goals.dailyTarget} questões cumprida em ${goals.daysGoalMet} de ${data.periodDays} dias.`
          : "Seu plano não tinha meta diária neste período."}
      </p>
      {goals.weeklyTarget !== null && goals.weeklyTarget > 0 && (
        <GoalLine
          title="Meta da semana"
          done={totals.answered}
          target={goals.weeklyTarget}
          percent={(totals.answered / goals.weeklyTarget) * 100}
          met={goals.weeklyMet === true}
        />
      )}
      {goals.monthlyTarget !== null && goals.monthlyTarget > 0 && (
        <GoalLine
          title="Meta do mês"
          done={totals.answered}
          target={goals.monthlyTarget}
          percent={goals.monthlyPercent ?? (totals.answered / goals.monthlyTarget) * 100}
          met={goals.monthlyMet === true}
        />
      )}
    </Section>
  );
}

/* ─── Revisões and check-ins ─── */

function ReviewsSection({ data }: { data: MentorReportData }) {
  const { reviews, checkins } = data;
  return (
    <Section>
      <SectionTitle title="Revisões" />
      <StatRow>
        <Stat value={reviews.done} label={reviews.done === 1 ? "revisão feita" : "revisões feitas"} />
        <Stat value={reviews.mastered + reviews.completed} label="saíram do caderno" />
      </StatRow>
      {checkins.total > 0 && (
        <p className="mt-5 text-[15px] leading-[1.45] text-foreground">
          <span className="text-muted">Como você se sentiu: </span>
          {MENTOR_MOODS.map((mood) => `${mood.label} ${checkins[mood.value]}`).join(" · ")}
        </p>
      )}
    </Section>
  );
}

/* ─── Por matéria ─── */

function SubjectsSection({ data }: { data: MentorReportData }) {
  return (
    <Section>
      <SectionTitle title="Por matéria" />
      {data.subjects.length === 0 ? (
        <p className="text-[15px] text-muted">Nenhuma matéria no período.</p>
      ) : (
        <ul>
          {data.subjects.map((subject) => (
            <li
              key={`${subject.discipline}|${subject.subcategory}`}
              className="flex items-center gap-3 border-b border-border py-3.5 first:pt-0 last:border-b-0"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] text-foreground">{subject.subcategory}</span>
                <span className="mt-0.5 block text-[14px] tabular-nums text-muted">
                  {subject.answered} {subject.answered === 1 ? "questão" : "questões"} · {subject.correct} certas
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-[17px] font-semibold tabular-nums text-foreground">{subject.accuracy}%</span>
                {subject.accuracyDeltaPoints !== null && (
                  <Trend
                    change={subject.accuracyDeltaPoints}
                    text={subject.accuracyDeltaPoints === 0 ? "igual" : `${Math.abs(subject.accuracyDeltaPoints)} p.p.`}
                  />
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/* ─── Dificuldades and Evolução ─── */

function DifficultiesSection({ items }: { items: MentorReportTopic[] }) {
  return (
    <Section>
      <SectionTitle title="Dificuldades" />
      {items.length === 0 ? (
        <p className="text-[15px] leading-[1.4] text-muted">Nenhum assunto com acerto baixo no período.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={mentorSubjectLabel(item)} className="border-b border-border py-4 first:pt-0 last:border-b-0">
              <p className="text-[16px] font-semibold text-foreground">{mentorSubjectLabel(item)}</p>
              <p className="mt-0.5 text-[14px] tabular-nums text-muted">
                {item.correct !== null
                  ? `Acertou ${item.correct} de ${item.answered} (${item.accuracy}%)`
                  : `${item.accuracy}% de acerto em ${item.answered} questões`}
              </p>
              <ButtonLink
                href={trainingDetailHref(item.discipline, item.subcategory, item.tema ? [item.tema] : [])}
                variant="outline"
                size="sm"
                className="mt-3"
              >
                Treinar este assunto
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function EvolutionSection({ items }: { items: MentorReportTopic[] }) {
  return (
    <Section>
      <SectionTitle title="Evolução" />
      {items.length === 0 ? (
        <p className="text-[15px] leading-[1.4] text-muted">
          Para medir a evolução, um assunto precisa de 5 respostas neste período e no anterior.
        </p>
      ) : (
        <ul>
          {items.map((item) => (
            <li
              key={mentorSubjectLabel(item)}
              className="flex items-center gap-3 border-b border-border py-3.5 first:pt-0 last:border-b-0"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] text-foreground">{mentorSubjectLabel(item)}</span>
                <span className="mt-0.5 block text-[14px] tabular-nums text-muted">
                  {item.previousAccuracy !== null ? `${item.previousAccuracy}% → ` : ""}
                  {item.accuracy}% em {item.answered} {item.answered === 1 ? "questão" : "questões"}
                </span>
              </span>
              {item.gainPoints !== null && <Trend change={item.gainPoints} text={`${Math.abs(item.gainPoints)} p.p.`} />}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
