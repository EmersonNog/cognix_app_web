import type { Metadata } from "next";
import { WritingPageClient } from "./writing-page-client";

export const metadata: Metadata = { title: "Redação" };

export default function RedacaoPage() {
  return <WritingPageClient />;
}
