"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth } from "@/src/lib/firebase";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { useOabMockHome } from "@/src/modules/oab-mock/controller/use-oab-mock-home";
import {
  OAB_MOCK_EXAM_HREF,
  OAB_MOCK_KIND_LABELS,
  formatDuration,
  formatMockDate,
  oabMockOriginHref,
  oabMockResultHref,
  type OabMockHome,
  type OabMockInProgress,
  type OabMockKind,
  type OabMockOrigin,
} from "@/src/modules/oab-mock/model/oab-mock-types";
import { Dialog } from "@/src/shared/view/components/dialog";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import {
  Button,
  ButtonLink,
  CoverCard,
  ListRow,
  LoadingBlock,
  MessageBox,
  Notice,
  ProgressBar,
  Section,
  SectionTitle,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";

/**
 * Simulado OAB: resume or abandon the one in progress, or start a new one
 * (misto, drawn per matéria in the edital's counts; a past exam whole, in the
 * original order; or a shorter one on the student's difficulties), plus the
 * history of delivered ones. Non-subscribers get the first one free; the
 * second opens the paywall.
 */
export function OabMockHomeScreen({ origin }: { origin: OabMockOrigin }) {
  const router = useRouter();
  const uid = auth.currentUser?.uid ?? null;
  const examCheck = useStudyExam(uid);
  const ctrl = useOabMockHome();
  const backHref = oabMockOriginHref(origin);

  useEffect(() => {
    if (ctrl.started) router.push(OAB_MOCK_EXAM_HREF);
  }, [ctrl.started, router]);

  if (ctrl.loading || (uid && examCheck === null)) {
    return (
      <div>
        <BackLink href={backHref} />
        <LoadingBlock label="Carregando o simulado…" />
      </div>
    );
  }

  // The saved exam says it first; the server's `oab_only` covers a stale cache.
  if (ctrl.notOab || (examCheck && !examCheck.failed && examCheck.exam !== "oab")) {
    return (
      <div className="max-w-2xl">
        <BackLink href={backHref} />
        <Notice
          title="Simulado só para a OAB"
          body="O simulado é para quem estuda para o Exame de Ordem. Você pode trocar a sua prova no Perfil."
          action={
            <ButtonLink href="/perfil" size="md">
              Ir para o Perfil
            </ButtonLink>
          }
        />
      </div>
    );
  }

  if (ctrl.paywall) {
    return (
      <div>
        <BackLink href={backHref} />
        <div className="mx-auto mb-6 max-w-md">
          <MessageBox type="info">
            Você já usou o seu simulado grátis. Com um plano ativo, faça quantos simulados quiser.
          </MessageBox>
        </div>
        <LockedContent />
        <div className="mt-4 text-center">
          <TextAction onClick={ctrl.closePaywall}>Voltar</TextAction>
        </div>
      </div>
    );
  }

  if (ctrl.failed || !ctrl.data) {
    return (
      <div>
        <BackLink href={backHref} />
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para carregar o simulado.</p>
          <TextAction onClick={ctrl.reload}>Tentar de novo</TextAction>
        </div>
      </div>
    );
  }

  const { data } = ctrl;
  return (
    <div className="pb-6">
      <BackLink href={backHref} />
      <CoverCard
        src="/covers/oab.jpg"
        title="Simulado OAB"
        caption={`1ª fase: ${data.blueprint.passMark} acertos em ${data.blueprint.totalQuestions} questões para passar`}
        titleSize={28}
        className="mb-6 h-[150px] w-full rounded-[20px]! sm:h-[190px]"
      />

      <div className="grid items-start gap-x-10 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
        <div className="min-w-0">
          {data.inProgress ? (
            <InProgressSection
              item={data.inProgress}
              abandoning={ctrl.abandoning}
              abandonFailed={ctrl.abandonFailed}
              onAbandon={ctrl.abandon}
            />
          ) : (
            <StartSection data={data} starting={ctrl.starting} startError={ctrl.startError} onStart={ctrl.start} />
          )}
          <HistorySection data={data} />
        </div>
        <div className="min-w-0">
          <AboutSection data={data} />
        </div>
      </div>
    </div>
  );
}

function InProgressSection({
  item,
  abandoning,
  abandonFailed,
  onAbandon,
}: {
  item: OabMockInProgress;
  abandoning: boolean;
  abandonFailed: boolean;
  onAbandon: (id: number) => Promise<boolean>;
}) {
  const [confirm, setConfirm] = useState(false);
  return (
    <Section>
      <SectionTitle title="Simulado em andamento" />
      <div className="rounded-[20px] border border-border p-5">
        <p className="text-[17px] font-semibold text-foreground">{item.title}</p>
        <p className="mt-1 text-[14px] tabular-nums text-muted">
          {item.answeredCount} de {item.totalQuestions} respondidas
          {item.flaggedCount > 0 && ` · ${item.flaggedCount} para revisar`} · restam {formatDuration(item.remainingSeconds)}
        </p>
        <ProgressBar value={(item.answeredCount / item.totalQuestions) * 100} className="mt-3" />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <ButtonLink href={OAB_MOCK_EXAM_HREF} size="md">
            Continuar
          </ButtonLink>
          <Button variant="dangerGhost" size="md" onClick={() => setConfirm(true)}>
            Abandonar
          </Button>
        </div>
        <p className="mt-3 text-[13px] text-muted">O relógio só corre com o simulado aberto, em qualquer aparelho.</p>
      </div>
      {confirm && (
        <Dialog
          alert
          title="Abandonar o simulado?"
          description="As respostas deste simulado não contam para a nota nem para o seu histórico de questões. Não dá para desfazer."
          onClose={() => setConfirm(false)}
          footer={
            <>
              <Button variant="outline" size="md" onClick={() => setConfirm(false)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                size="md"
                loading={abandoning}
                onClick={async () => {
                  if (await onAbandon(item.id)) setConfirm(false);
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
    </Section>
  );
}

/** `starting` is the `kind:examLabel` key of the button being started (its spinner). */
function StartSection({
  data,
  starting,
  startError,
  onStart,
}: {
  data: OabMockHome;
  starting: string | null;
  startError: string | null;
  onStart: (kind: OabMockKind, examLabel: string | null) => Promise<void>;
}) {
  const [pastOpen, setPastOpen] = useState(false);
  const { access, focused } = data;
  const freeNote = !access.hasFullAccess
    ? access.freeAvailable
      ? "Seu primeiro simulado é grátis, do começo ao resultado."
      : "Você já usou o seu simulado grátis. Com um plano ativo, faça quantos quiser."
    : null;

  return (
    <Section>
      <SectionTitle title="Novo simulado" subtitle="Escolha como quer fazer a prova." />
      {freeNote && (
        <div className="mb-4">
          <MessageBox type="info">{freeNote}</MessageBox>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col rounded-[20px] border border-border p-5">
          <p className="text-[17px] font-semibold text-foreground">{OAB_MOCK_KIND_LABELS.mixed}</p>
          <p className="mt-1 flex-1 text-[14px] leading-[1.45] text-muted">
            {data.blueprint.totalQuestions} questões sorteadas na quantidade do edital de cada matéria, priorizando as que
            você ainda não respondeu e as provas mais recentes.
          </p>
          <Button
            size="md"
            className="mt-4"
            loading={starting === "mixed:"}
            disabled={starting !== null}
            onClick={() => void onStart("mixed", null)}
          >
            Começar
          </Button>
        </div>
        <div className="flex flex-col rounded-[20px] border border-border p-5">
          <p className="text-[17px] font-semibold text-foreground">{OAB_MOCK_KIND_LABELS.past_exam}</p>
          <p className="mt-1 flex-1 text-[14px] leading-[1.45] text-muted">
            Um Exame de Ordem completo, na ordem original da prova.
          </p>
          <Button
            variant="outline"
            size="md"
            className="mt-4"
            loading={starting?.startsWith("past_exam:") ?? false}
            disabled={starting !== null || data.pastExams.length === 0}
            onClick={() => setPastOpen(true)}
          >
            {data.pastExams.length === 0 ? "Nenhuma prova completa" : "Escolher a prova"}
          </Button>
        </div>
        {focused && (
          <div className="flex flex-col rounded-[20px] border border-border p-5 sm:col-span-2">
            <p className="text-[17px] font-semibold text-foreground">{OAB_MOCK_KIND_LABELS.focused}</p>
            <p id="focused-mock-text" className="mt-1 text-[14px] leading-[1.45] text-muted">
              {focused.text}
              {focused.available && focused.subjects.length > 0 && ` Matérias: ${focused.subjects.join(", ")}.`}
            </p>
            <Button
              variant="outline"
              size="md"
              className="mt-4 sm:self-start"
              aria-describedby="focused-mock-text"
              loading={starting === "focused:"}
              disabled={starting !== null || !focused.available}
              onClick={() => void onStart("focused", null)}
            >
              Começar
            </Button>
          </div>
        )}
      </div>

      {startError && (
        <div className="mt-4">
          <MessageBox type="error">{startError}</MessageBox>
        </div>
      )}

      {pastOpen && (
        <Dialog
          title="Escolha a prova"
          description="Só aparecem as provas com todas as questões no banco."
          onClose={() => setPastOpen(false)}
          closeButton
          size="lg"
        >
          <div className="-mt-2">
            {data.pastExams.map((exam) => (
              <ListRow
                key={exam.examLabel}
                title={exam.title}
                subtitle={exam.year ? `${exam.year} · ${exam.questionCount} questões` : `${exam.questionCount} questões`}
                trailing={starting === `past_exam:${exam.examLabel}` ? "Abrindo…" : undefined}
                onClick={
                  starting
                    ? undefined
                    : () => {
                        setPastOpen(false);
                        void onStart("past_exam", exam.examLabel);
                      }
                }
              />
            ))}
          </div>
        </Dialog>
      )}
    </Section>
  );
}

function HistorySection({ data }: { data: OabMockHome }) {
  return (
    <Section>
      <SectionTitle title="Simulados feitos" count={data.history.length > 0 ? data.history.length : undefined} />
      {data.history.length === 0 ? (
        <p className="text-[15px] leading-[1.45] text-muted">Os simulados que você entregar aparecem aqui, com a nota.</p>
      ) : (
        <div>
          {data.history.map((item) => (
            <ListRow
              key={item.id}
              title={item.title}
              subtitle={[formatMockDate(item.finishedAt), item.passed === null ? "" : item.passed ? "Aprovado" : "Não aprovado"]
                .filter(Boolean)
                .join(" · ")}
              trailing={`${item.correctCount}/${item.total}`}
              href={oabMockResultHref(item.id)}
            />
          ))}
        </div>
      )}
    </Section>
  );
}

/** How it works, with the edital's distribution (from the API's blueprint). */
function AboutSection({ data }: { data: OabMockHome }) {
  const { blueprint, focused } = data;
  return (
    <Section>
      <SectionTitle title="Como funciona" />
      <ul className="grid gap-2 text-[15px] leading-[1.45] text-muted">
        <li>
          Simulado misto e prova anterior: {blueprint.totalQuestions} questões de 4 alternativas em{" "}
          {formatDuration(blueprint.timeLimitSeconds)}, com aprovação a partir de {blueprint.passMark} acertos.
        </li>
        {focused && focused.totalQuestions > 0 && (
          <li>
            Nas suas dificuldades: {focused.totalQuestions} questões em {formatDuration(focused.timeLimitSeconds)}, só para
            treino, sem nota de aprovação.
          </li>
        )}
        <li>Ao fim do tempo, o simulado é entregue sozinho.</li>
        <li>Navegue livremente, marque questões para revisar e veja a folha de respostas.</li>
        <li>Certo e errado só aparecem depois de entregar.</li>
        <li>Pause quando quiser e continue depois, neste ou em outro aparelho.</li>
      </ul>
      {blueprint.subjects.length > 0 && (
        <details className="group mt-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] font-semibold text-foreground">
            Questões por matéria (edital FGV)
            <svg className="shrink-0 text-muted transition-transform group-open:rotate-180" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </summary>
          <ul className="mt-1">
            {blueprint.subjects.map((subject) => (
              <li key={subject.name} className="flex items-baseline justify-between gap-3 border-b border-border py-2 last:border-b-0">
                <span className="min-w-0 truncate text-[14px] text-foreground">{subject.name}</span>
                <span className="shrink-0 text-[14px] tabular-nums text-muted">{subject.count}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Section>
  );
}
