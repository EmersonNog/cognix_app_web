"use client";

import dynamic from "next/dynamic";

// Client only: the remembered area lives in localStorage, per account.
const TrailScreen = dynamic(
  () => import("@/src/modules/trail/view/screens/trail-screen").then((m) => ({ default: m.TrailScreen })),
  { ssr: false },
);

export function TrilhaPageClient() {
  return <TrailScreen />;
}
