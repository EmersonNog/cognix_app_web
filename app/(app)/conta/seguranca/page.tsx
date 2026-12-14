import type { Metadata } from "next";
import { SegurancaPageClient } from "./seguranca-page-client";

export const metadata: Metadata = { title: "Segurança" };

export default function SegurancaPage() {
  return <SegurancaPageClient />;
}
