import type { Metadata } from "next";
import { TreinoPageClient } from "./treino-page-client";

export const metadata: Metadata = { title: "Treino" };

export default async function TreinoPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string }>;
}) {
  const params = await searchParams;
  return <TreinoPageClient area={params.area ?? ""} />;
}
