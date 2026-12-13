import type { Metadata } from "next";
import { ProvaPageClient } from "./prova-page-client";

export const metadata: Metadata = { title: "Sua prova" };

export default function ProvaPage() {
  return <ProvaPageClient />;
}
