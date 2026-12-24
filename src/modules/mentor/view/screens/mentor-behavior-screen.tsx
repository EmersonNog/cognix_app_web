"use client";

import type { ReactNode } from "react";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { useMentorBehavior } from "@/src/modules/mentor/controller/use-mentor-behavior";
import {
  MENTORIA_HREF,
  type MentorAttemptsSignal,
  type MentorBehavior,
  type MentorBlankSignal,
  type MentorExplanationsSignal,
  type MentorInterruptionsSignal,
  type MentorLevelsSignal,
  type MentorPendingSignal,
  type MentorSignal,
} from "@/src/modules/mentor/model/mentor-types";
import {
  ActionRow,
  Bars,
  PracticeRows,
  questionsLabel,
  SignalText,
  type BarRow,
} from "@/src/modules/mentor/view/components/mentor-signal-parts";
import { OAB_MOCK_EXAM_HREF } from "@/src/modules/oab-mock/model/oab-mock-types";
import { resumeSessionHref } from "@/src/modules/training/model/training-routes";
import {
  LoadingBlock,
  PageTitle,
  Section,
  SectionTitle,
  Stat,
  StatRow,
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
  const { bestTime, longSessions, errorTypes, autonomy, pendingSessions, avoided, attempts, interruptions, blank } = data;
  const { levels, explanations } = data;
  const windows = [
    `Considera as suas respostas dos últimos ${data.windowDays} dias`,
    levels && "o nível por matéria olha os últimos 90 dias",
    blank && "as questões em branco vêm dos seus simulados terminados mais recentes",
  ];
  return (
    <div>
      {levels && <LevelsSection signal={levels} />}
      <SignalSection signal={bestTime}>
        <Bars
          rows={bestTime.periods.map((period) => ({
            key: period.key,
            label: period.label,
            note: `${period.hours} · ${questionsLabel(period.answered)}`,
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
            note: questionsLabel(group.answered),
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
            note: questionsLabel(item.count),
            percent: item.percent,
          }))}
        />
      </SignalSection>
      {explanations && <ExplanationsSection signal={explanations} />}
      <PendingSection signal={pendingSessions} />
      {/* Few answers do not mean a matéria was left aside, so the block waits for enough of them. */}
      {avoided.ready && (
        <SignalSection signal={avoided}>
          <PracticeRows items={avoided.items} />
        </SignalSection>
      )}
      {attempts && <AttemptsSection signal={attempts} />}
      {interruptions && <InterruptionsSection signal={interruptions} />}
      {blank && <BlankSection signal={blank} />}
      <p className="mt-2 text-[13px] leading-[1.4] text-muted">{windows.filter(Boolean).join("; ")}.</p>
    </div>
  );
}

/** Title and sentence of a signal; the details only with enough answers. */
function SignalSection({ signal, children }: { signal: MentorSignal; children: ReactNode }) {
  return (
    <Section>
      <SectionTitle title={signal.title} />
      <SignalText signal={signal} />
      {signal.ready && children}
    </Section>
  );
}

function LevelsSection({ signal }: { signal: MentorLevelsSignal }) {
  return (
    <SignalSection signal={signal}>
      <PracticeRows
        items={signal.items.map((item) => ({
          discipline: item.discipline,
          subcategory: item.subcategory,
          label: item.label,
          detail: `${item.levelLabel} · ${questionsLabel(item.answered)}`,
        }))}
      />
    </SignalSection>
  );
}

function ExplanationsSection({ signal }: { signal: MentorExplanationsSignal }) {
  return (
    <SignalSection signal={signal}>
      {signal.items.length > 0 && (
        <Bars
          rows={signal.items.map((item) => ({
            key: item.format,
            label: item.label,
            note: `ajudou em ${item.helpful} de ${item.total}`,
            percent: Math.round((item.helpful / item.total) * 100),
            strong: item.format === signal.preferred,
          }))}
        />
      )}
    </SignalSection>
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

function AttemptsSection({ signal }: { signal: MentorAttemptsSignal }) {
  const { firstTry, retried, recovered, notRetried } = signal;
  const rows: BarRow[] = [];
  if (firstTry !== null) rows.push({ key: "first_try", label: "Acerto na primeira tentativa", percent: firstTry });
  if (retried > 0) {
    rows.push({
      key: "recovered",
      label: "Acerto ao refazer",
      note: `${recovered} de ${retried}`,
      percent: Math.round((recovered / retried) * 100),
    });
  }
  return (
    <SignalSection signal={signal}>
      {rows.length > 0 && <Bars rows={rows} />}
      {notRetried > 0 && (
        <p className="mt-4 text-[14px] leading-[1.4] tabular-nums text-muted">
          {notRetried === 1 ? "1 questão errada ainda não refeita" : `${notRetried} questões erradas ainda não refeitas`}
        </p>
      )}
    </SignalSection>
  );
}

function InterruptionsSection({ signal }: { signal: MentorInterruptionsSignal }) {
  const { count, resumed, unanswered } = signal;
  return (
    <SignalSection signal={signal}>
      {count > 0 && (
        <div className="mt-4">
          <StatRow>
            <Stat value={count} label={count === 1 ? "parada" : "paradas"} />
            <Stat value={resumed} label={resumed === 1 ? "retomada" : "retomadas"} />
            {/* Full simulados stay out of this sum, so a zero would not mean that nothing was left. */}
            {unanswered > 0 && (
              <Stat value={unanswered} label={unanswered === 1 ? "questão sem resposta" : "questões sem resposta"} />
            )}
          </StatRow>
        </div>
      )}
    </SignalSection>
  );
}

function BlankSection({ signal }: { signal: MentorBlankSignal }) {
  const { blank, total, exams } = signal;
  return (
    <SignalSection signal={signal}>
      {total > 0 && (
        <Bars
          rows={[
            {
              key: "blank",
              label: "Em branco",
              note: `${blank} de ${total} · ${exams} ${exams === 1 ? "simulado" : "simulados"}`,
              percent: Math.round((blank / total) * 100),
            },
          ]}
        />
      )}
    </SignalSection>
  );
}
