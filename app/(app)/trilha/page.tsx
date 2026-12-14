import type { Metadata } from "next";
import { TrilhaPageClient } from "./trilha-page-client";

export const metadata: Metadata = { title: "Trilha" };

export default function TrilhaPage() {
  return <TrilhaPageClient />;
}
