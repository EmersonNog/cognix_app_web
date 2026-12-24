"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clockSecondsAt, useOabMockExam, type ExamClock } from "@/src/modules/oab-mock/controller/use-oab-mock-exam";
import { OAB_MOCK_HREF, formatExamClock, oabMockResultHref } from "@/src/modules/oab-mock/model/oab-mock-types";
import { OabMockAnswerSheet } from "@/src/modules/oab-mock/view/components/oab-mock-answer-sheet";
import { SessionActionBar, SessionTopBar } from "@/src/modules/training/view/components/training-session-action-bar";
import { AnswerOption } from "@/src/modules/training/view/components/training-session-answer-option";
import { QuestionContent } from "@/src/modules/training/view/components/training-session-content";
import { Button, ButtonLink, LoadingBlock, MessageBox, Notice, TextAction } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";
import { LockedContent } from "@/src/shared/view/components/locked-content";

/** Remaining seconds of the exam, re-rendered every second while it runs. */
function useRemainingSeconds(clock: ExamClock | null, limitSeconds: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!clock) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [clock]);
  return clock ? Math.max(0, limitSeconds - clockSecondsAt(clock, now)) : limitSeconds;
}

/**
 * The simulado as FGV applies it: free navigation over the questions,
 * "Marcar para revisar", the folha de respostas, the clock, "Pausar"
 * (continue later on any device) and "Entregar". No right or wrong until
 * delivery; every mark is saved on the server as it is made.
 */
