"use client";

import dynamic from "next/dynamic";
import type { OabMockOrigin } from "@/src/modules/oab-mock/model/oab-mock-types";

const OabMockHomeScreen = dynamic(
  () => import("@/src/modules/oab-mock/view/screens/oab-mock-home-screen").then((m) => ({ default: m.OabMockHomeScreen })),
  { ssr: false },
);

/** Simulado OAB: the one in progress, a new one (misto or prova anterior) and the history. */
export function OabMockHomePageClient({ origin }: { origin: OabMockOrigin }) {
  return <OabMockHomeScreen origin={origin} />;
}
