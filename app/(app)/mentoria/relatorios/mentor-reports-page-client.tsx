"use client";

import dynamic from "next/dynamic";
import type { MentorReportKind } from "@/src/modules/mentor/model/mentor-types";

const MentorReportsScreen = dynamic(
  () => import("@/src/modules/mentor/view/screens/mentor-reports-screen").then((m) => ({ default: m.MentorReportsScreen })),
  { ssr: false },
);

/** The Mentoria's reports, Semanal and Mensal tabs. */
export function MentorReportsPageClient({ kind }: { kind: MentorReportKind }) {
  return <MentorReportsScreen kind={kind} />;
}
