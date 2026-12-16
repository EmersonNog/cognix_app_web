"use client";

import Link from "next/link";
import { Fragment, useState, type ReactNode } from "react";
import { useSupportFaq } from "@/src/modules/support/controller/use-support-faq";
import {
  FAQ_TOPIC_LABEL,
  OPEN_SOURCE_LICENSES,
  SUPPORT_FAQ_ITEMS,
} from "@/src/modules/support/model/support-faq";
import { FaqCard } from "@/src/modules/support/view/components/faq-card";
import { Chevron, PageTitle, TextAction } from "@/src/shared/view/components/cognix-ui";
import { Dialog } from "@/src/shared/view/components/dialog";

export function SupportScreen() {
  const faq = useSupportFaq();

  return (
    <div>
      <Link
        href="/perfil"
        aria-label="Voltar"
        title="Voltar"
        className="-ml-2 mb-4 flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      </Link>

      <PageTitle title="Suporte e ajuda" />

      <div className="mt-7 grid items-start gap-8 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
        <div className="min-w-0">
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <h2 className="text-[22px] font-semibold text-foreground">Perguntas frequentes</h2>
            {SUPPORT_FAQ_ITEMS.map((item, index) => (
              <Fragment key={item.key}>
                {(index === 0 || SUPPORT_FAQ_ITEMS[index - 1].topic !== item.topic) && (
                  <p className={`mb-2.5 text-[14px] font-semibold text-muted ${index === 0 ? "mt-3.5" : "mt-[22px]"}`}>
                    {FAQ_TOPIC_LABEL[item.topic]}
                  </p>
                )}
                <div ref={index === faq.initialIndex ? faq.initialCardRef : undefined}>
                  <FaqCard item={item} expanded={faq.expandedIndex === index} onToggle={() => faq.toggle(index)} />
                </div>
              </Fragment>
            ))}
          </div>
        </div>

        <aside className="grid min-w-0 gap-5">
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <h2 className="text-[20px] font-semibold text-foreground">Atalhos</h2>
            <div className="mt-3">
              <LinkRow href="/plano" icon={<EventNoteIcon />} title="Plano da semana" subtitle="Dias, tempo, metas e prioridades." />
              <div className="h-px bg-surface-high" />
              <LinkRow
                href="/desempenho"
                icon={<BarChartIcon />}
                title="Seu desempenho"
                subtitle="Acertos, tempo, autonomia e onde reforçar, dia a dia."
              />
            </div>
          </div>
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <AboutApp />
          </div>
        </aside>
      </div>
    </div>
  );
}

function LinkRow({ href, icon, title, subtitle }: { href: string; icon: ReactNode; title: string; subtitle: string }) {
  return (
    <Link href={href} className="flex items-center gap-4 py-4 transition hover:bg-surface-low">
      {/* CognixIconTile, highlight tone. */}
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-[14px] text-muted">{subtitle}</span>
      </span>
      <Chevron className="!h-6 !w-6" />
    </Link>
  );
}

/**
 * About and licenses (app `_AboutApp`). The site has no store version like the
 * app's "Versão 1.7.0": it is always the latest, so it just says it is the web.
 */
function AboutApp() {
  const [licensesOpen, setLicensesOpen] = useState(false);
  return (
    <div className="flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-semibold text-foreground">Cognix</p>
        <p className="text-[14px] text-muted">Versão web</p>
      </div>
      <TextAction onClick={() => setLicensesOpen(true)}>Licenças</TextAction>
      {licensesOpen && (
        <Dialog
          title="Licenças"
          description="Cognix · Versão web"
          closeButton
          onClose={() => setLicensesOpen(false)}
        >
          <ul>
            {OPEN_SOURCE_LICENSES.map((entry) => (
              <li key={entry.name} className="border-b border-border py-3 last:border-b-0">
                <span className="block text-[15px] font-semibold text-foreground">{entry.name}</span>
                <span className="block text-[14px] text-muted">{entry.license}</span>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </div>
  );
}

function EventNoteIcon() {
  return (
    <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3.5" y="4.5" width="17" height="16" rx="2" />
      <line x1="3.5" y1="9" x2="20.5" y2="9" />
      <line x1="8" y1="2.5" x2="8" y2="6" />
      <line x1="16" y1="2.5" x2="16" y2="6" />
      <line x1="7.5" y1="13" x2="16.5" y2="13" />
      <line x1="7.5" y1="16.5" x2="13" y2="16.5" />
    </svg>
  );
}

function BarChartIcon() {
  return (
    <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4.5" y="11" width="3.5" height="8.5" />
      <rect x="10.25" y="5" width="3.5" height="14.5" />
      <rect x="16" y="14" width="3.5" height="5.5" />
    </svg>
  );
}
