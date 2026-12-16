"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { AiUsageSection } from "@/src/modules/account/view/components/ai-usage-section";
import { Chevron, PageTitle } from "@/src/shared/view/components/cognix-ui";

/** Perfil → Conta (the app's ProfileDetailsScreen): security, plan, support and AI usage. */
export function AccountScreen() {
  return (
    <div>
      <BackLink href="/perfil" />
      <PageTitle title="Conta" />

      <div className="mt-7 grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(380px,0.8fr)]">
        <nav aria-label="Conta" className="rounded-[20px] border border-border bg-surface-low px-5 sm:px-6">
          <MenuRow
            href="/conta/seguranca"
            icon={<KeyIcon />}
            title="Segurança da conta"
            subtitle="Senha, acesso e proteção da conta."
          />
          <MenuRow
            href="/assinatura"
            icon={<PremiumIcon />}
            title="Plano e assinatura"
            subtitle="Compare os planos e veja sua assinatura atual."
          />
          <MenuRow
            href="/suporte"
            icon={<HelpIcon />}
            title="Suporte e ajuda"
            subtitle="Central de ajuda, contato e orientações."
          />
        </nav>

        <div className="min-w-0 rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <AiUsageSection />
        </div>
      </div>
    </div>
  );
}

/** _MenuRow: lime icon tile, title and caption, chevron; hairline between rows. */
function MenuRow({
  href,
  icon,
  title,
  subtitle,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 border-b border-border py-4 transition last:border-b-0 hover:bg-surface-low"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-[14px] text-muted">{subtitle}</span>
      </span>
      <Chevron />
    </Link>
  );
}

function KeyIcon() {
  return (
    <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="M10.7 12.3 21 2" />
      <path d="m16 7 3 3" />
      <path d="m18.5 4.5 2.5 2.5" />
    </svg>
  );
}

function PremiumIcon() {
  return (
    <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="9" r="6" />
      <path d="m12 6.5.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 8.6l2-.3z" />
      <path d="M8.5 13.9 7 22l5-3 5 3-1.5-8.1" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
