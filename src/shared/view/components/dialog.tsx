"use client";

import { useEffect, useId, type ReactNode } from "react";

/**
 * Modal in the app's bottom-sheet style: slides from the bottom on phones,
 * centered card on wider screens. Closes on the backdrop, the Escape key or
 * `onClose`; `alert` makes it an alertdialog for destructive confirmations;
 * `closeButton` adds the app sheets' × at the end of the title row.
 */
export function Dialog({
  title,
  description,
  onClose,
  children,
  footer,
  alert = false,
  closeButton = false,
  size = "md",
}: {
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  alert?: boolean;
  closeButton?: boolean;
  size?: "md" | "lg";
}) {
  const titleId = useId();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role={alert ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-t-[20px] border border-border bg-background px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:mx-4 sm:rounded-[20px] ${
          size === "lg" ? "max-w-xl" : "max-w-md"
        }`}
      >
        <div className="flex items-start gap-3">
          <h2 id={titleId} className="min-w-0 flex-1 text-[22px] font-semibold text-foreground">
            {title}
          </h2>
          {closeButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              title="Fechar"
              className="-mr-2.5 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
            >
              <svg className="shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
        {description && <p className="mt-1.5 text-[15px] leading-[1.45] text-muted">{description}</p>}
        {children && <div className="mt-5">{children}</div>}
        {footer && <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>
  );
}
