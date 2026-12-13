import { CognixLogo } from "@/src/shared/view/components/cognix-ui";
import { ThemeToggleButton } from "@/src/shared/view/components/theme-toggle-button";
import { SignedOutOnly } from "@/src/modules/auth/view/components/signed-out-only";
import { AuthArtPanel } from "@/src/modules/auth/view/components/auth-art-panel";

/**
 * Auth screens: on wide screens a painting panel (the app's onboarding cover,
 * Vermeer's "O Astrônomo") sits beside the form; on phones only the form,
 * capped at 440 like the app's AuthPage.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh bg-background">
      <AuthArtPanel />

      <main className="relative flex min-h-svh flex-1 flex-col">
        {/* On wide screens the top bar floats, so the form centers on the full height. */}
        <div className="flex items-center justify-between px-5 pt-5 short:pt-3 tiny:pt-2 md:absolute md:inset-x-0 md:top-0 md:px-8 md:pt-8 md:short:pt-5">
          <span className="lg:invisible">
            <CognixLogo size={40} />
          </span>
          <ThemeToggleButton />
        </div>
        <div className="flex flex-1 justify-center px-5 pb-8 pt-8 short:pb-4 short:pt-5 tiny:pb-2 tiny:pt-2 md:items-center md:py-20 md:short:py-6">
          <div className="w-full max-w-[440px]">
            <SignedOutOnly>{children}</SignedOutOnly>
          </div>
        </div>
      </main>
    </div>
  );
}
