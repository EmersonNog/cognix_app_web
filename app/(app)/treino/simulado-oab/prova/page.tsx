import type { Metadata } from "next";
import { OabMockExamPageClient } from "./oab-mock-exam-page-client";

export const metadata: Metadata = { title: "Simulado OAB" };

export default function OabMockExamPage() {
  return <OabMockExamPageClient />;
}
