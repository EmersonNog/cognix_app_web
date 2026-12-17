"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

const VoiceTutorCall = dynamic(
  () => import("@/src/modules/voice-tutor/view/components/voice-tutor-call").then((m) => ({ default: m.VoiceTutorCall })),
  { ssr: false },
);

/** Free conversation with Cog or Nix (the app's `voice-tutor` route without arguments). */
export function VoiceTutorPageClient() {
  const router = useRouter();
  return (
    <VoiceTutorCall
      onClose={() => {
        // Like popping the app's route: back where the student came from.
        if (window.history.length > 1) router.back();
        else router.push("/treino");
      }}
    />
  );
}
