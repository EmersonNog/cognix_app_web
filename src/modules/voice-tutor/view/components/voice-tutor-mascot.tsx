"use client";

import { useEffect, useRef, type RefObject } from "react";
import styles from "@/src/modules/voice-tutor/view/components/voice-tutor-call.module.css";
import type { VoiceTutorPhase } from "@/src/modules/voice-tutor/controller/use-voice-tutor-call";
import type { VoiceTutor } from "@/src/modules/voice-tutor/model/voice-tutor-types";

/** Still portrait of the tutor (help button, results comment, picker). */
export function TutorPortrait({ tutor, size }: { tutor: VoiceTutor; size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small local PNG, used at many sizes
    <img src={tutor.portrait} alt="" width={size} height={size} className="shrink-0 select-none object-contain" draggable={false} />
  );
}

/**
 * The tutor in the call, moving with the phase. While listening the glow
 * follows the microphone loudness, read every frame from [micLevel] (no re-render).
 */
export function VoiceTutorMascot({
  tutor,
  phase,
  size,
  micLevel,
}: {
  tutor: VoiceTutor;
  phase: VoiceTutorPhase;
  size: number;
  micLevel?: RefObject<number>;
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase !== "listening" || !micLevel) {
      box.current?.style.setProperty("--level", "0");
      return;
    }
    let frame = 0;
    let shown = 0;
    const tick = () => {
      // Eased so the glow breathes with the voice instead of flickering.
      shown += ((micLevel.current ?? 0) - shown) * 0.3;
      box.current?.style.setProperty("--level", shown.toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [phase, micLevel]);

  return (
    <div
      ref={box}
      className={`${styles.mascot} ${styles[phase]}`}
      style={{ width: size, height: size, ["--tutor-accent" as string]: tutor.accent }}
      role="img"
      aria-label={`${tutor.displayName}`}
    >
      <span className={styles.glow} aria-hidden />
      <span className={styles.ring} aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element -- local PNG mascot */}
      <img src={tutor.portrait} alt="" className={styles.image} draggable={false} />
      <span className={styles.dots} aria-hidden>
        <span />
        <span />
        <span />
      </span>
    </div>
  );
}
