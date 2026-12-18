/**
 * Web versions of the app's v2 building blocks (lib/widgets/cognix/*,
 * lib/pages/auth/widgets/*, lib/pages/subjects/widgets/subject_cover.dart).
 * Screens compose these instead of styling raw elements, so the web keeps
 * one look: ink on white (or white on grafite), hairlines instead of shadows,
 * and the lime marca-texto only as a filled surface.
 */
import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { Spinner } from "@/src/shared/view/components/spinner";

function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** The "C_" brand mark: marca-texto square, ink "C" and cursor bar. */
export function CognixLogo({ size = 36 }: { size?: number }) {
  return (
    <span
      role="img"
      aria-label="Cognix"
      className="inline-flex shrink-0 items-end justify-center bg-highlight text-on-highlight"
      style={{ width: size, height: size, borderRadius: size * 0.22, paddingBottom: size * 0.16 }}
    >
      <span
        className="font-[family-name:var(--font-archivo-black)]"
        style={{ fontSize: size * 0.6, lineHeight: 1 }}
      >
        C
      </span>
      <span
        className="bg-on-highlight"
        style={{ width: size * 0.2, height: size * 0.08, marginLeft: size * 0.02, marginBottom: size * 0.02 }}
      />
    </span>
  );
}

/** Big page title (34 semibold) with a muted subtitle, like CognixPage. */
export function PageTitle({
  title,
  subtitle,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 max-w-full flex-[1_1_16rem]">
        <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.01em] text-foreground">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 text-[15px] leading-[1.35] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Section heading (22 semibold) with an optional muted counter or action. */
export function SectionTitle({
  title,
  count,
  subtitle,
  action,
}: {
  title: ReactNode;
  count?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[22px] font-semibold text-foreground">{title}</h2>
        {count != null && <span className="text-[15px] tabular-nums text-muted">{count}</span>}
        {action}
      </div>
      {subtitle && <p className="mt-1 text-[15px] leading-[1.35] text-muted">{subtitle}</p>}
    </div>
  );
}

/** A page block separated from the next by a hairline, as on the app's Home. */
export function Section({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cx("border-b border-border py-7 first:pt-0 last:border-b-0", className)}>
      {children}
    </section>
  );
}

type ButtonVariant = "primary" | "outline" | "ink" | "danger" | "dangerGhost" | "ghost";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  // Lime marca-texto action (ElevatedButton in the app); disabled turns grey, never washed-out lime.
  primary:
    "bg-highlight text-on-highlight hover:brightness-95 disabled:bg-surface-container disabled:text-muted disabled:hover:brightness-100",
  // Hairline secondary action (AuthOutlinedButton).
  outline: "border border-border bg-transparent text-foreground hover:bg-surface-low disabled:opacity-45",
  // Grafite-filled (selected chip / strong neutral action).
  ink: "bg-foreground text-background hover:opacity-90 disabled:opacity-45",
  // Red pen, destructive confirmations only.
  danger: "bg-danger text-white hover:opacity-90 disabled:opacity-45",
  // Red-pen text action that opens a destructive confirmation (e.g. "Encerrar" in a table row).
  dangerGhost: "bg-transparent text-danger hover:bg-surface-low disabled:opacity-45",
  ghost: "bg-transparent text-foreground underline-offset-4 hover:underline disabled:opacity-45",
};

const BUTTON_SIZES = {
  lg: "h-[52px] px-6 text-[17px] short:h-12 short:text-[16px] tiny:h-11",
  md: "h-11 px-5 text-[15px]",
  sm: "h-9 px-3.5 text-[14px]",
  /** Square button holding only an icon (no side padding to squeeze it). */
  icon: "h-[52px] w-[52px] px-0 short:h-12 short:w-12 tiny:h-11 tiny:w-11",
};

export function buttonClass({
  variant = "primary",
  size = "lg",
  block = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: keyof typeof BUTTON_SIZES;
  block?: boolean;
  className?: string;
} = {}) {
  return cx(
    "inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-[14px] font-semibold transition disabled:cursor-not-allowed",
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    block && "w-full",
    className,
  );
}

export function Button({
  variant,
  size,
  block,
  loading,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: keyof typeof BUTTON_SIZES;
  block?: boolean;
  loading?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, block, className })}
      {...props}
    >
      {loading ? <Spinner size={20} /> : children}
    </button>
  );
}

