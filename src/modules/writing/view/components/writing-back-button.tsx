"use client";

import Link from "next/link";

const WRITING_BACK_CLASS =
  "inline-flex h-10 items-center gap-2 rounded-[14px] border border-border bg-surface px-3.5 text-[14px] font-semibold text-foreground transition hover:bg-surface-low";

function ArrowLeft() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

/** Consistent outlined back button across the writing screens. */
export function WritingBackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={WRITING_BACK_CLASS}>
      <ArrowLeft />
      {label}
    </Link>
  );
}

export function WritingBackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className={WRITING_BACK_CLASS}>
      <ArrowLeft />
      {label}
    </button>
  );
}
