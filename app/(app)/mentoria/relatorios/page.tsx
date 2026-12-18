import type { Metadata } from "next";
import { parseMentorReportKind } from "@/src/modules/mentor/model/mentor-types";
import { MentorReportsPageClient } from "./mentor-reports-page-client";

export const metadata: Metadata = { title: "Relatórios da mentoria" };

export default async function MentorReportsPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  return <MentorReportsPageClient kind={parseMentorReportKind((await searchParams).tipo)} />;
}