/** Same look as Button, for navigation. */
export function ButtonLink({
  href,
  variant,
  size,
  block,
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: keyof typeof BUTTON_SIZES;
  block?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass({ variant, size, block, className })}>
      {children}
    </Link>
  );
}

/**
 * Grows the touch area of small text links to about 44px high without moving
 * anything: an invisible layer around the text takes the taps.
 */
export const tapAreaClass = "relative after:absolute after:-inset-x-2 after:-inset-y-3 after:content-['']";

/** TextAction's look for links ("Ver todos" in a SectionTitle). */
export const textLinkClass = `text-[15px] font-semibold text-foreground underline-offset-4 hover:underline ${tapAreaClass}`;

/** Underlined ink text action ("Criar conta", "Ver todos"). */
export function TextAction({
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cx("text-[15px] font-semibold text-foreground hover:underline underline-offset-4", tapAreaClass, className)}
      {...props}
    >
      {children}
    </button>
  );
}

export const inputClass =
  "h-[54px] w-full rounded-[14px] border border-border bg-surface px-4 text-[16px] text-foreground outline-none transition placeholder:text-muted focus:border-foreground focus:shadow-[inset_0_0_0_0.5px_var(--foreground)] short:h-12 tiny:h-11";

/** Labeled text field (AuthField): 14 semibold label, hairline box, ink on focus. */
export function TextField({
  label,
  trailing,
  hint,
  id,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  trailing?: ReactNode;
  hint?: ReactNode;
}) {
  const inputId = id ?? `field-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div className="grid gap-2 short:gap-1.5">
      <label htmlFor={inputId} className="text-[14px] font-semibold text-foreground">
        {label}
      </label>
      <div className="relative">
        <input id={inputId} className={cx(inputClass, trailing != null && "pr-12", className)} {...props} />
        {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
      </div>
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

/** Choice chips (CognixFilterChips / plan pickers): the selected one is grafite-filled. */
export function ChoiceChips<T extends string | number>({
  options,
  value,
  onChange,
  equalWidth = false,
  ariaLabel,
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T | null;
  onChange: (value: T) => void;
  equalWidth?: boolean;
  ariaLabel?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={equalWidth ? "grid auto-cols-fr grid-flow-col gap-2" : "flex flex-wrap gap-2"}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cx(
              "h-11 rounded-[14px] border px-3.5 text-[15px] font-semibold tabular-nums transition",
              selected
                ? "border-foreground bg-foreground text-background"
                : "border-border text-foreground hover:bg-surface-low",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Underlined text tabs (the app's Análise tab bar). Each tab is `${idPrefix}-tab-${value}`
 * and controls `${idPrefix}-panel`, so the panel can point back with `aria-labelledby`.
 */
export function UnderlineTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  idPrefix,
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  idPrefix: string;
}) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="flex gap-7 border-b border-surface-high">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${option.value}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            onClick={() => onChange(option.value)}
            className="relative pb-3 text-[15px] transition-colors hover:text-foreground"
          >
            <span className={selected ? "font-semibold text-foreground" : "font-medium text-muted"}>{option.label}</span>
            <span
              aria-hidden
              className={cx(
                "absolute inset-x-0 bottom-0 h-0.5 transition-colors duration-200",
                selected ? "bg-foreground" : "bg-transparent",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

/** Thin progress track; `tone="highlight"` fills with marca-texto (goals), `ink` with grafite. */
export function ProgressBar({
  value,
  tone = "highlight",
  className,
}: {
  value: number;
  tone?: "highlight" | "ink";
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cx("h-2 w-full overflow-hidden rounded-full bg-surface-high", className)}
    >
      <div
        className={cx("h-full rounded-full transition-[width] duration-500", tone === "highlight" ? "bg-highlight" : "bg-foreground")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Big number with a muted label; rows of these are split by vertical hairlines. */
export function Stat({ value, label, suffix }: { value: ReactNode; label: ReactNode; suffix?: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[24px] font-semibold leading-tight tabular-nums text-foreground">
        {value}
        {suffix && <span className="ml-1 text-[15px] font-normal text-muted">{suffix}</span>}
      </p>
      <p className="mt-0.5 text-[14px] text-muted">{label}</p>
    </div>
  );
}

export function StatRow({ children }: { children: ReactNode }) {
  return (
    <div className="grid auto-cols-fr grid-flow-col divide-x divide-border [&>*]:px-3 min-[360px]:[&>*]:px-4 [&>*:first-child]:pl-0">
      {children}
    </div>
  );
}

/** Tappable list row with hairline separators and a chevron ("Clínica Médica  450 questões >"). */
export function ListRow({
  title,
  subtitle,
  trailing,
  href,
  onClick,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] text-foreground">{title}</span>
        {subtitle && <span className="mt-0.5 block truncate text-[14px] text-muted">{subtitle}</span>}
      </span>
      {trailing && <span className="shrink-0 text-[15px] tabular-nums text-muted">{trailing}</span>}
      {(href || onClick) && <Chevron />}
    </>
  );
  const rowClass =
    "flex w-full items-center gap-3 border-b border-border py-4 text-left last:border-b-0 transition hover:bg-surface-low";
  if (href) {
    return (
      <Link href={href} className={rowClass}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={rowClass}>
        {body}
      </button>
    );
  }
  return <div className={rowClass}>{body}</div>;
}

export function Chevron({ className }: { className?: string }) {
  return (
    <svg className={cx("shrink-0 text-muted", className)} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

/** Inline message pill (CognixMessageBox): hairline box; only errors use the red pen. */
export function MessageBox({
  type = "info",
  children,
}: {
  type?: "info" | "success" | "error";
  children: ReactNode;
}) {
  const tone = type === "error" ? "text-danger" : type === "success" ? "text-success" : "text-muted";
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className="flex items-start gap-2.5 rounded-[14px] border border-border bg-surface px-4 py-3 text-[15px] leading-[1.4] text-foreground tiny:py-2"
    >
      <span className={cx("mt-0.5 shrink-0", tone)} aria-hidden>
        {type === "error" ? <AlertIcon /> : type === "success" ? <CheckIcon /> : <InfoIcon />}
      </span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}

/** Empty / locked / info state (CognixNotice): icon tile, short title and explanation. */
export function Notice({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-4 py-2">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-surface-container text-foreground">
        {icon ?? <InfoIcon />}
      </span>
      <div className="min-w-0">
        <p className="text-[17px] font-semibold text-foreground">{title}</p>
        {body && <p className="mt-1 text-[15px] leading-[1.4] text-muted">{body}</p>}
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}

/** Centered loading state for a page or section. */
export function LoadingBlock({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-foreground">
      <Spinner size={32} />
      {label && <p className="text-[14px] text-muted">{label}</p>}
    </div>
  );
}

/**
 * Artwork card (CoverPoster / CoverBanner / SubjectCover): painting, bottom
 * scrim, Cinzel title in caps and a small caption. Covers live in /public/covers.
 */
export function CoverCard({
  src,
  title,
  caption,
  href,
  onClick,
  position = "center",
  titleSize = 19,
  locked = false,
  className,
}: {
  src: string;
  title: string;
  caption?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** CSS object-position, the web twin of the app's Alignment. */
  position?: string;
  titleSize?: number;
  locked?: boolean;
  className?: string;
}) {
  const body = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- static public art, sizes vary per layout */}
      <img
        src={src}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        style={{ objectPosition: position }}
      />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_30%,rgba(16,17,18,0.9)_100%)]" />
      {locked && (
        <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1b1d1f]/70 text-[#f7f7f2]">
          <LockIcon size={15} />
        </span>
      )}
      <span className="absolute inset-x-3 bottom-3 text-left">
        <span
          className="line-clamp-2 block font-[family-name:var(--font-cinzel)] font-bold uppercase leading-[1.1] text-[#f7f7f2]"
          style={{ fontSize: titleSize }}
        >
          {title}
        </span>
        {caption && (
          <span className="mt-1 block text-[12.5px] font-semibold text-[#f7f7f2]/80">{caption}</span>
        )}
      </span>
    </>
  );
  const cardClass = cx(
    "group relative block overflow-hidden rounded-[14px] border border-border bg-[#1b1d1f]",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={cardClass}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClass}>
        {body}
      </button>
    );
  }
  return <div className={cardClass}>{body}</div>;
}

export function LockIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}
