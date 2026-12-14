"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthGuard } from "@/src/shared/view/hooks/use-auth-guard";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { AppSidebar } from "@/src/shared/view/components/app-sidebar";
import { FullPageSpinner } from "@/src/shared/view/components/spinner";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  // The question session and its result open full screen, like the app's pushed
  // route: no phone tab bar; the page pins its own header and bottom actions.
  const fullScreen = usePathname().startsWith("/treino/sessao");
  const { user, loading } = useAuthGuard();
  // Like the app's OnboardingGate: a student who never chose an exam does the
  // first access before anything else. A failed check lets them in.
  const examCheck = useStudyExam(user?.uid ?? null);
  const needsFirstAccess = examCheck !== null && !examCheck.failed && examCheck.exam === null;

  useEffect(() => {
    if (needsFirstAccess) router.replace("/primeiro-acesso");
  }, [needsFirstAccess, router]);

  if (loading) return <FullPageSpinner />;
  if (!user) return null;
  if (examCheck === null || needsFirstAccess) return <FullPageSpinner />;

  return (
    <div className="min-h-svh bg-background">
      <AppSidebar user={user} showTabBar={!fullScreen} />
      <main className={`flex min-h-svh flex-col md:pb-0 md:pl-60 ${fullScreen ? "" : "pb-20"}`}>
        {/* Full screen: no bottom padding, the page's sticky action bar sits on the viewport edge. */}
        <div
          className={`mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 md:px-10 md:pt-12 ${fullScreen ? "pt-1" : "pb-10 pt-8"}`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
