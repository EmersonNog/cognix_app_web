import type { Metadata } from "next";
import { WritingHistoryPageClient } from "./writing-history-page-client";

export const metadata: Metadata = { title: "Suas redações" };

export default function WritingHistoryPage() {
  return <WritingHistoryPageClient />;
}
