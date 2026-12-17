import type { Metadata } from "next";
import { EntrarSalaPageClient } from "./entrar-sala-page-client";

export const metadata: Metadata = { title: "Entrar na sala" };

export default function EntrarSalaPage() {
  return <EntrarSalaPageClient />;
}
