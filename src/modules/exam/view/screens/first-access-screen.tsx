"use client";

import type { ReactNode } from "react";
import { useFirstAccess, FIRST_ACCESS_STEPS, type FirstAccess } from "@/src/modules/exam/controller/use-first-access";
import { isSubjectBased } from "@/src/modules/exam/model/exam-types";
import { ExamDatesFields } from "@/src/modules/exam/view/components/exam-dates-fields";
import { ExamOptions } from "@/src/modules/exam/view/components/exam-options";
import { MAX_PRIORITY_DISCIPLINES } from "@/src/modules/study-plan/model/study-plan-api";
import {
  DAY_OPTIONS,
  MINUTES_OPTIONS,
  PERIODS,
  QUESTION_OPTIONS,
} from "@/src/modules/study-plan/model/study-plan-options";
import { FocusModePicker, PriorityChips } from "@/src/modules/study-plan/view/components/plan-pickers";
import {
  Button,
  ChoiceChips,
  CognixLogo,
  MessageBox,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";

const numberOptions = (values: number[]) => values.map((value) => ({ value, label: String(value) }));

/**
 * First access (the app's FirstAccessScreen): one question per step, the exam
 * first, then each part of the study plan. Fills the viewport like login; only
 * the step body scrolls when a short screen needs it.
 */
export function FirstAccessScreen() {
  const flow = useFirstAccess();
  const total = FIRST_ACCESS_STEPS.length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between">
        {flow.stepIndex === 0 ? (
          <CognixLogo size={36} />
        ) : (
          <button
            type="button"
            onClick={flow.back}
            disabled={flow.saving}
            aria-label="Voltar"
            title="Voltar"
            className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low disabled:opacity-45"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
        )}
        <span className="text-[14px] font-semibold tabular-nums text-muted">
          Etapa {flow.stepIndex + 1} de {total}
        </span>
      </div>

      <StepProgress current={flow.stepIndex} total={total} />

      <div key={flow.step} className="-mx-1 mt-8 min-h-0 flex-1 overflow-y-auto px-1 pb-4 short:mt-5 tiny:mt-4">
        <StepContent flow={flow} />
      </div>

      <div className="grid shrink-0 gap-3 pt-2">
        {flow.saveError && <MessageBox type="error">Não foi possível salvar. Tente de novo.</MessageBox>}
        <Button
          block
          onClick={flow.next}
          disabled={flow.exam === null || (flow.step === "examDate" && flow.datesError !== null)}
          loading={flow.saving}
        >
          {flow.isLast ? "Concluir" : "Continuar"}
        </Button>
      </div>
    </div>
  );
}

