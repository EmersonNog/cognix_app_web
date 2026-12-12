"use client";

import dynamic from "next/dynamic";

const SubscriptionScreen = dynamic(
  () =>
    import("@/src/modules/subscription/view/screens/subscription-screen").then(
      (m) => ({ default: m.SubscriptionScreen })
    ),
  { ssr: false }
);

export function AssinaturaPageClient() {
  return <SubscriptionScreen />;
}
