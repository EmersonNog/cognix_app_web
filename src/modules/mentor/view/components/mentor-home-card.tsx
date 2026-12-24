import Link from "next/link";
import { MENTOR_PORTRAIT, MENTORIA_HREF, type MentorOutlookCard } from "@/src/modules/mentor/model/mentor-types";
import { Chevron, ProgressBar } from "@/src/shared/view/components/cognix-ui";

/**
 * The Mentoria on the home: the Mestre Pirangi's portrait, one sentence and
 * today's goal, all one link. The minimum height is the finished card's with
 * two lines of text, so the home keeps still when it loads; without data
 * (failure, no subscription) it still opens the Mentoria.
 */
export function MentorHomeCard({ card, loading }: { card: MentorOutlookCard | null; loading: boolean }) {
  const goal = card?.goal;
  return (
    <Link
      href={MENTORIA_HREF}
      className="flex min-h-[134px] w-full flex-col justify-center gap-3 rounded-[20px] border border-border bg-surface-low p-4 transition hover:bg-surface-container"
    >
      <div className="flex items-center gap-3">
        <span className="relative shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- static public portrait, like the tutors' */}
          <img src={MENTOR_PORTRAIT} alt="" width={52} height={52} className="h-[52px] w-[52px] rounded-full bg-surface object-contain" />
          {card && card.tone !== "neutral" && <ToneMark positive={card.tone === "positive"} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-semibold leading-[1.35] text-foreground">Mentoria</p>
          {loading ? (
            <div className="mt-1.5 h-3.5 w-4/5 animate-pulse rounded-full bg-surface-high" aria-hidden />
          ) : (
            <p className="mt-0.5 text-[15px] leading-[1.4] text-foreground">{card?.text ?? "Seu mentor diário"}</p>
          )}
        </div>
        <Chevron />
      </div>
      {goal && (
        <div className="flex items-center gap-3">
          {/* The count beside it says the same to screen readers. */}
          <div className="min-w-0 flex-1" aria-hidden>
            <ProgressBar value={(goal.done / goal.target) * 100} />
          </div>
          <p className="shrink-0 text-[13px] tabular-nums text-muted">
            {goal.done} de {goal.target} hoje
          </p>
        </div>
      )}
    </Link>
  );
}

/** Marca-texto mark on the portrait: a check when the goal is met, a plain dot for a heads-up (never red). */
function ToneMark({ positive }: { positive: boolean }) {
  return (
    <span
      className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-surface-low bg-highlight text-on-highlight"
      aria-hidden
    >
      {positive ? (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-on-highlight" />
      )}
    </span>
  );
}
