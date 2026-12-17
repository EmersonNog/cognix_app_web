import type { Metadata } from "next";
import { VoiceTutorPageClient } from "./voice-tutor-page-client";

export const metadata: Metadata = { title: "Professores" };

export default function VoiceTutorPage() {
  return <VoiceTutorPageClient />;
}
