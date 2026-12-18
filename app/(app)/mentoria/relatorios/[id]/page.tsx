import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MENTOR_REPORTS_HREF } from "@/src/modules/mentor/model/mentor-types";
import { MentorReportPageClient } from "./mentor-report-page-client";

export const metadata: Metadata = { title: "Relatório da mentoria" };

export default async function MentorReportPage({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  const reportId = /^\d+$/.test(raw) ? Number(raw) : 0;
  if (reportId <= 0) redirect(MENTOR_REPORTS_HREF);
  return <MentorReportPageClient reportId={reportId} />;
}
