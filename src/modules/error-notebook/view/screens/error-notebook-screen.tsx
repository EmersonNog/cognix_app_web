"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { useErrorNotebook } from "@/src/modules/error-notebook/controller/use-error-notebook";
import {
  errorNotebookHref,
  errorNotebookOriginHref,
  errorNotebookQuestionHref,
  nextReviewLabel,
  sameNotebookFilter,
  wrongAtLabel,
  type ErrorNotebookFilter,
  type ErrorNotebookGroup,
  type ErrorNotebookItem,
  type ErrorNotebookView,
} from "@/src/modules/error-notebook/model/error-notebook-types";
import { mentorSubjectLabel } from "@/src/modules/mentor/model/mentor-types";
import { notebookSessionHref } from "@/src/modules/training/model/training-routes";
import {
  Button,
  ButtonLink,
  ChoiceChips,
  Chevron,
  LoadingBlock,
  MessageBox,
  Notice,
  PageTitle,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";
import { InlineMarkdown } from "@/src/shared/view/components/inline-markdown";
import { LockedPreview } from "@/src/shared/view/components/locked-preview";

/** Chip value of "Todas"; the others are `area\0matéria`. */
const ALL = "";

function filterKey(filter: ErrorNotebookFilter): string {
  return `${filter.discipline}\u0000${filter.subcategory}`;
}

/**
 * Caderno de erros (the app's error notebook screen): the questions whose
 * latest answer is wrong, filtered by matéria, each opening its correction;
 * "Praticar estas" opens a round of the filtered questions in the usual
 * session screen. Opened from the Mentoria and from Questões.
 */
export function ErrorNotebookScreen({ view }: { view: ErrorNotebookView }) {
  const router = useRouter();
  const notebook = useErrorNotebook(view.filter);
  const current: ErrorNotebookView = { origin: view.origin, filter: notebook.filter };

  function changeFilter(next: ErrorNotebookFilter | null) {
    if (sameNotebookFilter(next, notebook.filter)) return;
    notebook.changeFilter(next);
    // The URL keeps the filter, so coming back from a question or a round restores it.
    router.replace(errorNotebookHref({ origin: view.origin, filter: next }), { scroll: false });
  }

  return (
    <div className="pb-6">
      <BackLink href={errorNotebookOriginHref(view.origin)} />
      <PageTitle
        title="Caderno de erros"
        subtitle="As questões que você errou e ainda não marcou como aprendidas. Cada erro volta em revisões espaçadas."
      />

      {notebook.locked ? (
        <LockedPreview
          title="Seu caderno de erros"
          body="Guarde cada questão errada, revise no tempo certo e pratique só o que falta, com um plano ativo."
        >
          <NotebookBody
            items={LOCKED_SAMPLE}
            total={LOCKED_SAMPLE.length}
            groups={[]}
            view={current}
            onFilter={() => {}}
          />
        </LockedPreview>
      ) : notebook.failed ? (
        <div className="grid justify-items-center gap-2 py-16 text-center">
          <p className="text-[15px] text-muted">Não deu para carregar o seu caderno de erros.</p>
          <TextAction onClick={notebook.reload}>Tentar de novo</TextAction>
        </div>
      ) : (
        <NotebookBody
          items={notebook.items}
          total={notebook.total}
          groups={notebook.groups}
          view={current}
          loading={notebook.loading}
          onFilter={changeFilter}
          more={
            notebook.hasMore || notebook.moreFailed ? (
              <div className="mt-5 grid justify-items-center gap-3">
                {notebook.moreFailed && <MessageBox type="error">Não deu para carregar mais questões.</MessageBox>}
                <Button variant="outline" size="md" loading={notebook.loadingMore} onClick={notebook.loadMore}>
                  Carregar mais
                </Button>
              </div>
            ) : null
          }
        />
      )}
    </div>
  );
}

function NotebookBody({
  items,
  total,
  groups,
  view,
  loading = false,
  onFilter,
  more = null,
}: {
  items: ErrorNotebookItem[];
  total: number;
  groups: ErrorNotebookGroup[];
  view: ErrorNotebookView;
  loading?: boolean;
  onFilter: (filter: ErrorNotebookFilter | null) => void;
  more?: ReactNode;
}) {
  const notebookTotal = groups.reduce((sum, group) => sum + group.count, 0);
  // The same matéria name in two areas: the chip names the area too.
  const repeated = new Set(
    groups.map((group) => group.subcategory).filter((name, index, names) => names.indexOf(name) !== index),
  );
  const options = [
    { value: ALL, label: notebookTotal > 0 ? `Todas (${notebookTotal})` : "Todas" },
    ...groups.map((group) => ({
      value: filterKey(group),
      label: `${repeated.has(group.subcategory) && group.discipline ? `${group.subcategory} · ${group.discipline}` : group.subcategory} (${group.count})`,
    })),
  ];
  const selected = view.filter ? filterKey(view.filter) : ALL;

  return (
    <div className="grid items-start gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        {groups.length > 1 && (
          <div className="mb-5">
            <ChoiceChips
              ariaLabel="Filtrar por matéria"
              options={options}
              value={selected}
              onChange={(value) => onFilter(value === ALL ? null : (groups.find((group) => filterKey(group) === value) ?? null))}
            />
          </div>
        )}

        {loading ? (
          <LoadingBlock label="Abrindo o caderno…" />
        ) : items.length === 0 ? (
          <Notice
            title={view.filter ? "Nada para revisar nesta matéria" : "Nenhum erro guardado"}
            body={
              view.filter
                ? "As questões desta matéria já saíram do caderno. Escolha outra matéria."
                : "Quando você errar uma questão, ela entra aqui para você revisar até aprender."
            }
          />
        ) : (
          <>
            <ul>
              {items.map((item) => (
                <li key={item.questionId}>
                  <NotebookRow item={item} href={errorNotebookQuestionHref(item.questionId, view)} />
                </li>
              ))}
            </ul>
            {more}
          </>
        )}
      </div>

      <aside className="min-w-0 rounded-[20px] border border-border bg-surface-low p-5 xl:sticky xl:top-8">
        <p className="text-[28px] font-semibold leading-none tabular-nums text-foreground">{loading ? "—" : total}</p>
        <p className="mt-1.5 text-[14px] text-muted">
          {total === 1 ? "questão para revisar" : "questões para revisar"}
          {view.filter ? ` em ${view.filter.subcategory}` : ""}
        </p>
        <p className="mt-4 text-[15px] leading-[1.45] text-foreground">
          Pratique estas questões numa rodada. Quem acertar sai do caderno; quem errar volta para a revisão.
        </p>
        {total > 0 && !loading ? (
          <ButtonLink href={notebookSessionHref(view.filter)} block className="mt-4">
            Praticar estas
          </ButtonLink>
        ) : (
          <Button block disabled className="mt-4">
            Praticar estas
          </Button>
        )}
      </aside>
    </div>
  );
}

