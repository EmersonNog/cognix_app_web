import Link from "next/link";
import { OAB_MOCK_HREF } from "@/src/modules/oab-mock/model/oab-mock-types";
import { Chevron } from "@/src/shared/view/components/cognix-ui";

/**
 * "Simulado OAB" tile of Questões (same look as its shortcut tiles). Shown to
 * OAB students also behind the Questões lock: the first simulado is free.
 */
export function OabMockEntryLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href={OAB_MOCK_HREF}
      className={`flex items-center gap-3 rounded-[16px] border border-border px-4 py-3.5 transition hover:bg-surface-low ${className}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M9 3v2h6V3M9 10h6M9 14h6M9 18h3" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-foreground">Simulado OAB</span>
        <span className="block text-[13px] text-muted">Prova completa ou nas suas dificuldades</span>
      </span>
      <Chevron />
    </Link>
  );
}
