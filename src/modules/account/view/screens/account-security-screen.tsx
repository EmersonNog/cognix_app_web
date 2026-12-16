"use client";

import { auth } from "@/src/lib/firebase";
import { accountProviders } from "@/src/modules/account/model/account-security";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { DeleteAccountSection } from "@/src/modules/account/view/components/delete-account-section";
import { PasswordSection } from "@/src/modules/account/view/components/password-section";
import { PageTitle } from "@/src/shared/view/components/cognix-ui";

/** Conta → Segurança da conta (the app's AccountSecurityScreen). */
export function AccountSecurityScreen() {
  const user = auth.currentUser;
  const providers = accountProviders(user);
  const email = user?.email?.trim();
  const displayName = user?.displayName?.trim();

  return (
    <div>
      <BackLink href="/conta" />
      <PageTitle title="Segurança" />

      <div className="mt-7 grid items-start gap-8 xl:grid-cols-[minmax(0,0.85fr)_minmax(480px,1.15fr)]">
        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <h2 className="text-[20px] font-semibold text-foreground">Dados da conta</h2>
          <dl className="mt-4">
            <InfoRow label="Entrada com" value={providers.label} />
            {email && <InfoRow label="Email" value={email} />}
            {displayName && <InfoRow label="Nome" value={displayName} />}
          </dl>
        </div>

        <div className="grid min-w-0 gap-5">
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <PasswordSection providers={providers} />
          </div>
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <DeleteAccountSection providers={providers} />
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start py-1.5 text-[15px]">
      <dt className="w-[108px] shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 font-semibold text-foreground [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}
