"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { auth } from "@/src/lib/firebase";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { useVoiceTutorCall, type VoiceTutorPhase } from "@/src/modules/voice-tutor/controller/use-voice-tutor-call";
import {
  VOICE_TUTOR_ORDER,
  VOICE_TUTORS,
  capitalized,
  formatSeconds,
  speedLabel,
  suggestionsFor,
  timeLeftLabel,
  timeLeftTooltip,
  withArticle,
  type SuggestionIcon,
  type VoiceTutor,
  type VoiceTutorId,
  type VoiceTutorLimitPeriod,
  type VoiceTutorQuestionHelp,
  type VoiceTutorRoundContext,
} from "@/src/modules/voice-tutor/model/voice-tutor-types";
import type { SpokenWord } from "@/src/modules/voice-tutor/model/voice-tutor-speech";
import { TutorPortrait, VoiceTutorMascot } from "@/src/modules/voice-tutor/view/components/voice-tutor-mascot";
import { Spinner } from "@/src/shared/view/components/spinner";

/**
 * Web twin of `VoiceTutorScreen`: a full-screen call with Cog or Nix, always
 * dark so the mascot glows. Opened from /professores, from a question
 * ("Pedir ajuda") and from a round's results.
 */
export function VoiceTutorCall({
  round = null,
  question = null,
  onClose,
}: {
  round?: VoiceTutorRoundContext | null;
  question?: VoiceTutorQuestionHelp | null;
  onClose: () => void;
}) {
  const user = auth.currentUser;
  const examCheck = useStudyExam(user?.uid ?? null);
  const call = useVoiceTutorCall({
    exam: examCheck?.exam ?? "enem",
    studentName: user?.displayName ?? null,
    round,
    question,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const { tutor } = call;

  // Escape works like the app's back gesture: during a call it hangs up.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (settingsOpen) {
        setSettingsOpen(false);
        call.closeSettings();
      } else if (call.stage === "inCall") call.endCall();
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The page behind the call doesn't scroll.
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);
  const timeLeft =
    call.remainingSeconds === null ? null : { seconds: call.remainingSeconds, period: call.limitPeriod };
  const focusLabel = question
    ? `Sobre a questão ${question.number} · ${question.discipline}`
    : round
      ? `Sobre a ${round.title.toLowerCase()} · ${round.correctCount} de ${round.total}`
      : null;

  function openSettings() {
    call.silenceTutor();
    setSettingsOpen(true);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Conversa com ${withArticle(tutor)}`}
      className="dark fixed inset-0 z-[80] flex flex-col overflow-hidden bg-background text-foreground"
    >
      {/* Soft glow of the tutor's color behind the mascot. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(60% 45% at 50% 38%, ${tutor.accent}26 0%, transparent 70%)` }}
      />

      <div className="relative mx-auto flex h-full w-full max-w-xl flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        {call.stage === "preCall" ? (
          <PreCall
            tutor={tutor}
            timeLeft={timeLeft}
            focusLabel={focusLabel}
            suggestions={suggestionsFor(question, round)}
            locked={call.locked}
            onBack={onClose}
            onOpenSettings={openSettings}
            onSelectTutor={call.selectTutor}
            onStart={(firstTurn) => void call.startCall(firstTurn)}
          />
        ) : (
          <InCall
            call={call}
            timeLeft={timeLeft}
            transcriptOpen={transcriptOpen}
            onToggleTranscript={() => setTranscriptOpen((open) => !open)}
            onOpenSettings={openSettings}
          />
        )}
      </div>

      {call.stage === "ended" ? (
        <Overlay>
          <CallSummary
            tutor={tutor}
            seconds={call.callSeconds}
            turns={call.turnCount}
            onBack={onClose}
            onNewCall={() => {
              setTranscriptOpen(false);
              call.resetCall();
            }}
          />
        </Overlay>
      ) : call.locked ? (
        <Overlay>
          <LockCard tutor={tutor} limitReached={call.limitReached} period={call.limitPeriod} onBack={onClose} />
        </Overlay>
      ) : call.showIntro && call.stage === "preCall" ? (
        <Intro onListen={(id) => void call.previewTutor(id)} onChoose={call.finishIntro} />
      ) : null}

      {settingsOpen && (
        <VoiceSettings
          tutor={tutor}
          selected={call.preferences.voice}
          onSelect={call.selectVoice}
          onPreview={call.previewVoice}
          onClose={() => {
            setSettingsOpen(false);
            call.closeSettings();
          }}
        />
      )}
    </div>
  );
}

