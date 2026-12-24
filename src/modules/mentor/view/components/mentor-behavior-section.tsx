import Link from "next/link";
import { useMentorBehavior } from "@/src/modules/mentor/controller/use-mentor-behavior";
import { MENTOR_BEHAVIOR_HREF, type MentorBehavior } from "@/src/modules/mentor/model/mentor-types";
import { Section, SectionTitle, TextAction, textLinkClass } from "@/src/shared/view/components/cognix-ui";

const TITLE = "Como você estuda";
/** The section is a teaser: the page shows every signal. */
const MAX_HIGHLIGHTS = 2;

/**
 * "Como você estuda" in the Mentoria: up to two highlights, or one quiet line
 * when nothing stands out or answers are missing. It loads by itself, so a
 * slow or failed request only shows here.
 */
export function MentorBehaviorSection() {
  const behavior = useMentorBehavior();

  if (behavior.data && behavior.data.highlights.length > 0) {
    return <MentorBehaviorHighlights items={behavior.data.highlights} />;
  }
  return (
    <Section>
      <SectionTitle title={TITLE} action={behavior.data && <SeeAllLink />} />
      {behavior.loading ? (
        <p role="status" className="text-[15px] leading-[1.4] text-muted">
          Olhando as suas respostas…
        </p>
      ) : behavior.data ? (
        <p className="text-[15px] leading-[1.4] text-muted">{behavior.data.summaryText}</p>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-[15px] leading-[1.4] text-muted">Não deu para carregar esta parte agora.</p>
          <TextAction onClick={behavior.reload}>Tentar de novo</TextAction>
        </div>
      )}
    </Section>
  );
}

export function MentorBehaviorHighlights({ items }: { items: MentorBehavior["highlights"] }) {
  return (
    <Section>
      <SectionTitle title={TITLE} action={<SeeAllLink />} />
      <ul>
        {items.slice(0, MAX_HIGHLIGHTS).map((item) => (
          <li key={item.signal} className="border-b border-border py-4 first:pt-0 last:border-b-0 last:pb-0">
            <p className="text-[16px] font-semibold text-foreground">{item.title}</p>
            <p className="mt-1 text-[15px] leading-[1.45] text-foreground">{item.text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function SeeAllLink() {
  return (
    <Link href={MENTOR_BEHAVIOR_HREF} className={textLinkClass}>
      Ver tudo
    </Link>
  );
}
