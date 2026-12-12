/**
 * Web twin of the app's cartão-resposta oval (lib/widgets/cognix/answer_bubble.dart):
 * empty ink outline, ink-filled when marked, marca-texto when correct and a
 * hand-drawn red-pen loop around it when wrong.
 */

export type AnswerBubbleState = "empty" | "marked" | "correct" | "wrong";

/** Loop shapes in a 56×42 box, so repeated marks don't look stamped. */
const PEN_LOOPS = [
  "M43 7 C27 1 5 6 4 20 C3 34 33 38 47 30 C55 25 54 11 36 5",
  "M40 6 C22 2 4 9 5 21 C6 33 34 37 48 28 C55 23 52 10 33 6",
  "M45 9 C30 2 6 5 5 19 C4 33 30 39 46 31 C54 26 55 13 38 6",
];

export function AnswerBubble({
  label,
  state = "empty",
  width = 34,
  markedWhenWrong = true,
  penVariant = 0,
}: {
  label: string;
  state?: AnswerBubbleState;
  width?: number;
  /** The wrong state also fills the oval with ink (the student's own pick). */
  markedWhenWrong?: boolean;
  penVariant?: number;
}) {
  const height = (width * 24) / 34;
  const filledInk = state === "marked" || (state === "wrong" && markedWhenWrong);
  const tone =
    state === "correct"
      ? "border-foreground bg-highlight text-on-highlight dark:border-highlight"
      : filledInk
        ? "border-foreground bg-foreground text-background"
        : "border-foreground bg-transparent text-foreground";

  return (
    <span className="relative inline-flex shrink-0" style={{ width, height }}>
      <span
        className={`flex h-full w-full items-center justify-center rounded-[50%] border-[1.5px] font-semibold leading-none tabular-nums transition-colors ${tone}`}
        style={{ fontSize: width * 0.38 }}
      >
        {label}
      </span>
      {state === "wrong" && (
        <svg
          aria-hidden
          className="pointer-events-none absolute text-danger"
          style={{ left: -width * 0.32, top: -height * 0.38 }}
          width={(width * 56) / 34}
          height={(height * 42) / 24}
          viewBox="0 0 56 42"
          fill="none"
        >
          <path
            d={PEN_LOOPS[Math.abs(penVariant) % PEN_LOOPS.length]}
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );
}