type Call = ReturnType<typeof useVoiceTutorCall>;
type TimeLeft = { seconds: number; period: VoiceTutorLimitPeriod } | null;

/* ─── Start screen ─── */

function PreCall({
  tutor,
  timeLeft,
  focusLabel,
  suggestions,
  locked,
  onBack,
  onOpenSettings,
  onSelectTutor,
  onStart,
}: {
  tutor: VoiceTutor;
  timeLeft: TimeLeft;
  focusLabel: string | null;
  suggestions: ReturnType<typeof suggestionsFor>;
  locked: boolean;
  onBack: () => void;
  onOpenSettings: () => void;
  onSelectTutor: (id: VoiceTutorId) => void;
  onStart: (firstTurn?: string) => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 px-2 pt-2">
        <IconButton label="Voltar" onClick={onBack}>
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </IconButton>
        <span className="flex-1" />
        {timeLeft && <TimeBadge timeLeft={timeLeft} />}
        <IconButton label={`Voz d${withArticle(tutor)}`} onClick={onOpenSettings}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </IconButton>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-5">
        <VoiceTutorMascot tutor={tutor} phase="idle" size={176} />
        <p className="mt-4 text-[36px] font-bold leading-none">{tutor.displayName}</p>
        {focusLabel ? (
          <p
            className="mt-2 max-w-full truncate rounded-full px-3 py-1 text-[14px] font-semibold"
            style={{ backgroundColor: `${tutor.accent}29` }}
          >
            {focusLabel}
          </p>
        ) : (
          <p className="mt-2 text-center text-[15px] font-medium text-muted">
            {tutor.female ? "Sua" : "Seu"} {tutor.role} por voz · {tutor.tagline}
          </p>
        )}
        <div className="mt-5 grid w-full grid-cols-2 gap-3">
          {VOICE_TUTOR_ORDER.map((id) => {
            const option = VOICE_TUTORS[id];
            const selected = id === tutor.id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectTutor(id)}
                className="flex items-center gap-1 rounded-[18px] border py-1 pl-1 pr-3 text-left transition"
                style={{
                  borderColor: selected ? option.accent : "var(--surface-high)",
                  borderWidth: selected ? 2 : 1,
                  backgroundColor: selected ? `${option.accent}24` : "var(--surface-container)",
                }}
              >
                <TutorPortrait tutor={option} size={44} />
                <span className="min-w-0">
                  <span className="block text-[17px] font-bold">{option.displayName}</span>
                  <span className="block text-[13px] font-semibold" style={{ color: selected ? option.accent : "var(--muted)" }}>
                    Voz {option.female ? "feminina" : "masculina"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 px-5">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.label}
            type="button"
            disabled={locked}
            onClick={() => onStart(suggestion.text)}
            className="flex flex-col items-center gap-1.5 rounded-[16px] border border-surface-high bg-surface-container px-2 py-3 text-center transition hover:bg-surface-high disabled:opacity-50"
          >
            <SuggestionGlyph icon={suggestion.icon} color={tutor.accent} />
            <span className="line-clamp-2 flex h-9 items-center text-[13px] font-semibold leading-[1.25]">{suggestion.label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col items-center pb-7 pt-7">
        <button
          type="button"
          onClick={() => onStart()}
          disabled={locked}
          aria-label="Iniciar conversa"
          className="flex h-[84px] w-[84px] items-center justify-center rounded-full bg-highlight text-on-highlight shadow-[0_0_28px_rgba(198,255,0,0.4)] transition hover:brightness-95 disabled:opacity-50"
        >
          <PhoneIcon size={36} />
        </button>
        <span className="mt-2.5 text-[15px] font-semibold">Iniciar conversa</span>
      </div>
    </div>
  );
}

/* ─── In the call ─── */

function InCall({
  call,
  timeLeft,
  transcriptOpen,
  onToggleTranscript,
  onOpenSettings,
}: {
  call: Call;
  timeLeft: TimeLeft;
  transcriptOpen: boolean;
  onToggleTranscript: () => void;
  onOpenSettings: () => void;
}) {
  const { tutor } = call;
  const notice = call.errorText ?? call.hintText;
  const busy = call.phase === "thinking";
  const phaseLabel =
    call.visualPhase === "listening"
      ? "Ouvindo…"
      : call.visualPhase === "thinking"
        ? "Pensando…"
        : call.visualPhase === "speaking" || call.phase === "speaking"
          ? `${tutor.displayName} está falando`
          : call.textMode
            ? "Escreva sua pergunta"
            : "Toque para falar";

  return (
    <div className="relative flex h-full flex-col">
      <div className="grid grid-cols-[116px_1fr_116px] items-center px-2 pt-2">
        <div className="flex items-center gap-1">
          <IconButton label="Encerrar conversa" onClick={call.endCall}>
            <path d="M18 6 6 18M6 6l12 12" />
          </IconButton>
          <button
            type="button"
            onClick={call.cycleSpeed}
            aria-label={`Velocidade da voz: ${speedLabel(call.preferences.speed)}. Clique para mudar.`}
            className="min-w-12 rounded-full bg-surface-high px-2.5 py-1 text-[14px] font-bold tabular-nums"
          >
            {speedLabel(call.preferences.speed)}
          </button>
        </div>
        <div className="text-center">
          <p className="text-[18px] font-bold leading-tight">{tutor.displayName}</p>
          <p className="text-[14px] font-medium tabular-nums text-muted">{formatSeconds(call.callSeconds)}</p>
        </div>
        <div className="flex justify-end">{timeLeft && <TimeBadge timeLeft={timeLeft} />}</div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-5">
        <VoiceTutorMascot tutor={tutor} phase={call.visualPhase} size={200} micLevel={call.micLevel} />
        <p className="mt-5 text-[15px] font-semibold text-muted" aria-live="polite">
          {phaseLabel}
        </p>
        <Caption
          phase={call.phase}
          voiceOn={call.voiceOn}
          partialText={call.partialText}
          sentence={call.sentence}
          word={call.spokenWord}
          accent={tutor.accent}
        />
      </div>

      {notice && (
        <p
          role={call.errorText ? "alert" : "status"}
          className={`mx-5 mb-2 rounded-[14px] border px-3.5 py-2.5 text-center text-[14px] leading-[1.4] ${
            call.errorText ? "border-danger text-danger" : "border-surface-high text-muted"
          }`}
        >
          {notice}
        </p>
      )}

      <div className="px-5 pb-3 pt-1">
        {call.textMode ? (
          <form
            className="flex items-end gap-1 rounded-[20px] border border-surface-high bg-surface-container p-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              void call.sendTypedMessage();
            }}
          >
            <IconButton label="Falar" onClick={call.toggleTextMode} disabled={call.locked}>
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
            </IconButton>
            <textarea
              autoFocus
              rows={1}
              value={call.draft}
              disabled={busy}
              onChange={(event) => call.setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void call.sendTypedMessage();
                }
              }}
              placeholder={`Escreva para ${withArticle(tutor)}`}
              className="max-h-24 min-h-10 flex-1 resize-none bg-transparent px-1 py-2 text-[16px] outline-none placeholder:text-muted"
            />
            <button
              type="submit"
              disabled={busy}
              aria-label="Enviar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight disabled:opacity-50"
            >
              <ArrowUpIcon />
            </button>
          </form>
        ) : (
          <div className="flex items-center justify-center gap-7">
            <RoundButton label="Escrever" onClick={call.toggleTextMode} disabled={call.locked}>
              <rect x="2" y="6" width="20" height="12" rx="2" />
              <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
            </RoundButton>
            <MicButton phase={call.phase} tutor={tutor} onClick={() => void call.onTalkPressed()} />
            <RoundButton label={`Voz d${withArticle(tutor)}`} onClick={onOpenSettings}>
              <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
            </RoundButton>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleTranscript}
        aria-expanded={transcriptOpen}
        className="mx-auto mb-2 flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold text-muted transition hover:bg-surface-container"
      >
        <span className="h-1 w-8 rounded-full bg-surface-high" aria-hidden />
        {transcriptOpen ? "Ocultar conversa" : "Ver conversa"}
      </button>

      {transcriptOpen && (
        <Transcript tutor={tutor} greeting={call.greeting} messages={call.messages} onClose={onToggleTranscript} />
      )}
    </div>
  );
}

/** What the student says while listening; the sentence the tutor says, with the spoken word lit. */
function Caption({
  phase,
  voiceOn,
  partialText,
  sentence,
  word,
  accent,
}: {
  phase: VoiceTutorPhase;
  voiceOn: boolean;
  partialText: string;
  sentence: string;
  word: SpokenWord | null;
  accent: string;
}) {
  let content: ReactNode = null;
  if (phase === "listening" && partialText.trim()) {
    content = <span className="text-muted">{partialText.trim()}</span>;
  } else if (phase === "speaking" && voiceOn && sentence) {
    content = word ? (
      <>
        {sentence.slice(0, word.start)}
        <span className="rounded-[4px] px-0.5" style={{ backgroundColor: `${accent}40` }}>
          {sentence.slice(word.start, word.end)}
        </span>
        {sentence.slice(word.end)}
      </>
    ) : (
      sentence
    );
  }
  return (
    <p className="mt-4 flex min-h-[96px] max-w-md items-start justify-center text-center font-[family-name:var(--font-reading)] text-[19px] leading-[1.45]">
      <span>{content}</span>
    </p>
  );
}

function MicButton({ phase, tutor, onClick }: { phase: VoiceTutorPhase; tutor: VoiceTutor; onClick: () => void }) {
  const thinking = phase === "thinking";
  const label =
    phase === "listening"
      ? "Parar e enviar"
      : phase === "speaking"
        ? "Interromper e falar"
        : thinking
          ? `${tutor.displayName} está pensando`
          : `Falar com ${withArticle(tutor)}`;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={thinking}
      aria-label={label}
      title={label}
      className={`flex h-[84px] w-[84px] items-center justify-center rounded-full transition ${
        thinking ? "bg-surface-high" : "bg-highlight text-on-highlight shadow-[0_0_24px_rgba(198,255,0,0.35)] hover:brightness-95"
      }`}
    >
      {thinking ? (
        <span className="text-muted">
          <Spinner size={28} />
        </span>
      ) : phase === "listening" ? (
        <ArrowUpIcon size={40} />
      ) : (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" />
        </svg>
      )}
    </button>
  );
}

