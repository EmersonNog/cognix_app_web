import type { Metadata } from "next";
import { ContaPageClient } from "./conta-page-client";

export const metadata: Metadata = { title: "Conta" };

export default function ContaPage() {
  return <ContaPageClient />;
}
