"use client";

import { useAuthGuard } from "@/src/shared/view/hooks/use-auth-guard";
import { AppSidebar } from "@/src/shared/view/components/app-sidebar";
import { FullPageSpinner } from "@/src/shared/view/components/spinner";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthGuard();

  if (loading) return <FullPageSpinner />;
  if (!user) return null;

  return (
    <div className="min-h-svh bg-background">
      <AppSidebar user={user} />
      <main className="flex min-h-svh flex-col pb-20 md:pb-0 md:pl-60">
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 pb-10 pt-8 md:px-10 md:pt-12">
          {children}
        </div>
      </main>
    </div>
  );
}