function Transcript({
  tutor,
  greeting,
  messages,
  onClose,
}: {
  tutor: VoiceTutor;
  greeting: string | null;
  messages: Call["messages"];
  onClose: () => void;
}) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);
  const lines = [...(greeting ? [{ role: "assistant" as const, content: greeting }] : []), ...messages];
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex max-h-[70%] flex-col rounded-t-[24px] border-t border-surface-high bg-surface-low">
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <p className="text-[17px] font-semibold">Conversa</p>
        <button type="button" onClick={onClose} className="rounded-[10px] px-2 py-1 text-[14px] font-semibold text-muted hover:bg-surface-container">
          Ocultar
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
        {lines.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-muted">A conversa aparece aqui.</p>
        ) : (
          lines.map((line, index) => (
            <div key={index} className={`mt-3 flex ${line.role === "user" ? "justify-end" : "justify-start"}`}>
              <p
                className={`max-w-[85%] whitespace-pre-wrap rounded-[18px] px-3.5 py-2.5 font-[family-name:var(--font-reading)] text-[15px] leading-[1.45] ${
                  line.role === "user" ? "bg-surface-high" : "bg-surface-container"
                }`}
              >
                {line.role === "assistant" && (
                  <span className="mb-0.5 block font-sans text-[12px] font-bold" style={{ color: tutor.accent }}>
                    {tutor.displayName}
                  </span>
                )}
                {line.content}
              </p>
            </div>
          ))
        )}
        <div ref={end} />
      </div>
    </div>
  );
}

