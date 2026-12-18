"use client";

import Link from "next/link";
import { auth } from "@/src/lib/firebase";
import { useIncludeVestibulares } from "@/src/modules/exam/controller/use-include-vestibulares";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { isSubjectBased } from "@/src/modules/exam/model/exam-types";
import { useSubjectStatuses } from "@/src/modules/training/controller/use-subject-statuses";
import { useTrainingAreas } from "@/src/modules/training/controller/use-training-areas";
import { MULTIPLAYER_INTRO_HREF } from "@/src/modules/multiplayer/model/multiplayer-routes";
import { MENTORIA_HREF } from "@/src/modules/mentor/model/mentor-types";
import { errorNotebookHref } from "@/src/modules/error-notebook/model/error-notebook-types";
import { trainingAreaHref, trainingDetailHref } from "@/src/modules/training/model/training-routes";
import type { SubcategoryItem, SubjectStatus } from "@/src/modules/training/model/training-types";
import { IncludeVestibularesSwitch } from "@/src/modules/training/view/components/include-vestibulares-switch";
import {
  sortTrainingAreas,
  trainingAreaArt,
  trainingAreaFocusTag,
  trainingSubjectCover,
} from "@/src/modules/training/view/components/training-areas-covers";
import { StudyModePanel } from "@/src/modules/study-guide/view/components/study-mode-panel";
import { OabMockEntryLink } from "@/src/modules/oab-mock/view/components/oab-mock-entry-link";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import {
  CoverCard,
  LoadingBlock,
  PageTitle,
  SectionTitle,
  TextAction,
  inputClass,
} from "@/src/shared/view/components/cognix-ui";

const STATUS_LABELS: Record<SubjectStatus, string | null> = {
  available: null,
  inProgress: "Em andamento",
  completed: "Concluída",
};

/** "5 matérias · 2.019 questões", the caption of area posters and the banner. */
function areaCaption(subjects: SubcategoryItem[]) {
  const questions = subjects.reduce((sum, s) => sum + s.total, 0);
  return `${subjects.length} ${subjects.length === 1 ? "matéria" : "matérias"} · ${questions.toLocaleString("pt-BR")} questões`;
}

/**
 * Questões (training_areas_screen.dart): area posters, or one area's subjects
 * (`?area=`, subjects_tab). OAB, Revalida and Residência are a single area and
 * open straight on their subjects, as in the app.
 */
