import { useId } from "react";
import { parseAnswer, type SupportFaqItem } from "@/src/modules/support/model/support-faq";

/** One question as a soft card; the answer opens in place and the "+" turns into "×" (app `_FaqCard`). */
export function FaqCard({
  item,
  expanded,
  onToggle,
}: {
  item: SupportFaqItem;
  expanded: boolean;
  onToggle: () => void;
}) {
  const answerId = useId();
  return (
    <div className="mb-2.5 overflow-hidden rounded-[20px] bg-surface-container">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={answerId}
        className="flex w-full items-center gap-3 py-4 pl-[18px] pr-3.5 text-left transition hover:brightness-[0.98]"
      >
        <span className="min-w-0 flex-1 text-[17px] font-semibold leading-[1.3] text-foreground">{item.question}</span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 ${
            expanded ? "border-foreground bg-foreground text-background" : "border-surface-high text-foreground"
          }`}
          aria-hidden
        >
          <svg
            className={`shrink-0 transition-transform duration-200 ${expanded ? "rotate-45" : ""}`}
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </span>
      </button>
      {expanded && (
        <div id={answerId} className="px-[18px] pb-5">
          <Answer text={item.answer} steps={item.steps ?? false} />
        </div>
      )}
    </div>
  );
}

/** "- " lines become a list: numbered answer-sheet ovals for steps, ink-outlined lime dots otherwise. */
function Answer({ text, steps }: { text: string; steps: boolean }) {
  const blocks = parseAnswer(text);
  return (
    <div className="font-reading text-[16px] leading-[1.5] text-foreground">
      {blocks.map((block, i) =>
        block.kind === "item" ? (
          <div key={i} className={`flex items-start gap-2.5 ${block.index === 1 ? "mt-3" : "mt-2.5"}`}>
            <span className="w-[30px] shrink-0" aria-hidden={!steps}>
              {steps ? (
                <span className="mt-px flex h-[22px] w-[30px] items-center justify-center rounded-[50%] border-[1.5px] border-foreground font-sans text-[12px] font-bold">
                  {block.index}
                </span>
              ) : (
                <span className="ml-1.5 mt-2 block h-[9px] w-[9px] rounded-full border-[1.2px] border-foreground bg-highlight" />
              )}
            </span>
            <p className="min-w-0 flex-1 break-words">{block.text}</p>
          </div>
        ) : (
          <p key={i} className={`break-words ${i === 0 ? "" : "mt-3.5"} ${block.note ? "text-[15px] text-muted" : ""}`}>
            {block.text}
          </p>
        ),
      )}
    </div>
  );
}
