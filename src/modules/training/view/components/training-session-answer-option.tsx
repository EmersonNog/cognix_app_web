import { AnswerBubble, type AnswerBubbleState } from "@/src/modules/training/view/components/training-session-answer-bubble";
import { QuestionImage, isImageUrl } from "@/src/modules/training/view/components/training-session-content";

export type AnswerOptionState = "default" | "selected" | "correct" | "wrong";

const ROW: Record<AnswerOptionState, string> = {
  default: "border-border hover:bg-surface-low",
  selected: "border-foreground",
  correct: "border-success",
  wrong: "border-danger",
};

const BUBBLE: Record<AnswerOptionState, AnswerBubbleState> = {
  default: "empty",
  selected: "marked",
  correct: "correct",
  wrong: "wrong",
};

function fileName(url: string): string {
  try {
    const segments = new URL(url).pathname.split("/").filter(Boolean);
    return decodeURIComponent(segments[segments.length - 1] ?? url);
  } catch {
    return url;
  }
}

/**
 * One alternative (training_answer_option.dart): cartão-resposta oval, reading
 * text and, after answering, a short note ("Sua resposta" / "Correta").
 */
export function AnswerOption({
  letter,
  text,
  fileUrl,
  state,
  selected,
  locked,
  onSelect,
}: {
  letter: string;
  text: string;
  fileUrl?: string;
  state: AnswerOptionState;
  /** The student's own pick (pending or confirmed). */
  selected: boolean;
  /** Answer already revealed: the row no longer reacts. */
  locked: boolean;
  onSelect: () => void;
}) {
  const displayText = text.trim();
  const attachment = fileUrl?.trim();
  const hasImage = isImageUrl(attachment);
  const note = state === "wrong" ? "Sua resposta" : state === "correct" ? "Correta" : null;

  return (
    // A div, not a button: an image alternative nests its own zoom button.
    <div
      role="radio"
      aria-checked={selected}
      aria-disabled={locked || undefined}
      tabIndex={locked ? -1 : 0}
      onClick={locked ? undefined : onSelect}
      onKeyDown={(e) => {
        if (locked || e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`flex min-h-[56px] w-full gap-3.5 rounded-[14px] border py-3 pl-4 pr-4 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-foreground ${
        hasImage ? "items-start" : "items-center"
      } ${ROW[state]} ${locked ? "cursor-default hover:bg-transparent" : "cursor-pointer"}`}
    >
      <AnswerBubble label={letter} state={BUBBLE[state]} penVariant={letter.charCodeAt(0) % 3} />
      <span className="grid min-w-0 flex-1 gap-2">
        {(displayText || !hasImage) && (
          <span className="font-[family-name:var(--font-reading)] text-[17px] leading-[1.5] text-foreground">
            {displayText || "Arquivo anexo"}
          </span>
        )}
        {attachment && hasImage && <QuestionImage src={attachment} maxHeight={220} />}
        {attachment && !hasImage && (
          <span className="flex min-w-0 items-center gap-1 text-[13px] text-muted">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
            </svg>
            <span className="truncate">{fileName(attachment)}</span>
          </span>
        )}
      </span>
      {note && (
        <span className={`shrink-0 text-[13px] font-semibold ${state === "wrong" ? "text-danger" : "text-success"}`}>
          {note}
        </span>
      )}
    </div>
  );
}
