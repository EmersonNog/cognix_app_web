import Link from "next/link";

/** The app bar's back arrow. */
export function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Voltar"
      title="Voltar"
      className="-ml-2 mb-4 flex h-11 w-11 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
    >
      <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="19" y1="12" x2="5" y2="12" />
        <polyline points="12 19 5 12 12 5" />
      </svg>
    </Link>
  );
}
