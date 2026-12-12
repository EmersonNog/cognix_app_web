import type { Metadata } from "next";
import { AcessosPageClient } from "./acessos-page-client";

export const metadata: Metadata = { title: "Testadores" };

export default function AcessosPage() {
  return <AcessosPageClient />;
}
