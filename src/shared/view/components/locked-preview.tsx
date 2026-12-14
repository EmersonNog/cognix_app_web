import Link from "next/link";
import type { ReactNode } from "react";
import { ButtonLink, LockIcon } from "@/src/shared/view/components/cognix-ui";

/**
 * The app's CognixLockedPreview: the real screen fed with sample data, blurred
 * and inert (hidden from screen readers, no focus), under a lock card. Tapping
 * anywhere on it opens the plans, as the card button does.
 */
export function LockedPreview({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <div className="relative">
      <div aria-hidden inert className="pointer-events-none select-none opacity-50 blur-[5px]">
        {children}
      </div>
      <Link href="/assinatura" aria-hidden tabIndex={-1} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center py-4">
        <div className="pointer-events-auto mx-5 min-w-0 max-w-[420px] flex-1 rounded-[20px] border border-surface-high bg-surface p-6 text-center">
          <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-[12px] bg-highlight text-on-highlight">
            <LockIcon size={22} />
          </span>
          <h2 className="mt-4 text-[22px] font-semibold text-foreground">{title}</h2>
          <p className="mt-2 text-[15px] leading-[1.4] text-muted">{body}</p>
          <ButtonLink href="/assinatura" block className="mt-5">
            Ver planos
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
