"use client";

import dynamic from "next/dynamic";

const MentorReportScreen = dynamic(
  () => import("@/src/modules/mentor/view/screens/mentor-report-screen").then((m) => ({ default: m.MentorReportScreen })),
  { ssr: false },
);

/** One report of the Mentoria, with the mentor's opinion and the PDF. */
export function MentorReportPageClient({ reportId }: { reportId: number }) {
  return <MentorReportScreen reportId={reportId} />;
}
