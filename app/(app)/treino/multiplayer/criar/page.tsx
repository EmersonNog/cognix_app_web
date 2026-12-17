import type { Metadata } from "next";
import { CriarSalaPageClient } from "./criar-sala-page-client";

export const metadata: Metadata = { title: "Criar sala" };

export default function CriarSalaPage() {
  return <CriarSalaPageClient />;
}
