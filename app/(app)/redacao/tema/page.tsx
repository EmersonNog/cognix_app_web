import type { Metadata } from "next";
import { WritingModePageClient } from "./writing-mode-page-client";

export const metadata: Metadata = { title: "Redação" };

export default function WritingThemePage() {
  return <WritingModePageClient />;
}