export function TrainingAreasScreen({ area }: { area: string }) {
  const ctrl = useTrainingAreas();
  const uid = auth.currentUser?.uid ?? null;
  const examCheck = useStudyExam(uid);
  // ENEM until the server says otherwise (app's currentStudyExam).
  const exam = examCheck?.exam ?? "enem";
  const vestibulares = useIncludeVestibulares(uid, examCheck);
  const areas = sortTrainingAreas(ctrl.disciplines);
  const singleArea = isSubjectBased(exam) && areas.length === 1 ? areas[0] : null;
  const selected = singleArea ?? (areas.includes(area) ? area : null);
  const statuses = useSubjectStatuses(
    selected,
    ctrl.subcategories.filter((s) => s.discipline === selected).map((s) => s.name),
  );

  if (ctrl.initialLoading || (uid && examCheck === null)) {
    return <LoadingBlock label="Carregando áreas..." />;
  }

  if (ctrl.locked) {
    return (
      <div>
        <PageTitle
          title="Questões"
          subtitle={
            selected
              ? "As listas de questões são liberadas com um plano ativo."
              : "Escolha uma área. As questões são liberadas com um plano ativo."
          }
        />
        {exam === "oab" && <OabMockEntryLink className="mb-6 max-w-xl" />}
        <LockedContent />
      </div>
    );
  }

  if (ctrl.failed && ctrl.disciplines.length === 0) {
    return (
      <div className="grid justify-items-center gap-2 py-16 text-center">
        <p className="text-[15px] text-muted">Não deu para carregar as matérias.</p>
        <TextAction onClick={ctrl.reload}>Tentar de novo</TextAction>
      </div>
    );
  }

  if (selected) {
    return (
      <SelectedArea
        discipline={selected}
        allSubjects={ctrl.subcategories.filter((s) => s.discipline === selected)}
        subjects={ctrl.subjectsOf(selected)}
        statuses={statuses}
        search={ctrl.search}
        onSearch={ctrl.setSearch}
        showBack={singleArea === null}
        oabMock={exam === "oab"}
      />
    );
  }

  const total = areas.reduce((sum, d) => sum + ctrl.areaTotal(d), 0);
  const withVestibulares = exam === "medicina" || (exam === "enem" && vestibulares.enabled);
  const areaCount = `${areas.length} ${areas.length === 1 ? "área" : "áreas"}`;
  const subtitle =
    ctrl.loading || vestibulares.saving
      ? "Escolha uma área para treinar."
      : withVestibulares
        ? `${total.toLocaleString("pt-BR")} questões do ENEM e de vestibulares em ${areaCount}. Escolha uma para treinar.`
        : `${total.toLocaleString("pt-BR")} questões do ENEM em ${areaCount}. Escolha uma para treinar.`;

  return (
    <div>
      <PageTitle title="Questões" subtitle={subtitle} />

      {/* Six shortcuts: 2 per row, then 3 + 3, then all 6 in a row; no tile spans, so no gap. */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <Link
          href="/professores"
          className="flex items-center gap-3 rounded-[16px] border border-border px-4 py-3.5 transition hover:bg-surface-low"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-foreground">Professores</span>
            <span className="block text-[13px] text-muted">Cog e Nix, por voz</span>
          </span>
        </Link>
        <Link
          href="/flashcards"
          className="flex items-center gap-3 rounded-[16px] border border-border px-4 py-3.5 transition hover:bg-surface-low"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="15" height="14" rx="2" />
              <path d="M7 3h12a2 2 0 0 1 2 2v12" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-foreground">Flashcards</span>
            <span className="block text-[13px] text-muted">Revise no seu ritmo</span>
          </span>
        </Link>
        <Link
          href="/redacao"
          className="flex items-center gap-3 rounded-[16px] border border-border px-4 py-3.5 transition hover:bg-surface-low"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-foreground">Redação</span>
            <span className="block text-[13px] text-muted">Nota por competência</span>
          </span>
        </Link>
        <Link
          href={MULTIPLAYER_INTRO_HREF}
          className="flex items-center gap-3 rounded-[16px] border border-border px-4 py-3.5 transition hover:bg-surface-low"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-foreground">Multiplayer</span>
            <span className="block text-[13px] text-muted">Ao vivo com amigos</span>
          </span>
        </Link>
        <Link
          href="/pomodoro"
          className="flex items-center gap-3 rounded-[16px] border border-border px-4 py-3.5 transition hover:bg-surface-low"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2 2M9 2h6" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-foreground">Pomodoro</span>
            <span className="block text-[13px] text-muted">Foco e pausa</span>
          </span>
        </Link>
        <Link
          href={MENTORIA_HREF}
          className="flex items-center gap-3 rounded-[16px] border border-border px-4 py-3.5 transition hover:bg-surface-low"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="m15.5 8.5-2 5-5 2 2-5Z" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-foreground">Mentoria</span>
            <span className="block text-[13px] text-muted">Seu mentor diário</span>
          </span>
        </Link>
      </div>

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_420px] 2xl:gap-10">
        <div className="min-w-0">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-semibold text-foreground">Áreas</h2>
              <p className="mt-1 text-[14px] text-muted">Escolha uma área para abrir as matérias e começar a treinar.</p>
            </div>
            <span className="hidden text-[13px] tabular-nums text-muted sm:block">
              {areas.length} {areas.length === 1 ? "área" : "áreas"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-4">
            {areas.map((d) => {
              const art = trainingAreaArt(d);
              const tag = trainingAreaFocusTag(exam === "medicina", d);
              return (
                <div key={d} className="relative">
                  <CoverCard
                    src={art.cover}
                    title={art.title}
                    caption={areaCaption(ctrl.subcategories.filter((s) => s.discipline === d))}
                    href={trainingAreaHref(d)}
                    className="aspect-[4/3] w-full"
                    titleSize={17}
                  />
                  {tag && <CoverBadge label={tag} />}
                </div>
              );
            })}
          </div>

          {exam === "enem" && (
            <div className="mt-6 max-w-xl">
              <IncludeVestibularesSwitch
                enabled={vestibulares.enabled}
                saving={vestibulares.saving}
                error={vestibulares.error}
                onToggle={async () => {
                  if (await vestibulares.toggle()) ctrl.reload();
                }}
              />
            </div>
          )}
        </div>

        <aside className="min-w-0 xl:sticky xl:top-8">
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <h2 className="text-[20px] font-semibold text-foreground">Como você quer estudar</h2>
            <p className="mt-1 text-[14px] leading-[1.45] text-muted">
              Escolha um modo para abrir uma orientação rápida ou recolher quando quiser.
            </p>
            <div className="mt-5">
              <StudyModePanel />
            </div>
          </div>
          {/* Outside the six shortcuts (a seventh tile would leave holes in their grid). */}
          <Link
            href={errorNotebookHref({ origin: "treino", filter: null })}
            className="mt-4 flex items-center gap-3 rounded-[16px] border border-border px-4 py-3.5 transition hover:bg-surface-low"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5a2.5 2.5 0 0 0 0 5H19" />
                <path d="m9.5 8.5 4 4M13.5 8.5l-4 4" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-foreground">Caderno de erros</span>
              <span className="block text-[13px] text-muted">Revise o que você errou</span>
            </span>
          </Link>
        </aside>
      </div>
    </div>
  );
}

/** Small marca-texto tag over a cover's top-left corner (SubjectCover `statusLabel`). */
function CoverBadge({ label }: { label: string }) {
  return (
    <span className="pointer-events-none absolute left-2 top-2 rounded-[6px] bg-highlight px-2 py-[3px] text-[11.5px] font-bold text-on-highlight">
      {label}
    </span>
  );
}

/** One area: wide painting banner, then the subjects as square covers (app's SubjectsTab). */
function SelectedArea({
  discipline,
  allSubjects,
  subjects,
  statuses,
  search,
  onSearch,
  showBack,
  oabMock,
}: {
  discipline: string;
  allSubjects: SubcategoryItem[];
  subjects: SubcategoryItem[];
  statuses: Record<string, SubjectStatus>;
  search: string;
  onSearch: (value: string) => void;
  showBack: boolean;
  /** OAB students get the 80-question simulado above the subjects. */
  oabMock: boolean;
}) {
  const art = trainingAreaArt(discipline);

  return (
    <div>
      {showBack && (
        <Link
          href="/treino"
          className="-ml-1 mb-4 inline-flex h-10 items-center gap-1.5 rounded-[14px] px-1 text-[15px] font-semibold text-foreground transition hover:text-muted"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Áreas
        </Link>
      )}

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_420px] 2xl:gap-10">
        <div className="min-w-0">
          <CoverCard
            src={art.cover}
            title={art.title}
            caption={areaCaption(allSubjects)}
            position={art.bannerPosition}
            titleSize={28}
            className="h-[200px] rounded-[20px]! sm:h-[240px] xl:h-[260px]"
          />

          {oabMock && <OabMockEntryLink className="mt-4" />}

          <div className="mt-8">
            <SectionTitle title="Matérias" />

            <div className="relative mb-5 max-w-xl">
              <svg
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                aria-label="Buscar matéria"
                placeholder="Buscar matéria..."
                value={search}
                onChange={(e) => onSearch(e.target.value)}
                className={`${inputClass} pl-11`}
              />
            </div>

            {subjects.length === 0 ? (
              <p className="text-[15px] text-muted">Nenhuma matéria encontrada.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-4">
                {subjects.map((item) => {
                  const status = STATUS_LABELS[statuses[item.name] ?? "available"];
                  return (
                    <div key={`${item.discipline}-${item.name}`} className="relative">
                      <CoverCard
                        src={trainingSubjectCover(item.name, item.discipline)}
                        title={item.name}
                        caption={`${item.total.toLocaleString("pt-BR")} questões`}
                        href={trainingDetailHref(item.discipline, item.name)}
                        titleSize={15}
                        className="aspect-[4/3]"
                      />
                      {status && <CoverBadge label={status} />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {!showBack && (
          <aside className="min-w-0 xl:sticky xl:top-8">
            <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
              <h2 className="text-[22px] font-semibold text-foreground">Como você quer estudar</h2>
              <p className="mt-1 text-[14px] leading-[1.45] text-muted">
                Escolha um modo para abrir uma orientação rápida ou recolher quando quiser.
              </p>
              <div className="mt-5">
                <StudyModePanel />
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