/* ─── Overlays ─── */

function Overlay({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-black/60 p-5">
      {children}
    </div>
  );
}

function CallSummary({
  tutor,
  seconds,
  turns,
  onBack,
  onNewCall,
}: {
  tutor: VoiceTutor;
  seconds: number;
  turns: number;
  onBack: () => void;
  onNewCall: () => void;
}) {
  return (
    <div className="w-full max-w-[420px] rounded-[24px] border border-surface-high bg-surface-low p-6">
      <p className="text-center text-[22px] font-bold">Conversa encerrada</p>
      <p className="mt-1 text-center text-[15px] text-muted">Bom estudo com {withArticle(tutor)}!</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <SummaryStat value={formatSeconds(seconds)} label="Duração" />
        <SummaryStat value={String(turns)} label={turns === 1 ? "Pergunta" : "Perguntas"} />
      </div>
      <button
        type="button"
        onClick={onNewCall}
        className="mt-6 h-[52px] w-full rounded-[14px] bg-highlight text-[17px] font-semibold text-on-highlight hover:brightness-95"
      >
        Nova conversa
      </button>
      <button type="button" onClick={onBack} className="mt-2 h-12 w-full rounded-[14px] text-[16px] font-semibold hover:bg-surface-container">
        Voltar
      </button>
    </div>
  );
}

function SummaryStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[14px] bg-surface-container py-3.5 text-center">
      <p className="text-[26px] font-bold tabular-nums">{value}</p>
      <p className="mt-0.5 text-[13px] font-medium text-muted">{label}</p>
    </div>
  );
}

function LockCard({
  tutor,
  limitReached,
  period,
  onBack,
}: {
  tutor: VoiceTutor;
  limitReached: boolean;
  period: VoiceTutorLimitPeriod;
  onBack: () => void;
}) {
  const card = !limitReached
    ? { title: `Converse com ${withArticle(tutor)}`, body: "Tire dúvidas por voz com um plano ativo.", plans: true }
    : period === "month"
      ? {
          title: "Você usou as 2 horas de conversa deste mês",
          body: "Seu tempo com os professores renova no dia 1º. Até lá, continue praticando com as questões e o chat.",
          plans: false,
        }
      : {
          title: `Seu tempo grátis de hoje com ${withArticle(tutor)} acabou`,
          body: "Que bom estudar com você! Amanhã tem mais tempo grátis. Se quiser continuar agora, com um plano você conversa até 2 horas por mês.",
          plans: true,
        };
  return (
    <div className="w-full max-w-[420px] rounded-[24px] border border-surface-high bg-surface-low p-6 text-center">
      <div className="flex justify-center">
        <TutorPortrait tutor={tutor} size={72} />
      </div>
      <p className="mt-3 text-[22px] font-bold leading-tight">{card.title}</p>
      <p className="mt-2 text-[15px] leading-[1.45] text-muted">{card.body}</p>
      {card.plans && (
        <Link
          href="/assinatura"
          className="mt-6 flex h-[52px] w-full items-center justify-center rounded-[14px] bg-highlight text-[17px] font-semibold text-on-highlight hover:brightness-95"
        >
          Ver planos
        </Link>
      )}
      <button type="button" onClick={onBack} className="mt-2 h-12 w-full rounded-[14px] text-[16px] font-semibold hover:bg-surface-container">
        Voltar
      </button>
    </div>
  );
}

