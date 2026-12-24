import type { MentorPracticeItem, MentorSignal } from "@/src/modules/mentor/model/mentor-types";
import { trainingAreaHref, trainingDetailHref } from "@/src/modules/training/model/training-routes";
import { ButtonLink, ProgressBar, TextAction } from "@/src/shared/view/components/cognix-ui";

/* Pieces shared by the Mentoria's sections and "Como você estuda". */

/** The subject page with the assunto chosen, as "Para revisar" opens it. */
export function subjectHref(item: { discipline: string; subcategory: string; tema: string | null }): string {
  return trainingDetailHref(item.discipline, item.subcategory, item.tema ? [item.tema] : []);
}

export function questionsLabel(count: number): string {
  return `${count} ${count === 1 ? "questão" : "questões"}`;
}

/** The API's sentence; muted while answers are missing. */
export function SignalText({ signal }: { signal: MentorSignal }) {
  return (
    <p className={`text-[15px] leading-[1.45] ${signal.ready ? "text-foreground" : "text-muted"}`}>{signal.text}</p>
  );
}

export interface BarRow {
  key: string;
  label: string;
  note?: string;
  percent: number;
  /** Filled with marca-texto; the others with ink. */
  strong?: boolean;
  tip?: string;
}

export function Bars({ rows }: { rows: BarRow[] }) {
  return (
    <ul className="mt-5 grid gap-4">
      {rows.map((row) => (
        <li key={row.key}>
          <p className="mb-2 flex items-baseline justify-between gap-3">
            <span className="min-w-0 text-[15px] text-foreground">
              <span className={row.strong ? "font-semibold" : undefined}>{row.label}</span>
              {row.note && <span className="ml-2 text-[13px] tabular-nums text-muted">{row.note}</span>}
            </span>
            <span className="shrink-0 text-[15px] font-semibold tabular-nums text-foreground">{row.percent}%</span>
          </p>
          <ProgressBar value={row.percent} tone={row.strong ? "highlight" : "ink"} />
          {row.tip && <p className="mt-2 text-[14px] leading-[1.4] text-muted">{row.tip}</p>}
        </li>
      ))}
    </ul>
  );
}

/** A row with one action: a stopped session, a matéria or assunto to practice. */
export function ActionRow({ title, detail, href, action }: { title: string; detail: string; href: string; action: string }) {
  return (
    <li className="flex items-center gap-3 border-b border-border py-3.5 last:border-b-0 last:pb-0">
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] text-foreground">{title}</span>
        <span className="mt-0.5 block text-[14px] leading-[1.35] tabular-nums text-muted">{detail}</span>
      </span>
      <ButtonLink href={href} size="sm">
        {action}
      </ButtonLink>
    </li>
  );
}

/** Matérias (or areas) with "Praticar"; nothing when there are none. */
export function PracticeRows({ items }: { items: MentorPracticeItem[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-2">
      {items.map((item) => (
        <ActionRow
          key={`${item.discipline}|${item.label}`}
          title={item.label}
          detail={item.detail}
          href={item.subcategory ? trainingDetailHref(item.discipline, item.subcategory) : trainingAreaHref(item.discipline)}
          action="Praticar"
        />
      ))}
    </ul>
  );
}

/** A Mentoria section that loads by itself: its quiet loading line, or the failure with a retry. */
export function SectionLoadState({
  loading,
  loadingLabel,
  onRetry,
}: {
  loading: boolean;
  loadingLabel: string;
  onRetry: () => void;
}) {
  if (loading) {
    return (
      <p role="status" className="text-[15px] leading-[1.4] text-muted">
        {loadingLabel}
      </p>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="min-w-0 text-[15px] leading-[1.4] text-muted">Não deu para carregar esta parte agora.</p>
      <TextAction onClick={onRetry}>Tentar de novo</TextAction>
    </div>
  );
}
