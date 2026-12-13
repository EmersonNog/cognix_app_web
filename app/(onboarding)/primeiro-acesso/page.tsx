import type { Metadata } from "next";
import { PrimeiroAcessoPageClient } from "./primeiro-acesso-page-client";

export const metadata: Metadata = { title: "Primeiro acesso" };

export default function PrimeiroAcessoPage() {
  return <PrimeiroAcessoPageClient />;
}
