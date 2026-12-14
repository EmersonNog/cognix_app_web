"use client";

import dynamic from "next/dynamic";

const AccountSecurityScreen = dynamic(
  () =>
    import("@/src/modules/account/view/screens/account-security-screen").then(
      (m) => ({ default: m.AccountSecurityScreen })
    ),
  { ssr: false }
);

export function SegurancaPageClient() {
  return <AccountSecurityScreen />;
}
