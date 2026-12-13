"use client";

import dynamic from "next/dynamic";

const FirstAccessScreen = dynamic(
  () =>
    import("@/src/modules/exam/view/screens/first-access-screen").then(
      (m) => ({ default: m.FirstAccessScreen })
    ),
  { ssr: false }
);

export function PrimeiroAcessoPageClient() {
  return <FirstAccessScreen />;
}
