"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, type User } from "firebase/auth";
import { auth } from "@/src/lib/firebase";
import { useTheme } from "@/src/shared/view/providers/theme-provider";
import { useIsAdmin } from "@/src/modules/admin/controller/use-is-admin";
import { CognixLogo } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

type NavItem = {
  href: string;
  label: string;
  /** Shorter label for the phone tab bar (the app calls Desempenho "Análise"). */
  tabLabel?: string;
  icon: ReactNode;
};

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

/** The main sections, same order on the sidebar and on the phone tab bar (Trilha second, as in the app). */
const MAIN_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Início",
    icon: (
      <Icon>
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </Icon>
    ),
  },
  {
    href: "/trilha",
    label: "Trilha",
    icon: (
      // Icons.route_outlined: two stops joined by a winding path.
      <Icon>
        <circle cx="6" cy="19" r="3" />
        <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
        <circle cx="18" cy="5" r="3" />
      </Icon>
    ),
  },
  {
    href: "/treino",
    label: "Treino",
    icon: (
      <Icon>
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </Icon>
    ),
  },
  {
    href: "/chat",
    label: "Chat",
    icon: (
      <Icon>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </Icon>
    ),
  },
  {
    href: "/desempenho",
    label: "Desempenho",
    tabLabel: "Análise",
    icon: (
      <Icon>
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </Icon>
    ),
  },
  {
    href: "/plano",
    label: "Plano",
    icon: (
      <Icon>
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </Icon>
    ),
  },
  {
    href: "/perfil",
    label: "Perfil",
    icon: (
      <Icon>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </Icon>
    ),
  },
];

const SUBSCRIPTION_ITEM: NavItem = {
  href: "/assinatura",
  label: "Assinatura",
  icon: (
    <Icon>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </Icon>
  ),
};

/** Only for ADMIN_EMAILS accounts (the API decides; see useIsAdmin). */
const ADMIN_ITEM: NavItem = {
  href: "/admin/acessos",
  label: "Testadores",
  icon: (
    <Icon>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </Icon>
  ),
};

const SUN_ICON = (
  <Icon>
    <circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </Icon>
);

const MOON_ICON = (
  <Icon>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </Icon>
);

const LOGOUT_ICON = (
  <Icon>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </Icon>
);

const MORE_ICON = (
  <Icon>
    <circle cx="5" cy="12" r="1.4" />
    <circle cx="12" cy="12" r="1.4" />
    <circle cx="19" cy="12" r="1.4" />
  </Icon>
);

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

/** Outlined initial, like the avatar button on the app's Home. */
function AvatarCircle({ user }: { user: User }) {
  const initial = (user.displayName ?? user.email ?? "?").trim()[0]?.toUpperCase() ?? "?";
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-foreground text-[15px] font-semibold text-foreground">
      {initial}
    </div>
  );
}

const rowBase = "flex w-full min-w-0 items-center gap-3 rounded-[14px] px-3 py-2.5 text-left text-[15px] transition-colors";
const rowIdle = "text-muted hover:bg-surface-low hover:text-foreground";
const rowActive = "bg-surface-container font-semibold text-foreground";

function SidebarLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`${rowBase} ${active ? rowActive : rowIdle}`}
    >
      {item.icon}
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function UserCard({ user }: { user: User }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <AvatarCircle user={user} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-foreground">{user.displayName ?? "Usuário"}</p>
        <p className="truncate text-[12px] text-muted" title={user.email ?? undefined}>
          {user.email}
        </p>
      </div>
    </div>
  );
}

/** `showTabBar` false: full-screen pages (training session) hide the phone tab bar. */
export function AppSidebar({ user, showTabBar }: { user: User; showTabBar: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const isAdmin = useIsAdmin();
  const [moreOpen, setMoreOpen] = useState(false);

  // Extra destinations: on the sidebar below the five sections, on phones behind "Mais".
  const extraItems = isAdmin ? [SUBSCRIPTION_ITEM, ADMIN_ITEM] : [SUBSCRIPTION_ITEM];
  const extraActive = extraItems.some((item) => isActive(pathname, item.href));
  const themeLabel = theme === "dark" ? "Modo claro" : "Modo escuro";

  async function handleLogout() {
    await signOut(auth);
    router.replace("/login");
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-background md:flex">
        <Link href="/dashboard" className="flex h-20 shrink-0 items-center gap-3 px-6">
          <CognixLogo size={34} />
          <span className="text-[20px] font-semibold tracking-tight text-foreground">Cognix</span>
        </Link>

        <nav aria-label="Seções" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-2">
          {MAIN_ITEMS.map((item) => (
            <SidebarLink key={item.href} item={item} active={isActive(pathname, item.href)} />
          ))}
          <div className="my-2 h-px shrink-0 bg-border" />
          {extraItems.map((item) => (
            <SidebarLink key={item.href} item={item} active={isActive(pathname, item.href)} />
          ))}
        </nav>

        <div className="flex shrink-0 flex-col gap-1 border-t border-border p-3">
          <button type="button" onClick={toggle} className={`${rowBase} ${rowIdle}`}>
            {theme === "dark" ? SUN_ICON : MOON_ICON}
            {themeLabel}
          </button>
          <div className="flex min-w-0 items-center gap-2 rounded-[14px] p-2">
            <UserCard user={user} />
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              aria-label="Sair"
              className="shrink-0 rounded-[10px] p-2 text-muted transition hover:bg-surface-low hover:text-foreground"
            >
              {LOGOUT_ICON}
            </button>
          </div>
        </div>
      </aside>

      {/* Phone tab bar: the five sections plus "Mais", like the app's bottom bar */}
      {showTabBar && (
        <nav
          aria-label="Seções"
          data-tab-bar
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-8 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {MAIN_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-0 flex-col items-center gap-1 px-0.5 pb-2 pt-2.5 text-[11px] transition-colors ${
                  active ? "font-semibold text-foreground" : "text-muted"
                }`}
              >
                <TabIcon active={active}>{item.icon}</TabIcon>
                <span className="mt-1 max-w-full truncate">{item.tabLabel ?? item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            className={`flex min-w-0 flex-col items-center gap-1 px-0.5 pb-2 pt-2.5 text-[11px] transition-colors ${
              extraActive ? "font-semibold text-foreground" : "text-muted"
            }`}
          >
            <TabIcon active={extraActive}>{MORE_ICON}</TabIcon>
            <span className="mt-1">Mais</span>
          </button>
        </nav>
      )}

      {moreOpen && (
        <Dialog title="Mais" onClose={() => setMoreOpen(false)}>
          <div className="flex min-w-0 items-center gap-3 border-b border-border pb-4">
            <UserCard user={user} />
          </div>
          <div className="mt-3 flex flex-col gap-1">
            {extraItems.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                active={isActive(pathname, item.href)}
                onNavigate={() => setMoreOpen(false)}
              />
            ))}
            <button type="button" onClick={toggle} className={`${rowBase} ${rowIdle}`}>
              {theme === "dark" ? SUN_ICON : MOON_ICON}
              {themeLabel}
            </button>
            <button type="button" onClick={handleLogout} className={`${rowBase} text-danger hover:bg-surface-low`}>
              {LOGOUT_ICON}
              Sair da conta
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function TabIcon({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <span className="relative">
      {children}
      {active && <span className="absolute -bottom-1.5 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full bg-foreground" />}
    </span>
  );
}
