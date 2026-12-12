import Link from "next/link";
import type { ReactNode } from "react";

/** Big title and muted subtitle at the top of each auth screen (AuthPage). */
export function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="mb-8">
      <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.01em] text-foreground">{title}</h1>
      <p className="mt-1.5 text-[15px] leading-[1.35] text-muted">{subtitle}</p>
    </header>
  );
}

/** Hairline "ou" divider before the social sign-in. */
export function OrDivider() {
  return (
    <div className="my-7 flex items-center gap-3 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
      <span className="text-[14px] text-muted">ou</span>
    </div>
  );
}

/** Muted question with an ink link, e.g. "Não tem conta? Criar conta" (AuthInlinePrompt). */
export function InlinePrompt({ prefix, href, children }: { prefix: string; href: string; children: ReactNode }) {
  return (
    <p className="mt-7 text-center text-[15px] text-muted">
      {prefix}{" "}
      <Link href={href} className="font-semibold text-foreground underline underline-offset-4">
        {children}
      </Link>
    </p>
  );
}
