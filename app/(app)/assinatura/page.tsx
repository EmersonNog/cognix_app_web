import type { Metadata } from "next";
import { AssinaturaPageClient } from "./assinatura-page-client";

export const metadata: Metadata = { title: "Assinatura" };

export default function AssinaturaPage() {
  return <AssinaturaPageClient />;
}
