import { AuthArtPanel } from "@/src/modules/auth/view/components/auth-art-panel";
import { NeedsExamOnly } from "@/src/modules/exam/view/components/needs-exam-only";

/**
 * First access, right after the account exists: the same painting panel as
 * login on wide screens, no sidebar. The page fills the viewport (no page
 * scroll); the screen scrolls its own step body when a short screen needs it.
 */
export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-svh bg-background">
      <AuthArtPanel />

      <main className="flex h-svh min-w-0 flex-1 justify-center px-5 pb-5 pt-3 short:pb-3 short:pt-2 tiny:pb-2 tiny:pt-1 md:px-8 md:pb-10 md:pt-8 md:short:pb-5 md:short:pt-4">
        <div className="flex h-full min-h-0 w-full max-w-[480px] flex-col">
          <NeedsExamOnly>{children}</NeedsExamOnly>
        </div>
      </main>
    </div>
  );
}
