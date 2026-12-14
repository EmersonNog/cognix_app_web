import type { Metadata } from "next";
import { SuportePageClient } from "./suporte-page-client";

export const metadata: Metadata = { title: "Suporte e ajuda" };

export default function SuportePage() {
  return <SuportePageClient />;
}
