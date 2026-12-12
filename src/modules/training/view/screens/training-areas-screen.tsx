"use client";

import { useTrainingAreas } from "@/src/modules/training/controller/use-training-areas";
import { LockedContent } from "@/src/shared/view/components/locked-content";
import {
  CoverCard,
  LoadingBlock,
  MessageBox,
  PageTitle,
  SectionTitle,
  inputClass,
} from "@/src/shared/view/components/cognix-ui";
import {
  trainingAreaArt,
  trainingSubjectCover,
} from "@/src/modules/training/view/components/training-areas-covers";
import type { SubcategoryItem } from "@/src/modules/training/model/training-types";

/** "5 matérias · 2.019 questões", the caption of area posters and the banner. */
function areaCaption(subjects: SubcategoryItem[]) {
  const questions = subjects.reduce((sum, s) => sum + s.total, 0);
  return `${subjects.length} ${subjects.length === 1 ? "matéria" : "matérias"} · ${questions.toLocaleString("pt-BR")} questões`;
}

export function TrainingAreasScreen() {
  const ctrl = useTrainingAreas();

  if (ctrl.locked) return <LockedContent />;

  const hasSelection = ctrl.selectedDiscipline !== "Todas";
  const disciplineList = ctrl.disciplines.filter((d) => d !== "Todas");
  const ready = !ctrl.loading && !ctrl.error;

  return (
    <div>
      {!hasSelection && (
        <PageTitle title="Treino" subtitle="Escolha uma área para treinar." />
      )}

      {ctrl.loading && <LoadingBlock label="Carregando áreas..." />}

      {ctrl.error && <MessageBox type="error">{ctrl.error}</MessageBox>}

      {ready && !hasSelection && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {disciplineList.map((d) => {
            const art = trainingAreaArt(d);
            return (
              <CoverCard
                key={d}
                src={art.cover}
                title={art.title}
                caption={areaCaption(ctrl.filtered.filter((s) => s.discipline === d))}
                onClick={() => ctrl.setSelectedDiscipline(d)}
                className="aspect-[2/3] w-full"
              />
            );
          })}
        </div>
      )}

      {ready && hasSelection && (
        <SelectedArea
          discipline={ctrl.selectedDiscipline}
          subjects={ctrl.filtered}
          search={ctrl.search}
          onSearch={ctrl.setSearch}
          onBack={() => {
            ctrl.setSelectedDiscipline("Todas");
            ctrl.setSearch("");
          }}
        />
      )}
    </div>
  );
}

/** One area: wide painting banner, then the subjects as square covers (app's SubjectsTab). */
function SelectedArea({
  discipline,
  subjects,
  search,
  onSearch,
  onBack,
}: {
  discipline: string;
  subjects: SubcategoryItem[];
  search: string;
  onSearch: (value: string) => void;
  onBack: () => void;
}) {
  const art = trainingAreaArt(discipline);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="-ml-1 mb-4 inline-flex h-10 items-center gap-1.5 rounded-[14px] px-1 text-[15px] font-semibold text-foreground transition hover:text-muted"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        Áreas
      </button>

      <CoverCard
        src={art.cover}
        title={art.title}
        caption={areaCaption(subjects)}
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
          {subjects.map((item) => (
            <CoverCard
              key={`${item.discipline}-${item.name}`}
              src={trainingSubjectCover(item.name, item.discipline)}
              title={item.name}
              caption={`${item.total.toLocaleString("pt-BR")} questões`}
              href={`/treino/sessao?disciplina=${encodeURIComponent(item.discipline)}&subcategoria=${encodeURIComponent(item.name)}`}
              titleSize={15}
              className="aspect-square"
            />
          ))}
        </div>
      )}
    </div>
  );
}
