import type { Metadata } from "next";
import { DesempenhoPageClient } from "./desempenho-page-client";

export const metadata: Metadata = { title: "Análise" };

export default function DesempenhoPage() {
  return <DesempenhoPageClient />;
}
