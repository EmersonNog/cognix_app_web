"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthGuard } from "@/src/shared/view/hooks/use-auth-guard";
import { useStudyExam } from "@/src/modules/exam/controller/use-study-exam";
import { AppSidebar } from "@/src/shared/view/components/app-sidebar";
import { FullPageSpinner } from "@/src/shared/view/components/spinner";
import { PomodoroHost } from "@/src/modules/pomodoro/view/components/pomodoro-host";
import { MULTIPLAYER_MATCH_PATH } from "@/src/modules/multiplayer/model/multiplayer-routes";
import { OAB_MOCK_EXAM_HREF } from "@/src/modules/oab-mock/model/oab-mock-types";
import { MultiplayerToastHost } from "@/src/modules/multiplayer/view/components/multiplayer-toast-host";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  // The question session, its result, a multiplayer match and the OAB simulado open full screen,
  // like the app's pushed routes: no phone tab bar; the page pins its own header and bottom actions.
  const fullScreen =
    pathname.startsWith("/treino/sessao") ||
    pathname.startsWith(MULTIPLAYER_MATCH_PATH) ||
    pathname.startsWith(OAB_MOCK_EXAM_HREF);
  // Desktop pages use the full web canvas; only focus flows stay centered.
  const widePage = !fullScreen;
  const hidePhoneTabBar = fullScreen;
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
      <AppSidebar user={user} showTabBar={!hidePhoneTabBar} />
      <main className={`flex min-h-svh flex-col md:pb-0 md:pl-60 ${hidePhoneTabBar ? "" : "pb-20"}`}>
        {/* Full screen: no bottom padding, the page's sticky action bar sits on the viewport edge. */}
        <div
          className={`mx-auto flex w-full flex-1 flex-col px-5 md:px-8 md:pt-10 lg:px-12 ${
            widePage ? "max-w-[1480px] 2xl:max-w-[1680px]" : "max-w-4xl md:pt-12"
          } ${fullScreen ? "pt-1" : "pb-10 pt-8"}`}
        >
          {children}
        </div>
      </main>
      {/* The Pomodoro keeps running across pages, like the app's global indicator. */}
      <PomodoroHost uid={user.uid} />
      {/* Multiplayer messages outlive the room pages ("O criador encerrou a sala." after the redirect). */}
      <MultiplayerToastHost />
    </div>
  );
}