function NotebookRow({ item, href }: { item: ErrorNotebookItem; href: string }) {
  const details = [
    item.wrongAt ? wrongAtLabel(item.wrongAt) : null,
    item.nextReview ? nextReviewLabel(item.nextReview) : null,
  ].filter(Boolean);
  return (
    <Link
      href={href}
      className="flex w-full items-start gap-3 border-b border-border py-4 text-left transition hover:bg-surface-low"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] text-muted">{mentorSubjectLabel(item)}</span>
        <span className="mt-1 line-clamp-2 font-[family-name:var(--font-reading)] text-[16px] leading-[1.45] text-foreground">
          <InlineMarkdown text={item.statement || "Questão sem enunciado em texto"} />
        </span>
        {details.length > 0 && <span className="mt-1 block text-[13px] text-muted">{details.join(" · ")}</span>}
      </span>
      {item.selectedLetter && (
        <span className="shrink-0 pt-6 text-[15px] font-semibold tabular-nums text-danger" title="Sua resposta">
          {item.selectedLetter}
        </span>
      )}
      <Chevron className="mt-6" />
    </Link>
  );
}

/** Example rows behind the lock. */
const LOCKED_SAMPLE: ErrorNotebookItem[] = [
  {
    questionId: 1,
    statement: "Um carro parte do repouso com aceleração constante de 2 m/s². Qual a distância percorrida em 10 s?",
    discipline: "",
    subcategory: "Física",
    tema: "Cinemática",
    selectedLetter: "B",
    wrongAt: null,
    nextReview: null,
  },
  {
    questionId: 2,
    statement: "A função f(x) = 2x² − 8x + 6 atinge o valor mínimo quando x vale:",
    discipline: "",
    subcategory: "Matemática",
    tema: "Funções",
    selectedLetter: "D",
    wrongAt: null,
    nextReview: null,
  },
  {
    questionId: 3,
    statement: "No trecho, o uso das aspas tem a função de:",
    discipline: "",
    subcategory: "Português",
    tema: null,
    selectedLetter: "A",
    wrongAt: null,
    nextReview: null,
  },
];
