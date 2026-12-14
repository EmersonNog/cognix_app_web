"use client";

import dynamic from "next/dynamic";

const SupportScreen = dynamic(
  () =>
    import("@/src/modules/support/view/screens/support-screen").then(
      (m) => ({ default: m.SupportScreen })
    ),
  { ssr: false }
);

export function SuportePageClient() {
  return <SupportScreen />;
}
