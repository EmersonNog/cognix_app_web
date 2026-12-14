"use client";

import dynamic from "next/dynamic";

const AccountScreen = dynamic(
  () =>
    import("@/src/modules/account/view/screens/account-screen").then(
      (m) => ({ default: m.AccountScreen })
    ),
  { ssr: false }
);

export function ContaPageClient() {
  return <AccountScreen />;
}
