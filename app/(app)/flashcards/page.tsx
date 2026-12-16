import type { Metadata } from "next";
import { FlashcardsPageClient } from "./flashcards-page-client";

export const metadata: Metadata = { title: "Flashcards" };

export default function FlashcardsPage() {
  return <FlashcardsPageClient />;
}
