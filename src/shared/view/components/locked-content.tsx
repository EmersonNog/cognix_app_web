"use client";

import { useEntitlements } from "@/src/modules/entitlements/controller/use-entitlements";
import { CognixBadge, CognixButton, CognixCard, CognixIconFrame } from "@/src/shared/view/components/cognix-ui";
import { Spinner } from "@/src/shared/view/components/spinner";

type FeatureIconName = "training" | "performance" | "plan" | "match" | "ai" | "writing";

const FEATURES: Array<{ icon: FeatureIconName; label: string }> = [
  { icon: "training", label: "Treino por categoria" },
  { icon: "performance", label: "Análise de desempenho" },
  { icon: "plan", label: "Plano de estudos semanal" },
  { icon: "match", label: "Multiplayer competitivo" },
  { icon: "ai", label: "Resumos com IA" },
  { icon: "writing", label: "Redação com feedback" },
];

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

export function LockedContent() {
  const { status, loading, activating, error, activate } = useEntitlements();

  return (
    <div className="flex flex-1 items-center justify-center py-8">
      <CognixCard className="w-full max-w-xl overflow-hidden p-0">
        <div className="h-1.5 w-full bg-gradient-to-r from-primary via-secondary to-accent" />
        <div className="p-6 sm:p-7">
          {loading ? (
            <LoadingState />
          ) : (
            <CardContent
              status={status}
              activating={activating}
              error={error}
              onActivate={activate}
            />
          )}
        </div>
      </CognixCard>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center gap-4 py-8 text-primary">
      <Spinner size={32} />
      <p className="text-sm font-semibold text-muted">Verificando seu acesso...</p>
    </div>
  );
}

function CardContent({
  status,
  activating,
  error,
  onActivate,
}: {
  status: ReturnType<typeof useEntitlements>["status"];
  activating: boolean;
  error: string;
  onActivate: () => void;
}) {
  const isTrialAvailable = !status || status.trialAvailable;
  const isTrialExpired = status?.accessStatus === "trial_expired";
  const trialEndDate = formatDate(status?.trialEndsAt ?? null);
  const badgeTone = isTrialAvailable ? "success" : isTrialExpired ? "danger" : "primary";
  const badgeLabel = isTrialAvailable ? "Disponível" : isTrialExpired ? "Encerrada" : "Premium";

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 text-center sm:flex-row sm:text-left">
        <CognixIconFrame className="mx-auto h-16 w-16 rounded-[20px] sm:mx-0" tone="primary">
          <LockIcon className="h-8 w-8" />
        </CognixIconFrame>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h2 className="font-display text-xl font-black text-foreground">
              Experiência Cognix
            </h2>
            <CognixBadge tone={badgeTone}>{badgeLabel}</CognixBadge>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-muted">
            {isTrialAvailable
              ? "Ative sua experiência quando quiser e libere todos os recursos por 3 dias, sem cobrança."
              : isTrialExpired
              ? trialEndDate
                ? `Seu período gratuito terminou em ${trialEndDate}. Assine para continuar com acesso completo.`
                : "Seu período gratuito terminou. Assine para continuar com acesso completo."
              : "Desbloqueie todos os recursos do Cognix com acesso premium."}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {FEATURES.map((feature) => (
          <div key={feature.label} className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-surface-high text-primary">
              <FeatureIcon name={feature.icon} />
            </span>
            <span className="text-sm font-bold text-foreground">{feature.label}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 border-y border-border py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
        <span className="font-semibold text-muted">
          {isTrialAvailable ? "Disponível por" : isTrialExpired ? "Acesso" : "Assinatura"}
        </span>
        <span className="font-black text-foreground">
          {isTrialAvailable ? "3 dias grátis" : isTrialExpired ? "Encerrado" : "Plano mensal/anual"}
        </span>
        <span className="font-semibold text-muted">
          {isTrialAvailable ? "Sem cobrança" : isTrialExpired ? "Trial usado" : "Cobrança recorrente"}
        </span>
      </div>

      {error && (
        <p className="rounded-[12px] border border-danger/20 bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
          {error}
        </p>
      )}

      {isTrialAvailable ? (
        <CognixButton onClick={onActivate} disabled={activating} className="w-full py-4">
          {activating ? (
            <>
              <Spinner size={18} />
              Ativando...
            </>
          ) : (
            <>
              <BoltIcon />
              Ativar experiência gratuita
            </>
          )}
        </CognixButton>
      ) : (
        <CognixButton className="w-full py-4">
          <StarIcon />
          Assinar Cognix Premium
        </CognixButton>
      )}

      <p className="text-center text-[11px] leading-relaxed text-muted">
        {isTrialAvailable
          ? "Sem cartão de crédito necessário para começar."
          : "Acesso completo para treino, desempenho, plano de estudos e recursos avançados."}
      </p>
    </div>
  );
}

function LockIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function BoltIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m13 2-9 12h8l-1 8 9-12h-8l1-8z" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3z" />
    </svg>
  );
}

function FeatureIcon({ name }: { name: FeatureIconName }) {
  const common = {
    className: "h-[18px] w-[18px]",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2.1",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "training":
      return (
        <svg {...common}>
          <path d="M4 19.5V5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5" />
          <path d="M8 7h8" />
          <path d="M8 11h6" />
        </svg>
      );
    case "performance":
      return (
        <svg {...common}>
          <path d="M4 19V5" />
          <path d="M4 19h16" />
          <path d="m7 15 3.5-4 3 2.5L19 7" />
        </svg>
      );
    case "plan":
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="15" rx="3" />
          <path d="M8 3v4" />
          <path d="M16 3v4" />
          <path d="M8 13h4" />
          <path d="M8 16h7" />
        </svg>
      );
    case "match":
      return (
        <svg {...common}>
          <path d="M8 21h8" />
          <path d="M12 17v4" />
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M5 6H3v2a4 4 0 0 0 4 4" />
          <path d="M19 6h2v2a4 4 0 0 1-4 4" />
        </svg>
      );
    case "ai":
      return (
        <svg {...common}>
          <path d="M12 3v3" />
          <path d="M12 18v3" />
          <path d="M5.6 5.6 7.7 7.7" />
          <path d="m16.3 16.3 2.1 2.1" />
          <path d="M3 12h3" />
          <path d="M18 12h3" />
          <path d="m5.6 18.4 2.1-2.1" />
          <path d="m16.3 7.7 2.1-2.1" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
      );
    case "writing":
      return (
        <svg {...common}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5z" />
        </svg>
      );
  }
}
