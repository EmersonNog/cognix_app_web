"use client";

import Link from "next/link";
import { auth } from "@/src/lib/firebase";
import { useIncludeVestibulares } from "@/src/modules/exam/controller/use-include-vestibulares";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { isSubjectBased } from "@/src/modules/exam/model/exam-types";
import { useSubjectStatuses } from "@/src/modules/training/controller/use-subject-statuses";
import { useTrainingAreas } from "@/src/modules/training/controller/use-training-areas";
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

      <StudyModePanel />

      {exam === "enem" && (
        <div className="mb-4">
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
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
                className="aspect-[2/3] w-full"
              />
              {tag && <CoverBadge label={tag} />}
            </div>
          );
        })}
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
}: {
  discipline: string;
  allSubjects: SubcategoryItem[];
  subjects: SubcategoryItem[];
  statuses: Record<string, SubjectStatus>;
  search: string;
  onSearch: (value: string) => void;
  showBack: boolean;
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

      {/* Single-area exams open here: the study buttons sit on top, as on the areas grid. */}
      {!showBack && <StudyModePanel />}

      <CoverCard
        src={art.cover}
        title={art.title}
        caption={areaCaption(allSubjects)}
        position={art.bannerPosition}
        titleSize={26}
        className="h-[190px] rounded-[20px]! sm:h-[240px]"
      />

      <div className="my-6 border-t border-border" />

      <SectionTitle title="Matérias" />

      <div className="relative mb-5">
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
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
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
                  className="aspect-square"
                />
                {status && <CoverBadge label={status} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
