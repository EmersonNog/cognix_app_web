import type { ReactNode } from "react";

export type TagTone = "active" | "neutral" | "ended";

const TAG_TONES: Record<TagTone, string> = {
  active: "border-highlight bg-highlight text-on-highlight",
  neutral: "border-border text-muted",
  ended: "border-danger text-danger",
};

/** Kicker + tag, title and muted description: the top of the app's subscription status block. */
export function StatusHeader({
  kicker,
  tag,
  tone,
  title,
  description,
}: {
  kicker: string;
  tag: string;
  tone: TagTone;
  title: string;
  description: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[15px] text-muted">{kicker}</p>
        <span className={`rounded-[8px] border-[1.5px] px-2.5 py-1 text-[13px] font-bold ${TAG_TONES[tone]}`}>
          {tag}
        </span>
      </div>
      <h2 className="mt-1 text-[24px] font-semibold text-foreground">{title}</h2>
      <p className="mt-1.5 text-[15px] leading-[1.45] text-muted">{description}</p>
    </div>
  );
}

/** Label / value rows split by hairlines (Ciclo, Acesso, Cobrança). */
export function StatusRows({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <dl className="mt-[18px] divide-y divide-border">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-4 py-3.5">
          <dt className="w-24 shrink-0 text-[15px] text-muted">{label}</dt>
          <dd className="text-right text-[15px] font-semibold text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