export function OabMockExamScreen() {
  const router = useRouter();
  const ctrl = useOabMockExam();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [abandoning, setAbandoning] = useState(false);
  const [abandonFailed, setAbandonFailed] = useState(false);
  const [pausing, setPausing] = useState(false);

  useEffect(() => {
    if (ctrl.deliveredId !== null) router.replace(oabMockResultHref(ctrl.deliveredId));
  }, [ctrl.deliveredId, router]);

  useEffect(() => {
    if (ctrl.abandoned) router.replace(OAB_MOCK_HREF);
  }, [ctrl.abandoned, router]);

  const limit = ctrl.exam?.limitSeconds ?? 0;
  const remaining = useRemainingSeconds(ctrl.clock, limit);

  if (ctrl.loading) return <LoadingBlock label="Abrindo o simulado…" />;

  if (ctrl.none) {
    return (
      <div className="max-w-2xl py-8">
        <Notice
          title="Nenhum simulado em andamento"
          body="Comece um simulado misto, uma prova anterior completa ou um nas suas dificuldades."
          action={
            <ButtonLink href={OAB_MOCK_HREF} size="md">
              Ir para o Simulado OAB
            </ButtonLink>
          }
        />
      </div>
    );
  }

  // Delivered (by the student, by the clock, or found already over on opening): the result takes over.
  if (ctrl.deliveredId !== null) return <LoadingBlock label="Corrigindo o simulado…" />;

  if (ctrl.locked) return <LockedContent />;

  if (ctrl.failed || !ctrl.exam || ctrl.exam.questions.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 py-16 text-center">
        <p className="text-[15px] text-muted">Não deu para abrir o simulado.</p>
        <TextAction onClick={ctrl.reload}>Tentar de novo</TextAction>
      </div>
    );
  }

  const { exam } = ctrl;
  const item = exam.questions[ctrl.currentIndex];
  const question = item.question;
  const marked = ctrl.answers[question.id] ?? null;
  const isFlagged = ctrl.flagged.has(question.id);
  const isLast = ctrl.currentIndex === exam.questions.length - 1;
  const lowTime = remaining <= 15 * 60;

  async function pauseAndLeave() {
    setPausing(true);
    await ctrl.pause();
    router.push(OAB_MOCK_HREF);
  }

  const sheet = (
    <OabMockAnswerSheet
      questions={exam.questions}
      answers={ctrl.answers}
      flagged={ctrl.flagged}
      currentIndex={ctrl.currentIndex}
      onSelect={(index) => {
        ctrl.goTo(index);
        setSheetOpen(false);
        window.scrollTo({ top: 0 });
      }}
    />
  );

  return (
    <div className="flex flex-1 flex-col">
      <SessionTopBar>
        <div className="flex h-[52px] items-center gap-2">
          <button
            type="button"
            onClick={() => setLeaveOpen(true)}
            aria-label="Pausar ou sair"
            title="Pausar ou sair"
            className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-foreground">
              Questão {item.number}
              <span className="font-normal text-muted"> de {exam.questions.length}</span>
            </p>
            <p className="truncate text-[12.5px] text-muted">{exam.title}</p>
          </div>
          <span
            className={`shrink-0 rounded-[10px] px-2 py-1 text-[15px] font-semibold tabular-nums ${
              lowTime ? "bg-highlight text-on-highlight" : "text-foreground"
            }`}
            role="timer"
            aria-label={`Tempo restante ${formatExamClock(remaining)}`}
            title="Tempo restante"
          >
            {formatExamClock(remaining)}
          </span>
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setSheetOpen(true)}>
            Folha
          </Button>
          <Button size="sm" onClick={() => setConfirmSubmit(true)} loading={ctrl.submitting}>
            Entregar
          </Button>
        </div>
      </SessionTopBar>

      <div className="grid flex-1 items-start gap-8 pt-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 max-w-3xl">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-[13px] text-muted">{question.subcategory}</p>
            <button
              type="button"
              aria-pressed={isFlagged}
              onClick={() => ctrl.toggleFlag(question.id)}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-2.5 text-[14px] font-semibold transition ${
                isFlagged ? "bg-highlight text-on-highlight" : "text-foreground hover:bg-surface-low"
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill={isFlagged ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 21V4" />
                <path d="M5 4h11l-2 4 2 4H5" />
              </svg>
              {isFlagged ? "Para revisar" : "Marcar para revisar"}
            </button>
          </div>

          <QuestionContent content={question.statement} />
          {question.alternativesIntroduction?.trim() && (
            <div className="mt-3">
              <QuestionContent content={question.alternativesIntroduction} emphasis />
            </div>
          )}

          <div role="radiogroup" aria-label="Alternativas" className="mt-4">
            {question.alternatives.map((alt) => (
              <AnswerOption
                key={alt.letter}
                letter={alt.letter}
                text={alt.text}
                fileUrl={alt.fileUrl}
                state={alt.letter === marked ? "selected" : "default"}
                selected={alt.letter === marked}
                locked={ctrl.submitting}
                onSelect={() => ctrl.answer(question.id, alt.letter)}
              />
            ))}
          </div>
          {marked && <p className="mt-2 text-[13px] text-muted">Toque de novo na alternativa marcada para apagar.</p>}
          {question.source?.trim() && (
            <p className="mt-2.5 text-[11px] leading-[1.3] text-muted">Fonte: {question.source}</p>
          )}

          {ctrl.saveFailed && (
            <div className="mt-4">
              <MessageBox type="error">
                Sem conexão: suas marcações estão guardadas nesta tela e serão salvas quando a conexão voltar.{" "}
                <TextAction onClick={ctrl.retrySave}>Tentar agora</TextAction>
              </MessageBox>
            </div>
          )}
          {ctrl.submitError && (
            <div className="mt-4">
              <MessageBox type="error">Não deu para entregar agora. Tente de novo.</MessageBox>
            </div>
          )}
        </div>

        <aside className="hidden min-w-0 lg:sticky lg:top-[60px] lg:block">
          <h2 className="mb-3 text-[17px] font-semibold text-foreground">Folha de respostas</h2>
          {sheet}
        </aside>
      </div>

      <SessionActionBar variant="session">
        <div className="flex max-w-3xl gap-3">
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={ctrl.currentIndex === 0}
            onClick={() => {
              ctrl.goTo(ctrl.currentIndex - 1);
              window.scrollTo({ top: 0 });
            }}
          >
            Anterior
          </Button>
          {isLast ? (
            <Button size="lg" className="flex-1" onClick={() => setConfirmSubmit(true)} loading={ctrl.submitting}>
              Entregar
            </Button>
          ) : (
            <Button
              variant="ink"
              size="lg"
              className="flex-1"
              onClick={() => {
                ctrl.goTo(ctrl.currentIndex + 1);
                window.scrollTo({ top: 0 });
              }}
            >
              Próxima
            </Button>
          )}
        </div>
      </SessionActionBar>

      {sheetOpen && (
        <Dialog title="Folha de respostas" onClose={() => setSheetOpen(false)} closeButton size="lg">
          {sheet}
        </Dialog>
      )}

      {confirmSubmit && (
        <Dialog
          title={ctrl.blankCount > 0 ? "Entregar com questões em branco?" : "Entregar o simulado?"}
          description={
            ctrl.blankCount > 0
              ? `${ctrl.blankCount === 1 ? "Uma questão está" : `${ctrl.blankCount} questões estão`} em branco e ${ctrl.blankCount === 1 ? "conta" : "contam"} como erro. Depois de entregar, não dá para mudar as respostas.`
              : "Depois de entregar, não dá para mudar as respostas. Você vê a nota e o gabarito na hora."
          }
          onClose={() => setConfirmSubmit(false)}
          footer={
            <>
              <Button variant="outline" size="md" onClick={() => setConfirmSubmit(false)}>
                Continuar a prova
              </Button>
              <Button
                size="md"
                loading={ctrl.submitting}
                onClick={() => {
                  setConfirmSubmit(false);
                  void ctrl.submit();
                }}
              >
                Entregar
              </Button>
            </>
          }
        />
      )}

      {leaveOpen && !confirmAbandon && (
        <Dialog
          title="Pausar o simulado?"
          description="O relógio para e suas respostas ficam salvas. Você continua de onde parou, neste ou em outro aparelho."
          onClose={() => setLeaveOpen(false)}
          footer={
            <>
              <Button variant="dangerGhost" size="md" onClick={() => setConfirmAbandon(true)}>
                Abandonar
              </Button>
              <Button variant="outline" size="md" onClick={() => setLeaveOpen(false)}>
                Voltar à prova
              </Button>
              <Button size="md" loading={pausing} onClick={() => void pauseAndLeave()}>
                Pausar e sair
              </Button>
            </>
          }
        />
      )}

      {confirmAbandon && (
        <Dialog
          alert
          title="Abandonar o simulado?"
          description="As respostas deste simulado não contam para a nota nem para o seu histórico de questões. Não dá para desfazer."
          onClose={() => {
            setConfirmAbandon(false);
            setAbandonFailed(false);
          }}
          footer={
            <>
              <Button variant="outline" size="md" onClick={() => setConfirmAbandon(false)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                size="md"
                loading={abandoning}
                onClick={async () => {
                  setAbandoning(true);
                  setAbandonFailed(false);
                  const ok = await ctrl.abandon();
                  setAbandoning(false);
                  if (!ok) setAbandonFailed(true);
                }}
              >
                Abandonar
              </Button>
            </>
          }
        >
          {abandonFailed && <MessageBox type="error">Não deu para abandonar agora. Tente de novo.</MessageBox>}
        </Dialog>
      )}
    </div>
  );
}
