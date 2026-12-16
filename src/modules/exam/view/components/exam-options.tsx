"use client";

import { useState } from "react";
import type { StudyExam } from "@/src/modules/exam/model/exam-types";

// Rembrandt, A Lição de Anatomia do Dr. Tulp (1632), Mauritshuis.
const MEDICINA_COVER = "/covers/medicina.jpg";
// Thomas Eakins, The Agnew Clinic (1889).
const RESIDENCIA_COVER = "/covers/residencia.jpg";
// Luke Fildes, The Doctor (1891), Tate.
const REVALIDA_COVER = "/covers/revalida.jpg";

const MEDICINA_TRACKS: readonly StudyExam[] = ["medicina", "revalida", "residencia"];

function medicinaSubtitle(selected: StudyExam | null) {
  switch (selected) {
    case "medicina":
      return "Vestibular de Medicina.";
    case "revalida":
      return "Revalida.";
    case "residencia":
      return "Residência Médica.";
    default:
      return "Vestibular de Medicina, Residência Médica e Revalida.";
  }
}

/**
 * ENEM, OAB and Medicina as picture rows (exam_options.dart); used in the
 * first-access setup and on /prova. Medicina opens its tracks in place:
 * Vestibular de Medicina, Residência Médica and Revalida.
 */
export function ExamOptions({
  selected,
  onChange,
  onTrackChosen,
}: {
  selected: StudyExam | null;
  onChange: (exam: StudyExam) => void;
  /** Called right after a Medicina track is chosen, so the flow can move on. */
  onTrackChosen?: () => void;
}) {
  const [medicinaOpen, setMedicinaOpen] = useState(false);

  function chooseTrack(exam: StudyExam) {
    onChange(exam);
    onTrackChosen?.();
  }

  if (medicinaOpen) {
    return (
      <div className="grid gap-3 short:gap-2.5">
        <button
          type="button"
          onClick={() => setMedicinaOpen(false)}
          className="flex items-center gap-2 justify-self-start rounded-[10px] px-1 py-1.5 text-[15px] font-semibold text-muted transition hover:text-foreground"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Todas as provas
        </button>
        <ExamOption
          cover={MEDICINA_COVER}
          title="Vestibular de Medicina"
          subtitle="ENEM e vestibulares • foco em Biologia, Química e Física"
          selected={selected === "medicina"}
          onClick={() => chooseTrack("medicina")}
        />
        <ExamOption
          cover={RESIDENCIA_COVER}
          title="Residência Médica"
          subtitle="Para médicos formados • provas de residência (ENARE, USP, AMRIGS…)"
          selected={selected === "residencia"}
          onClick={() => chooseTrack("residencia")}
        />
        <ExamOption
          cover={REVALIDA_COVER}
          title="Revalida"
          subtitle="Para médicos formados no exterior • 1ª etapa do INEP"
          selected={selected === "revalida"}
          onClick={() => chooseTrack("revalida")}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-3 short:gap-2.5 md:grid-cols-2 2xl:grid-cols-3">
      <ExamOption
        cover="/covers/questoes.jpg"
        title="ENEM"
        subtitle="Vestibular. Questões das provas do ENEM, por área e matéria."
        selected={selected === "enem"}
        onClick={() => onChange("enem")}
      />
      <ExamOption
        cover="/covers/oab.jpg"
        title="OAB"
        subtitle="Estudante de Direito. Questões do Exame de Ordem, por matéria."
        selected={selected === "oab"}
        onClick={() => onChange("oab")}
      />
      <ExamOption
        cover={MEDICINA_COVER}
        title="Medicina"
        subtitle={medicinaSubtitle(selected)}
        selected={selected !== null && MEDICINA_TRACKS.includes(selected)}
        opensMore
        onClick={() => setMedicinaOpen(true)}
      />
    </div>
  );
}

/** One picture row: 64px cover, 19 bold title, muted subtitle, lime check when chosen. */
function ExamOption({
  cover,
  title,
  subtitle,
  selected,
  opensMore = false,
  onClick,
}: {
  cover: string;
  title: string;
  subtitle: string;
  selected: boolean;
  /** Opens more choices: a chevron instead of the empty radio. */
  opensMore?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={opensMore ? undefined : selected}
      aria-label={`${title}. ${subtitle}`}
      onClick={onClick}
      className={`flex w-full items-center gap-4 rounded-[16px] border bg-surface-low p-4 text-left transition hover:bg-surface sm:p-5 ${
        selected ? "border-2 border-foreground" : "border border-border"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static public art */}
      <img
        src={cover}
        alt=""
        width={96}
        height={96}
        className="h-20 w-20 shrink-0 rounded-[12px] object-cover sm:h-24 sm:w-24"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-[20px] font-bold leading-tight text-foreground">{title}</span>
        <span className="mt-1 block text-[14px] leading-[1.45] text-muted">{subtitle}</span>
      </span>
      {opensMore && !selected ? (
        <svg className="shrink-0 text-muted" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      ) : (
        <span
          aria-hidden
          className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full ${
            selected ? "bg-highlight text-on-highlight" : "border-[1.5px] border-border"
          }`}
        >
          {selected && (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </span>
      )}
    </button>
  );
}
