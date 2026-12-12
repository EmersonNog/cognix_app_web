import { CognixLogo } from "@/src/shared/view/components/cognix-ui";
import { ThemeToggleButton } from "@/src/shared/view/components/theme-toggle-button";
import { SignedOutOnly } from "@/src/modules/auth/view/components/signed-out-only";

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
      <aside className="relative hidden w-[44%] max-w-[640px] shrink-0 overflow-hidden bg-[#1b1d1f] lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element -- static public art */}
        <img
          src="/covers/questoes.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: "60% 40%" }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(16,17,18,0.35)_0%,rgba(16,17,18,0)_30%,rgba(16,17,18,0.92)_100%)]" />
        <div className="absolute left-10 top-10 flex items-center gap-3">
          <CognixLogo size={40} />
          <span className="text-[22px] font-semibold text-[#f7f7f2]">Cognix</span>
        </div>
        <div className="absolute inset-x-10 bottom-12 text-[#f7f7f2]">
          <p className="font-[family-name:var(--font-cinzel)] text-[34px] font-bold uppercase leading-[1.1]">
            Do básico ao avançado
          </p>
          <p className="mt-3 max-w-md text-[17px] leading-[1.45] text-[#f7f7f2]/80">
            Questões por área e por assunto, plano da semana e desempenho, no seu ritmo.
          </p>
        </div>
      </aside>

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
