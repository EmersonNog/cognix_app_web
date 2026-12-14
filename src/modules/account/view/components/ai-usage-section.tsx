"use client";

import type { ReactNode } from "react";
import { useAiUsage } from "@/src/modules/account/controller/use-ai-usage";
import {
  formatTokens,
  formatUsageDate,
  monthlyProgress,
  type AiUsageSummary,
} from "@/src/modules/account/model/ai-usage";
import { Spinner } from "@/src/shared/view/components/spinner";

/** "Uso de IA neste mês" (_AiUsage in profile_details_screen.dart). */
export function AiUsageSection() {
  const state = useAiUsage();

  return (
    <section>
      <h2 className="text-[22px] font-semibold text-foreground">Uso de IA neste mês</h2>
      <p className="mt-1 text-[15px] text-muted">Chat, resumos e correção de redação.</p>
      <div className="mt-[18px]">
        {state.status === "loading" && (
          <div className="py-2 text-foreground">
            <Spinner size={20} />
          </div>
        )}
        {state.status === "error" && <p className="text-[15px] text-muted">Não deu para carregar seu uso agora.</p>}
        {state.status === "ready" && <AiUsageDetails usage={state.usage} />}
      </div>
    </section>
  );
}

function AiUsageDetails({ usage }: { usage: AiUsageSummary }) {
  const { monthly } = usage;
  const overLimit = monthly.percentUsed >= 100;

  return (
    <div>
      <div className="flex items-baseline gap-2.5">
        <span
          className={`shrink-0 text-[48px] font-bold leading-none tabular-nums ${overLimit ? "text-danger" : "text-foreground"}`}
        >
          {monthly.percentUsed.toFixed(0)}%
        </span>
        <span className="min-w-0 flex-1 text-[15px] text-muted">
          {formatTokens(monthly.totalTokens)} de {formatTokens(monthly.limit)} tokens
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={Math.round(monthlyProgress(monthly))}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3.5 h-2 w-full overflow-hidden rounded-[4px] bg-surface-high"
      >
        <div
          className={`h-full ${overLimit ? "bg-danger" : "bg-highlight"}`}
          style={{ width: `${monthlyProgress(monthly)}%` }}
        />
      </div>

      <div className="mt-5 flex items-stretch">
        <UsageStat value={`${monthly.requests}`} label="interações" />
        <div className="mx-3 w-px shrink-0 bg-border" aria-hidden />
        <UsageStat value={formatTokens(monthly.inputTokens)} label="em perguntas e anexos" />
        <div className="mx-3 w-px shrink-0 bg-border" aria-hidden />
        <UsageStat value={formatTokens(monthly.outputTokens)} label="em respostas" />
      </div>

      {usage.totalTokens > 0 && (
        <p className="mt-4 text-[13px] text-muted">
          Desde o início: {formatTokens(usage.totalTokens)} tokens
          {usage.firstRecordedAt ? `, a partir de ${formatUsageDate(usage.firstRecordedAt)}` : ""}.
        </p>
      )}
    </div>
  );
}

function UsageStat({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-[20px] font-bold tabular-nums text-foreground">{value}</p>
      <p className="mt-0.5 text-[13px] text-muted">{label}</p>
    </div>
  );
}
