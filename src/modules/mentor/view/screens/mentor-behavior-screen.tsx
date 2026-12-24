"use client";

import type { ReactNode } from "react";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { useMentorBehavior } from "@/src/modules/mentor/controller/use-mentor-behavior";
import {
  MENTORIA_HREF,
  type MentorAvoidedSignal,
  type MentorBehavior,
  type MentorPendingSignal,
  type MentorSignal,
} from "@/src/modules/mentor/model/mentor-types";
import { OAB_MOCK_EXAM_HREF } from "@/src/modules/oab-mock/model/oab-mock-types";
import { resumeSessionHref, trainingAreaHref, trainingDetailHref } from "@/src/modules/training/model/training-routes";
import {
  ButtonLink,
  LoadingBlock,
  PageTitle,
  ProgressBar,
  Section,
  SectionTitle,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";
import { LockedContent } from "@/src/shared/view/components/locked-content";

/**
 * "Como você estuda" (`/mentoria/comportamento`): one block per signal of
 * `GET /mentor/behavior`, each with the API's sentence and, with enough
 * answers, simple bars or the sessions and matérias to act on.
 */
export function MentorBehaviorScreen() {
  const behavior = useMentorBehavior();

  if (behavior.locked) {
    return (
      <div>
        <BackLink href={MENTORIA_HREF} />
        <LockedContent />
      </div>
    );
  }

  return (
    <div className="max-w-2xl pb-6">
      <BackLink href={MENTORIA_HREF} />
      <PageTitle
        title="Como você estuda"
        subtitle="Pistas tiradas das suas respostas recentes, para ajustar a rotina. São hipóteses, não um diagnóstico."
      />
      {behavior.loading ? (
        <LoadingBlock label="Olhando as suas respostas…" />
      ) : behavior.data ? (
        <Signals data={behavior.data} />
      ) : (
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para carregar como você estuda.</p>
          <TextAction onClick={behavior.reload}>Tentar de novo</TextAction>
        </div>
      )}
    </div>
  );
}

function Signals({ data }: { data: MentorBehavior }) {
  const { bestTime, longSessions, errorTypes, autonomy, pendingSessions, avoided } = data;
  return (
    <div>
      <SignalSection signal={bestTime}>
        <Bars
          rows={bestTime.periods.map((period) => ({
            key: period.key,
            label: period.label,
            note: `${period.hours} · ${questions(period.answered)}`,
            percent: period.accuracy,
            strong: period.key === bestTime.best,
          }))}
        />
      </SignalSection>
      <SignalSection signal={longSessions}>
        <Bars
          rows={longSessions.groups.map((group) => ({
            key: group.label,
            label: group.label,
            note: questions(group.answered),
            percent: group.accuracy,
          }))}
        />
      </SignalSection>
      <SignalSection signal={errorTypes}>
        <Bars
          rows={errorTypes.types.map((item) => ({
            key: item.type,
            label: item.label,
            note: `${item.count} ${item.count === 1 ? "erro" : "erros"}`,
            percent: item.percent,
            strong: item.type === errorTypes.main,
            // The sentence above may already end with the main type's tip.
            tip: errorTypes.text.includes(item.tip) ? "" : item.tip,
          }))}
        />
      </SignalSection>
      <SignalSection signal={autonomy}>
        <Bars
          rows={autonomy.items.map((item) => ({
            key: item.key,
            label: item.label,
            note: questions(item.count),
            percent: item.percent,
          }))}
        />
      </SignalSection>
      <PendingSection signal={pendingSessions} />
      {/* Few answers do not mean a matéria was left aside, so the block waits for enough of them. */}
      {avoided.ready && <AvoidedSection signal={avoided} />}
      <p className="mt-2 text-[13px] leading-[1.4] text-muted">
        Considera as suas respostas dos últimos {data.windowDays} dias.
      </p>
    </div>
  );
}

function questions(count: number): string {
  return `${count} ${count === 1 ? "questão" : "questões"}`;
}

/** Title and sentence of a signal; the details only with enough answers. */
function SignalSection({ signal, children }: { signal: MentorSignal; children: ReactNode }) {
  return (
    <Section>
      <SectionTitle title={signal.title} />
      <p className={`text-[15px] leading-[1.45] ${signal.ready ? "text-foreground" : "text-muted"}`}>{signal.text}</p>
      {signal.ready && children}
    </Section>
  );
}

interface BarRow {
  key: string;
  label: string;
  note: string;
  percent: number;
  /** Filled with marca-texto; the others with ink. */
  strong?: boolean;
  tip?: string;
}

function Bars({ rows }: { rows: BarRow[] }) {
  return (
    <ul className="mt-5 grid gap-4">
      {rows.map((row) => (
        <li key={row.key}>
          <p className="mb-2 flex items-baseline justify-between gap-3">
            <span className="min-w-0 text-[15px] text-foreground">
              <span className={row.strong ? "font-semibold" : undefined}>{row.label}</span>
              <span className="ml-2 text-[13px] tabular-nums text-muted">{row.note}</span>
            </span>
            <span className="shrink-0 text-[15px] font-semibold tabular-nums text-foreground">{row.percent}%</span>
          </p>
          <ProgressBar value={row.percent} tone={row.strong ? "highlight" : "ink"} />
          {row.tip && <p className="mt-2 text-[14px] leading-[1.4] text-muted">{row.tip}</p>}
        </li>
      ))}
    </ul>
  );
}

/* ─── Sessões paradas and Matérias (or Áreas) deixadas de lado: rows with one action ─── */

function ActionRow({ title, detail, href, action }: { title: string; detail: string; href: string; action: string }) {
  return (
    <li className="flex items-center gap-3 border-b border-border py-3.5 last:border-b-0 last:pb-0">
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] text-foreground">{title}</span>
        <span className="mt-0.5 block text-[14px] leading-[1.35] tabular-nums text-muted">{detail}</span>
      </span>
      <ButtonLink href={href} size="sm">
        {action}
      </ButtonLink>
    </li>
  );
}

function PendingSection({ signal }: { signal: MentorPendingSignal }) {
  return (
    <SignalSection signal={signal}>
      {(signal.mockExam || signal.items.length > 0) && (
        <ul className="mt-2">
          {signal.mockExam && (
            <ActionRow
              title={signal.mockExam.title}
              detail={signal.mockExam.text}
              href={OAB_MOCK_EXAM_HREF}
              action="Continuar"
            />
          )}
          {signal.items.map((item) => (
            <ActionRow
              key={`${item.discipline}|${item.subcategory}`}
              title={item.subcategory}
              detail={`${item.discipline} · ${item.text}`}
              href={resumeSessionHref(item)}
              action="Continuar"
            />
          ))}
        </ul>
      )}
    </SignalSection>
  );
}

function AvoidedSection({ signal }: { signal: MentorAvoidedSignal }) {
  return (
    <SignalSection signal={signal}>
      {signal.items.length > 0 && (
        <ul className="mt-2">
          {signal.items.map((item) => (
            <ActionRow
              key={item.label}
              title={item.label}
              detail={item.detail}
              href={item.subcategory ? trainingDetailHref(item.discipline, item.subcategory) : trainingAreaHref(item.discipline)}
              action="Praticar"
            />
          ))}
        </ul>
      )}
    </SignalSection>
  );
}
