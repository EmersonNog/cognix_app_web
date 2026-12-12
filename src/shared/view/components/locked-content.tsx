"use client";

import { useEntitlements } from "@/src/modules/entitlements/controller/use-entitlements";
import type { EntitlementStatus } from "@/src/modules/entitlements/model/entitlements-types";
import { Button, ButtonLink, CoverCard, LoadingBlock, MessageBox } from "@/src/shared/view/components/cognix-ui";

const FEATURES = [
  "Treino por categoria",
  "Análise de desempenho",
  "Plano de estudos semanal",
  "Multiplayer competitivo",
  "Resumos com IA",
  "Redação com feedback",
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

/** Shown in place of premium pages; mirrors the app's subscription status block. */
export function LockedContent() {
  const { status, loading, activating, error, activate } = useEntitlements();

  return (
    <div className="flex flex-1 items-start justify-center md:items-center">
      <div className="w-full max-w-md">
        {loading ? (
          <LoadingBlock label="Verificando seu acesso…" />
        ) : (
          <StatusContent status={status} activating={activating} error={error} onActivate={activate} />
        )}
      </div>
    </div>
  );
}

type TagTone = "active" | "neutral" | "ended";

const TAG_TONES: Record<TagTone, string> = {
  active: "border-highlight bg-highlight text-on-highlight",
  neutral: "border-border text-muted",
  ended: "border-danger text-danger",
};

function StatusContent({
  status,
  activating,
  error,
  onActivate,
}: {
  status: EntitlementStatus | null;
  activating: boolean;
  error: string;
  onActivate: () => void;
}) {
  const isTrialAvailable = !status || status.trialAvailable;
  const isTrialExpired = status?.accessStatus === "trial_expired";
  const trialEndDate = formatDate(status?.trialEndsAt ?? null);

  const tag: { label: string; tone: TagTone } = isTrialAvailable
    ? { label: "Disponível", tone: "active" }
    : isTrialExpired
      ? { label: "Encerrada", tone: "ended" }
      : { label: "Premium", tone: "neutral" };

  const rows: [string, string][] = isTrialAvailable
    ? [["Acesso", "Disponível por 3 dias"], ["Cobrança", "Sem cobrança"]]
    : isTrialExpired
      ? [["Acesso", "Teste encerrado"], ["Cobrança", "Sem assinatura ativa"]]
      : [["Assinatura", "Plano mensal/anual"], ["Cobrança", "Cobrança recorrente"]];

  return (
    <div>
      <CoverCard
        src="/covers/questoes.jpg"
        title="Experiência Cognix"
        caption="Todos os recursos, sem cobrança"
        position="60% 40%"
        titleSize={22}
        className="mb-6 aspect-[16/9] w-full"
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-[15px] text-muted">Seu acesso</p>
        <span className={`rounded-[8px] border-[1.5px] px-2.5 py-1 text-[13px] font-bold ${TAG_TONES[tag.tone]}`}>
          {tag.label}
        </span>
      </div>
      <h1 className="mt-1 text-[24px] font-semibold text-foreground">
        {isTrialExpired ? "Experiência encerrada" : "Experiência Cognix"}
      </h1>
      <p className="mt-1.5 text-[15px] leading-[1.45] text-muted">
        {isTrialAvailable
          ? "Ative quando quiser e use todos os recursos por 3 dias, sem cobrança."
          : isTrialExpired
            ? trialEndDate
              ? `Seu período gratuito terminou em ${trialEndDate}. Assine para continuar com acesso completo.`
              : "Seu período gratuito terminou. Assine para continuar com acesso completo."
            : "Desbloqueie todos os recursos do Cognix com acesso premium."}
      </p>

      <dl className="mt-4 divide-y divide-border">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 py-3.5">
            <dt className="text-[15px] text-muted">{label}</dt>
            <dd className="text-right text-[15px] font-semibold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2.5 border-t border-border pt-4 sm:grid-cols-2">
        {FEATURES.map((feature) => (
          <li key={feature} className="flex items-center gap-2.5 text-[15px] text-foreground">
            <svg className="shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <polyline points="20 6 9 17 4 12" />
            </svg>
            {feature}
          </li>
        ))}
      </ul>

      {error && (
        <div className="mt-5">
          <MessageBox type="error">{error}</MessageBox>
        </div>
      )}

      <div className="mt-6">
        {isTrialAvailable ? (
          <Button block onClick={onActivate} loading={activating}>
            Ativar experiência gratuita
          </Button>
        ) : (
          <ButtonLink href="/assinatura" block>
            Ver planos
          </ButtonLink>
        )}
      </div>

      <p className="mt-3 text-center text-[14px] text-muted">
        {isTrialAvailable
          ? "Ative agora para começar seu período gratuito. Sem cartão de crédito necessário."
          : "Aproveite treino, desempenho, plano de estudos e muito mais."}
      </p>
    </div>
  );
}
