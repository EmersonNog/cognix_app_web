"use client";

import { useCurrentTutor } from "@/src/modules/voice-tutor/model/voice-tutor-storage";
import { VOICE_TUTORS, resultLine, withArticle } from "@/src/modules/voice-tutor/model/voice-tutor-types";
import { TutorPortrait } from "@/src/modules/voice-tutor/view/components/voice-tutor-mascot";

/** The picked tutor's face next to "Responder": one click opens help on that question (VoiceTutorHelpButton). */
export function VoiceTutorHelpButton({ onClick }: { onClick: () => void }) {
  const tutor = VOICE_TUTORS[useCurrentTutor()];
  const label = `Pedir ajuda ${tutor.female ? "à" : "ao"} ${tutor.displayName}`;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] border-[1.5px] transition hover:brightness-95 short:h-12 short:w-12 tiny:h-11 tiny:w-11"
      style={{ borderColor: tutor.accent, backgroundColor: `${tutor.accent}24` }}
    >
      <TutorPortrait tutor={tutor} size={30} />
    </button>
  );
}

/** The tutor's line about a finished round, with a way to talk it over (VoiceTutorResultComment). */
export function VoiceTutorResultComment({ correct, total, onTalk }: { correct: number; total: number; onTalk: () => void }) {
  const tutor = VOICE_TUTORS[useCurrentTutor()];
  return (
    <div className="flex items-start gap-1 rounded-[20px] border bg-surface-container py-1 pl-1 pr-4" style={{ borderColor: `${tutor.accent}80` }}>
      <TutorPortrait tutor={tutor} size={56} />
      <div className="min-w-0 pt-3">
        <p className="text-[13px] font-bold" style={{ color: tutor.accent }}>
          {tutor.displayName}
        </p>
        <p className="mt-0.5 text-[15px] leading-[1.35] text-foreground">{resultLine(tutor, correct, total)}</p>
        <button
          type="button"
          onClick={onTalk}
          className="-ml-1 mb-2 mt-1 inline-flex items-center gap-1.5 rounded-[10px] px-1 py-1.5 text-[15px] font-semibold text-foreground hover:bg-surface-high"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1Z" />
          </svg>
          Conversar com {withArticle(tutor)}
        </button>
      </div>
    </div>
  );
}
