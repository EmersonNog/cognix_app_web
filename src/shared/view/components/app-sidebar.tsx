"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { type User } from "firebase/auth";
import { auth } from "@/src/lib/firebase";
import { useTheme } from "@/src/shared/view/providers/theme-provider";

type IconProps = { className?: string };

const iconClass = "h-5 w-5";

function HomeIcon({ className = iconClass }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 10v10h14V10" />
      <path d="M9.5 20v-6h5v6" />
    </svg>
  );
}

function BookIcon({ className = iconClass }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22z" />
      <path d="M4 5.5V22" />
      <path d="M8 6h8" />
      <path d="M8 10h7" />
    </svg>
  );
}

function ChartIcon({ className = iconClass }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="m7 15 3.5-4 3 2.5L19 7" />
    </svg>
  );
}

function CalendarIcon({ className = iconClass }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
      <path d="M4 10h16" />
    </svg>
  );
}

function UserIcon({ className = iconClass }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
    </svg>
  );
}

function SunIcon({ className = iconClass }: IconProps) {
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

function MoonIcon({ className = iconClass }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7 7 0 1 0 20 14.5z" />
    </svg>
  );
}

function LogoutIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Início", mobileLabel: "Início", helper: "Visão geral", icon: HomeIcon },
  { href: "/treino", label: "Treino", mobileLabel: "Treino", helper: "Questões e simulados", icon: BookIcon },
  { href: "/plano", label: "Plano", mobileLabel: "Plano", helper: "Rotina semanal", icon: CalendarIcon },
  { href: "/desempenho", label: "Desempenho", mobileLabel: "Análise", helper: "Indicadores", icon: ChartIcon },
  { href: "/perfil", label: "Perfil", mobileLabel: "Perfil", helper: "Conta e avatar", icon: UserIcon },
];

function userInitials(user: User) {
  return (user.displayName ?? user.email ?? "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

function AvatarCircle({ user }: { user: User }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-primary to-primary-dim text-sm font-black text-white shadow-[0_8px_20px_rgba(92,99,230,0.24)]">
      {userInitials(user)}
    </div>
  );
}

export function AppSidebar({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const ThemeIcon = theme === "dark" ? SunIcon : MoonIcon;

  async function handleLogout() {
    await signOut(auth);
    router.replace("/login");
  }

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-border/80 bg-surface/90 px-4 py-5 backdrop-blur-xl md:block">
        <div className="flex h-full flex-col">
          <Link href="/dashboard" className="flex items-center gap-3 rounded-[18px] px-2 py-1.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-[16px] bg-gradient-to-br from-primary to-primary-dim text-lg font-black text-white shadow-[0_10px_28px_rgba(92,99,230,0.28)]">
              C
            </div>
            <div>
              <p className="font-display text-xl font-black leading-none text-foreground">Cognix</p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Hub de estudos</p>
            </div>
          </Link>

          <nav className="mt-7 grid gap-1.5" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "group flex items-center gap-3 rounded-[16px] border px-3 py-3 transition",
                    active
                      ? "border-primary/18 bg-primary/10 text-primary shadow-[0_10px_24px_rgba(92,99,230,0.10)]"
                      : "border-transparent text-muted hover:border-border hover:bg-surface-low hover:text-foreground",
                  ].join(" ")}
                >
                  <span className={active ? "text-primary" : "text-muted group-hover:text-foreground"}>
                    <Icon />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-extrabold leading-tight">{item.label}</span>
                    <span className="block truncate text-[11px] font-medium text-muted">{item.helper}</span>
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto grid gap-3">
            <button
              onClick={toggle}
              className="flex items-center gap-3 rounded-[16px] border border-border bg-surface-low px-3 py-3 text-left text-sm font-extrabold text-foreground transition hover:bg-surface-high"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-surface text-primary">
                <ThemeIcon />
              </span>
              <span>
                <span className="block">{theme === "dark" ? "Modo claro" : "Modo escuro"}</span>
                <span className="block text-[11px] font-medium text-muted">Alternar tema</span>
              </span>
            </button>

            <div className="rounded-[18px] border border-border bg-surface-low p-3">
              <div className="flex items-center gap-3">
                <AvatarCircle user={user} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-foreground">
                    {user.displayName ?? "Usuário"}
                  </p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sair"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-muted transition hover:bg-surface hover:text-danger"
                >
                  <LogoutIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 rounded-[20px] border border-border bg-surface/95 p-1.5 shadow-[0_16px_38px_rgba(21,33,61,0.16)] backdrop-blur-xl md:hidden" aria-label="Navegação principal">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={[
                "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[15px] text-[10px] font-extrabold transition",
                active ? "bg-primary/10 text-primary" : "text-muted",
              ].join(" ")}
            >
              <Icon className="h-[19px] w-[19px]" />
              <span className="max-w-full truncate">{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