/** First open: Cog and Nix side by side, each with a line to hear; the student picks one. */
function Intro({ onListen, onChoose }: { onListen: (id: VoiceTutorId) => void; onChoose: (id: VoiceTutorId) => void }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-y-auto bg-background/95 px-5 py-6">
      <p className="text-center text-[28px] font-bold">Conheça seus professores</p>
      <p className="mt-2 max-w-md text-center text-[15px] text-muted">
        Escolha com quem você quer estudar por voz. Dá para trocar quando quiser.
      </p>
      <div className="mt-8 grid w-full max-w-lg grid-cols-2 gap-3">
        {VOICE_TUTOR_ORDER.map((id) => {
          const tutor = VOICE_TUTORS[id];
          return (
            <div
              key={id}
              className="flex flex-col items-center rounded-[24px] border bg-surface-container px-3 pb-4 pt-2"
              style={{ borderColor: `${tutor.accent}99` }}
            >
              <VoiceTutorMascot tutor={tutor} phase="idle" size={96} />
              <p className="text-[26px] font-bold">{tutor.displayName}</p>
              <p className="text-[13px] font-bold" style={{ color: tutor.accent }}>
                Voz {tutor.female ? "feminina" : "masculina"}
              </p>
              <p className="mt-2 text-center text-[14px] text-muted">{capitalized(tutor.tagline)}</p>
              <button
                type="button"
                onClick={() => onListen(id)}
                className="mt-2 inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[14px] font-semibold hover:bg-surface-high"
              >
                <SpeakerIcon />
                Ouvir
              </button>
              <button
                type="button"
                onClick={() => onChoose(id)}
                className="mt-1 h-11 w-full rounded-[14px] text-[15px] font-bold"
                style={{ backgroundColor: tutor.accent, color: tutor.ink }}
              >
                Escolher
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The tutor's three natural voices, each with a preview. */
function VoiceSettings({
  tutor,
  selected,
  onSelect,
  onPreview,
  onClose,
}: {
  tutor: VoiceTutor;
  selected: string;
  onSelect: (voice: string) => void;
  onPreview: (voice: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={`Voz d${withArticle(tutor)}`}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-t-[24px] border border-surface-high bg-surface-low p-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:rounded-[24px]"
      >
        <div className="flex items-center justify-between">
          <p className="text-[18px] font-semibold">Voz d{withArticle(tutor)}</p>
          <IconButton label="Fechar" onClick={onClose}>
            <path d="M18 6 6 18M6 6l12 12" />
          </IconButton>
        </div>
        <div role="radiogroup" className="mt-2">
          {tutor.naturalVoices.map((voice, index) => {
            const checked = voice.id === selected;
            return (
              <div key={voice.id} className="flex items-center gap-3 py-2">
                <button
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => onSelect(voice.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-[12px] py-1 text-left"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${checked ? "border-highlight" : "border-muted"}`}
                    aria-hidden
                  >
                    {checked && <span className="h-2.5 w-2.5 rounded-full bg-highlight" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px]">Voz {index + 1}</span>
                    <span className="block text-[13px] text-muted">{voice.label}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onPreview(voice.id)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[14px] font-semibold hover:bg-surface-container"
                >
                  <SpeakerIcon />
                  Ouvir
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ─── Small parts ─── */

function TimeBadge({ timeLeft }: { timeLeft: NonNullable<TimeLeft> }) {
  return (
    <span
      title={timeLeftTooltip(timeLeft.period)}
      className="inline-flex items-center gap-1 rounded-full bg-highlight px-2.5 py-1 text-[13px] font-bold tabular-nums text-on-highlight"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2 2M9 2h6" />
      </svg>
      {timeLeftLabel(timeLeft.seconds, timeLeft.period)}
    </span>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:bg-surface-container disabled:opacity-45"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  );
}

function RoundButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-surface-high transition hover:brightness-110 disabled:opacity-45"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  );
}

function PhoneIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1Z" />
    </svg>
  );
}

function ArrowUpIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

const GLYPHS: Record<SuggestionIcon, ReactNode> = {
  idea: <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" />,
  quiz: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
    </>
  ),
  replay: <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />,
  book: <path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2ZM22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7Z" />,
  school: <path d="M22 10 12 5 2 10l10 5 10-5ZM6 12v5c3 3 9 3 12 0v-5" />,
  help: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
    </>
  ),
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  tips: <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2ZM19 3l1-1M4 3 3 2" />,
  trend: <path d="m22 7-8.5 8.5-5-5L2 17M16 7h6v6" />,
  summary: <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M16 13H8M16 17H8M10 9H8" />,
};

function SuggestionGlyph({ icon, color }: { icon: SuggestionIcon; color: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {GLYPHS[icon]}
    </svg>
  );
}
