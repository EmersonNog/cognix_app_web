import type { Metadata } from "next";
import { parseOabMockOrigin } from "@/src/modules/oab-mock/model/oab-mock-types";
import { OabMockHomePageClient } from "./oab-mock-home-page-client";

export const metadata: Metadata = { title: "Simulado OAB" };

export default async function OabMockHomePage({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  return <OabMockHomePageClient origin={parseOabMockOrigin((await searchParams).de)} />;
}