function StepContent({ flow }: { flow: FirstAccess }) {
  switch (flow.step) {
    case "exam":
      return (
        <StepBody
          title="Para qual prova você vai estudar?"
          subtitle="Assim o Cognix mostra as questões certas para o seu objetivo."
        >
          <ExamOptions selected={flow.exam} onChange={flow.chooseExam} onTrackChosen={flow.next} />
        </StepBody>
      );
    case "examDate":
      return (
        <StepBody
          title="Quando é a sua prova?"
          subtitle="Assim a gente conta os dias com você. Dá para mudar depois no plano de estudos."
        >
          <div className="grid gap-5">
            <ExamDatesFields value={flow.dates} onChange={flow.updateDates} />
            {flow.datesError && <MessageBox type="error">{flow.datesError}</MessageBox>}
            <TextAction onClick={flow.skipDates} className="justify-self-start">
              Ainda não sei
            </TextAction>
          </div>
        </StepBody>
      );
    case "days":
      return (
        <StepBody
          title="Quantos dias por semana você quer estudar?"
          subtitle="Você pode mudar isso depois no plano de estudos."
        >
          <ChoiceChips
            ariaLabel="Dias por semana"
            equalWidth
            options={numberOptions(DAY_OPTIONS)}
            value={flow.plan.studyDaysPerWeek}
            onChange={(studyDaysPerWeek) => flow.updatePlan({ studyDaysPerWeek })}
          />
        </StepBody>
      );
    case "minutes":
      return (
        <StepBody title="Quanto tempo por dia?" subtitle="Em minutos, nos dias em que você estudar.">
          <ChoiceChips
            ariaLabel="Minutos por dia"
            equalWidth
            options={numberOptions(MINUTES_OPTIONS)}
            value={flow.plan.minutesPerDay}
            onChange={(minutesPerDay) => flow.updatePlan({ minutesPerDay })}
          />
        </StepBody>
      );
    case "period":
      return (
        <StepBody
          title="Qual o melhor horário para você?"
          subtitle="O período do dia em que você costuma ter tempo."
        >
          <ChoiceChips
            ariaLabel="Melhor horário"
            equalWidth
            options={PERIODS}
            value={flow.plan.preferredPeriod}
            onChange={(preferredPeriod) => flow.updatePlan({ preferredPeriod })}
          />
        </StepBody>
      );
    case "questions":
      return (
        <StepBody
          title="Qual a sua meta de questões na semana?"
          subtitle="Escolha um número que dê para cumprir toda semana."
        >
          <ChoiceChips
            ariaLabel="Meta de questões na semana"
            equalWidth
            options={numberOptions(QUESTION_OPTIONS)}
            value={flow.plan.weeklyQuestionsGoal}
            onChange={(weeklyQuestionsGoal) => flow.updatePlan({ weeklyQuestionsGoal })}
          />
        </StepBody>
      );
    case "focus":
      return (
        <StepBody title="O que pesa mais no seu progresso?" subtitle="Define como a sua semana é contada.">
          <FocusModePicker value={flow.plan.focusMode} onChange={(focusMode) => flow.updatePlan({ focusMode })} />
        </StepBody>
      );
    case "priorities":
      return (
        <StepBody
          title={
            flow.exam && isSubjectBased(flow.exam)
              ? "Quais matérias você quer priorizar?"
              : "Quais áreas você quer priorizar?"
          }
          subtitle={`Escolha até ${MAX_PRIORITY_DISCIPLINES}, ou continue sem escolher. ${flow.priorities.length} de ${MAX_PRIORITY_DISCIPLINES} escolhidas.`}
        >
          <PriorityOptions flow={flow} />
        </StepBody>
      );
  }
}

function PriorityOptions({ flow }: { flow: FirstAccess }) {
  const options = flow.priorityOptions;
  if (options === "error") {
    return (
      <div className="grid justify-items-start gap-2">
        <p className="text-[15px] text-muted">Não foi possível carregar as opções.</p>
        <TextAction onClick={flow.retryOptions}>Tentar de novo</TextAction>
      </div>
    );
  }
  if (!options) {
    return (
      <div className="flex justify-center py-6 text-foreground">
        <Spinner size={28} />
      </div>
    );
  }
  return <PriorityChips options={options} selected={flow.priorities} onToggle={flow.togglePriority} />;
}

/** Four-px segments, ink up to the current step (_StepProgress). */
function StepProgress({ current, total }: { current: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current + 1}
      aria-label="Progresso do primeiro acesso"
      className="mt-3 flex shrink-0 gap-1 short:mt-2"
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
            i <= current ? "bg-foreground" : "bg-surface-high"
          }`}
        />
      ))}
    </div>
  );
}

function StepBody({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div>
      <h1 className="text-[30px] font-bold leading-[1.15] tracking-[-0.01em] text-foreground short:text-[27px] tiny:text-[24px]">
        {title}
      </h1>
      <p className="mt-2.5 text-[16px] leading-[1.4] text-muted short:mt-2 tiny:text-[15px]">{subtitle}</p>
      <div className="mt-7 short:mt-5 tiny:mt-4">{children}</div>
    </div>
  );
}
