import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OAB_MOCK_HREF } from "@/src/modules/oab-mock/model/oab-mock-types";
import { OabMockResultPageClient } from "./oab-mock-result-page-client";

export const metadata: Metadata = { title: "Resultado do simulado" };

export default async function OabMockResultPage({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  const mockId = /^\d+$/.test(raw) ? Number(raw) : 0;
  if (mockId <= 0) redirect(OAB_MOCK_HREF);
  return <OabMockResultPageClient mockId={mockId} />;
}
