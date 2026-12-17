"use client";

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import {
  resetPomodoroPhase,
  selectAmbientTrack,
  selectPomodoroPhase,
  setAmbientVolume,
  setPomodoroPhaseDuration,
  showPomodoroToast,
  toggleAmbient,
  togglePomodoro,
  usePomodoro,
} from "@/src/modules/pomodoro/controller/pomodoro-store";
import {
  POMODORO_AMBIENT_TRACKS,
  POMODORO_PHASE_DESCRIPTION,
  clamp,
  formatPomodoroClock,
  secondsForPhase,
  type PomodoroAmbientTrack,
  type PomodoroPhase,
} from "@/src/modules/pomodoro/model/pomodoro-types";
import { Button, ChoiceChips, LoadingBlock, PageTitle, SectionTitle } from "@/src/shared/view/components/cognix-ui";

const PHASE_OPTIONS = [
  { value: "focus", label: "Foco" },
  { value: "pause", label: "Pausa" },
] as const;

/** Web twin of `TrainingPomodoroScreen`: Foco/Pausa, countdown ring (click to edit), start/pause, reset and ambient sounds. */
export function PomodoroScreen() {
  const pomodoro = usePomodoro();
  const { snapshot } = pomodoro;
  const [editing, setEditing] = useState(false);
  const [minutesText, setMinutesText] = useState("");
  const [secondsText, setSecondsText] = useState("");
  const minutesRef = useRef<HTMLInputElement>(null);
  const secondsRef = useRef<HTMLInputElement>(null);

  const totalSeconds = secondsForPhase(snapshot.settings, snapshot.phase);
  const progress = totalSeconds === 0 ? 0 : clamp(1 - pomodoro.remainingSeconds / totalSeconds, 0, 1);

  function beginEdit() {
    if (snapshot.isRunning) {
      showPomodoroToast("Pause o timer para editar a duração.");
      return;
    }
    setMinutesText(String(Math.floor(totalSeconds / 60)).padStart(2, "0"));
    setSecondsText(String(totalSeconds % 60).padStart(2, "0"));
    setEditing(true);
  }

  useEffect(() => {
    if (editing) minutesRef.current?.select();
  }, [editing]);

  /** Same validation as the app; false keeps the editor open. */
  function commitEdit(): boolean {
    if (!editing) return true;
    const minutes = /^\d+$/.test(minutesText.trim()) ? Number(minutesText.trim()) : NaN;
    const seconds = /^\d+$/.test(secondsText.trim()) ? Number(secondsText.trim()) : NaN;
    if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || seconds > 59) {
      showPomodoroToast("Digite minutos e segundos válidos.", "error");
      minutesRef.current?.focus();
      return false;
    }
    const total = minutes * 60 + seconds;
    if (total <= 0) {
      showPomodoroToast("O tempo precisa ser maior que zero.", "error");
      minutesRef.current?.focus();
      return false;
    }
    setPomodoroPhaseDuration(total);
    setEditing(false);
    return true;
  }

  function handleEditorBlur(event: FocusEvent<HTMLDivElement>) {
    // Moving between the two fields keeps editing; leaving them saves.
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    commitEdit();
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>, field: "minutes" | "seconds") {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (field === "minutes") secondsRef.current?.select();
    else commitEdit();
  }

  function choosePhase(phase: PomodoroPhase) {
    if (!commitEdit()) return;
    selectPomodoroPhase(phase);
  }

  function toggle() {
    if (!commitEdit()) return;
    togglePomodoro();
  }

  function reset() {
    if (!commitEdit()) return;
    resetPomodoroPhase();
  }

  if (!pomodoro.hydrated) return <LoadingBlock label="Abrindo Pomodoro…" />;

  const selectedTrack = POMODORO_AMBIENT_TRACKS.find((track) => track.id === pomodoro.ambientTrack) ?? POMODORO_AMBIENT_TRACKS[0];

  return (
    <div>
      <PageTitle title="Pomodoro" subtitle={POMODORO_PHASE_DESCRIPTION[snapshot.phase]} />

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px] xl:gap-14">
        <section aria-label="Cronômetro" className="flex flex-col items-center">
          <ChoiceChips options={PHASE_OPTIONS} value={snapshot.phase} onChange={choosePhase} ariaLabel="Fase" />

          <div className="relative mt-7 aspect-square w-full max-w-[340px]">
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
              <circle cx="50" cy="50" r="47" fill="none" strokeWidth="6" className="stroke-surface-high" />
              <circle
                cx="50"
                cy="50"
                r="47"
                fill="none"
                strokeWidth="6"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${progress * 100} 100`}
                className={`stroke-foreground ${progress === 0 ? "opacity-0" : ""}`}
              />
            </svg>
            {editing ? (
              <div
                className="absolute inset-[9%] flex flex-col items-center justify-center rounded-full border border-border"
                onBlur={handleEditorBlur}
              >
                <p className="text-[14px] text-muted">duração</p>
                <div className="mt-3 flex items-start">
                  <TimeInput
                    inputRef={minutesRef}
                    label="min"
                    value={minutesText}
                    onChange={setMinutesText}
                    onKeyDown={(event) => handleKey(event, "minutes")}
                  />
                  <span className="px-2 text-[40px] font-bold leading-[1.3] text-foreground">:</span>
                  <TimeInput
                    inputRef={secondsRef}
                    label="s"
                    value={secondsText}
                    onChange={setSecondsText}
                    onKeyDown={(event) => handleKey(event, "seconds")}
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={beginEdit}
                aria-label={`${formatPomodoroClock(pomodoro.remainingSeconds)} restante. Clique para editar a duração.`}
                className="absolute inset-[9%] flex flex-col items-center justify-center rounded-full border border-border transition hover:bg-surface-low"
              >
                <span className="text-[14px] text-muted">restante</span>
                <span className="mt-2 text-[56px] font-bold leading-[0.95] tabular-nums text-foreground sm:text-[64px]">
                  {formatPomodoroClock(pomodoro.remainingSeconds)}
                </span>
              </button>
            )}
          </div>

          <div className="mt-6 flex w-full max-w-[320px] gap-3">
            <Button size="lg" className="min-w-0 flex-1" onClick={toggle}>
              {snapshot.isRunning ? <PauseIcon /> : <PlayIcon />}
              {snapshot.isRunning ? "Pausar" : "Iniciar"}
            </Button>
            <button
              type="button"
              onClick={reset}
              aria-label="Reiniciar a fase"
              title="Reiniciar a fase"
              className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] border border-border text-muted transition hover:bg-surface-low"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <polyline points="3 3 3 9 9 9" />
              </svg>
            </button>
          </div>
        </section>

        <section aria-label="Ambiente">
          <SectionTitle title="Ambiente" subtitle="Sons de fundo enquanto o foco roda." />
          <div className="grid grid-cols-3 gap-3">
            {POMODORO_AMBIENT_TRACKS.map((track) => {
              const selected = track.id === pomodoro.ambientTrack;
              return (
                <button
                  key={track.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectAmbientTrack(track.id)}
                  className={`flex aspect-[1.18] flex-col items-center justify-center gap-2 rounded-[14px] border px-1.5 text-[13px] font-semibold transition ${
                    selected ? "border-foreground bg-foreground text-background" : "border-border text-muted hover:bg-surface-low"
                  }`}
                >
                  <TrackIcon track={track.id} />
                  {track.title}
                </button>
              );
            })}
          </div>
          <Button size="lg" block className="mt-4" onClick={toggleAmbient}>
            {pomodoro.ambientPlaying ? <PauseIcon /> : <PlayIcon />}
            {pomodoro.ambientPlaying ? `Pausar ${selectedTrack.title.toLowerCase()}` : `Tocar ${selectedTrack.title.toLowerCase()}`}
          </Button>
          {pomodoro.ambientPlaying && (
            <div className="mt-4 flex items-center gap-3 border-t border-border pt-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-muted" aria-hidden>
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M19 5a10 10 0 0 1 0 14" />
              </svg>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(pomodoro.ambientVolume * 100)}
                onChange={(event) => setAmbientVolume(Number(event.target.value) / 100)}
                aria-label="Volume"
                className="h-1 min-w-0 flex-1 cursor-pointer accent-foreground"
              />
              <span className="w-10 text-right text-[13px] font-semibold tabular-nums text-muted">
                {Math.round(pomodoro.ambientVolume * 100)}%
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function TimeInput({
  inputRef,
  label,
  value,
  onChange,
  onKeyDown,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="flex w-[76px] flex-col items-center gap-1.5">
      <input
        ref={inputRef}
        inputMode="numeric"
        maxLength={2}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 2))}
        onKeyDown={onKeyDown}
        aria-label={label === "min" ? "Minutos" : "Segundos"}
        className="h-[64px] w-full rounded-[20px] border border-border bg-surface-high text-center text-[30px] font-bold tabular-nums text-foreground outline-none focus:border-foreground"
      />
      <span className="text-[12px] text-muted">{label}</span>
    </label>
  );
}

function PlayIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

function TrackIcon({ track }: { track: PomodoroAmbientTrack }) {
  const common = {
    width: 21,
    height: 21,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (track) {
    case "lofi":
      return (
        <svg {...common}>
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );
    case "rain":
      return (
        <svg {...common}>
          <path d="M12 2.7 6.3 9.2a7.5 7.5 0 1 0 11.4 0Z" />
        </svg>
      );
    case "jazz":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case "forest":
      return (
        <svg {...common}>
          <path d="M12 2 5 12h4l-3 5h12l-3-5h4Z" />
          <path d="M12 17v5" />
        </svg>
      );
    case "cafe":
      return (
        <svg {...common}>
          <path d="M17 8h1a4 4 0 0 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <path d="M6 2v3M10 2v3M14 2v3" />
        </svg>
      );
    case "piano":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M8 4v9M12 4v9M16 4v9M8 13v7M12 13v7M16 13v7" />
        </svg>
      );
  }
}
