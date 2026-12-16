"use client";

import dynamic from "next/dynamic";

const WritingEditorScreen = dynamic(
  () => import("@/src/modules/writing/view/screens/writing-editor-screen").then((m) => ({ default: m.WritingEditorScreen })),
  { ssr: false },
);

export function WritingEditorPageClient({
  themeId,
  imageScan,
  versionId,
}: {
  themeId: string;
  imageScan: boolean;
  versionId: string | null;
}) {
  return <WritingEditorScreen themeId={themeId} imageScan={imageScan} versionId={versionId} />;
}
