import type { ReactNode } from "react";

type Tone = "default" | "primary" | "success" | "warning" | "danger";

const toneClasses: Record<Tone, string> = {
  default: "border-border bg-surface text-foreground",
  primary: "border-primary/20 bg-primary/10 text-primary",
  success: "border-success/20 bg-success/10 text-success",
  warning: "border-warning/20 bg-warning/10 text-warning",
  danger: "border-danger/20 bg-danger/10 text-danger",
};

const progressClasses: Record<Exclude<Tone, "default">, string> = {
  primary: "from-primary to-primary-dim",
  success: "from-success to-secondary",
  warning: "from-warning to-accent",
  danger: "from-danger to-danger",
};

export function CognixPage({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={["grid gap-6", className].join(" ")}>
      {(title || subtitle || action) && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h1 className="font-display text-[1.7rem] font-black leading-tight tracking-normal text-foreground">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export function CognixCard({
  children,
  className = "",
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={[
        "cognix-surface rounded-[18px] border border-border p-5 cognix-card-shadow",
        interactive ? "transition duration-200 hover:-translate-y-0.5" : "",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}

export function CognixBadge({
  children,
  tone = "default",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-extrabold leading-none",
        toneClasses[tone],
        className,
      ].join(" ")}
    >
      {children}
    </span>
  );
}

export function CognixIconFrame({
  children,
  tone = "primary",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={[
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border",
        toneClasses[tone],
        className,
      ].join(" ")}
    >
      {children}
    </span>
  );
}

export function CognixMetricCard({
  label,
  value,
  helper,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  helper?: ReactNode;
  tone?: Tone;
}) {
  return (
    <CognixCard className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">
            {label}
          </p>
          <p className="mt-1 font-display text-2xl font-black leading-none text-foreground">
            {value}
          </p>
          {helper && <p className="mt-1 text-xs text-muted">{helper}</p>}
        </div>
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full border ${toneClasses[tone]}`} />
      </div>
    </CognixCard>
  );
}

export function CognixProgress({
  value,
  tone = "primary",
  className = "",
}: {
  value: number;
  tone?: Exclude<Tone, "default">;
  className?: string;
}) {
  const normalized = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={["h-2.5 overflow-hidden rounded-full bg-surface-high", className].join(" ")}>
      <div
        className={`h-full rounded-full bg-gradient-to-r ${progressClasses[tone]} transition-all duration-700`}
        style={{ width: `${normalized}%` }}
      />
    </div>
  );
}

export function CognixStateCard({
  title,
  description,
  tone = "default",
  action,
}: {
  title: string;
  description?: string;
  tone?: Tone;
  action?: ReactNode;
}) {
  return (
    <div className={`rounded-[18px] border p-5 ${toneClasses[tone]}`}>
      <p className="text-sm font-black text-foreground">{title}</p>
      {description && <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function CognixButton({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
}) {
  const variants = {
    primary: "bg-gradient-to-br from-primary to-primary-dim text-white shadow-[0_10px_26px_rgba(92,99,230,0.24)] hover:-translate-y-0.5",
    secondary: "border border-border bg-surface text-foreground hover:bg-surface-low",
    ghost: "text-muted hover:bg-surface-low hover:text-foreground",
  };

  return (
    <button
      {...props}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-[14px] px-4 py-2.5 text-sm font-extrabold transition disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}
