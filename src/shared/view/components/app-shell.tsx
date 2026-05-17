"use client";

import Link from "next/link";
import { type User } from "firebase/auth";
import { useAuthGuard } from "@/src/shared/view/hooks/use-auth-guard";
import { AppSidebar } from "@/src/shared/view/components/app-sidebar";
import { FullPageSpinner } from "@/src/shared/view/components/spinner";
import { useTheme } from "@/src/shared/view/providers/theme-provider";

type IconProps = { className?: string };

function SunIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7 7 0 1 0 20 14.5z" />
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthGuard();
  const { theme, toggle } = useTheme();

  if (loading) return <FullPageSpinner />;
  if (!user) return null;

  return (
    <div className="min-h-svh bg-background text-foreground">
      <AppSidebar user={user} />
      <main className="flex min-h-svh flex-col pb-24 md:pb-0 md:pl-72">
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-4 sm:px-6 md:px-8 md:py-8">
          <MobileTopBar user={user} theme={theme} onToggleTheme={toggle} />
          {children}
        </div>
      </main>
    </div>
  );
}

function userInitials(user: User) {
  return (user.displayName ?? user.email ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

function MobileTopBar({
  user,
  theme,
  onToggleTheme,
}: {
  user: User;
  theme: string;
  onToggleTheme: () => void;
}) {
  const ThemeIcon = theme === "dark" ? SunIcon : MoonIcon;

  return (
    <div className="sticky top-0 z-20 -mx-4 mb-5 border-b border-border/70 bg-background/90 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 md:hidden">
      <div className="flex min-h-12 items-center justify-between gap-3 rounded-[16px] bg-surface-high px-3 py-2">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-primary text-sm font-black text-white">
            C
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[15px] font-black leading-tight">
              Cognix Hub
            </span>
            <span className="block truncate text-[11px] font-semibold text-muted">
              Versão web
            </span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Alternar tema"
            className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-surface text-muted shadow-[0_8px_18px_rgba(21,33,61,0.08)] transition hover:text-primary"
          >
            <ThemeIcon className="h-[18px] w-[18px]" />
          </button>

          <Link
            href="/perfil"
            aria-label="Abrir perfil"
            className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-surface text-xs font-black text-primary shadow-[0_8px_18px_rgba(21,33,61,0.08)]"
          >
            {userInitials(user)}
          </Link>
        </div>
      </div>
    </div>
  );
}
