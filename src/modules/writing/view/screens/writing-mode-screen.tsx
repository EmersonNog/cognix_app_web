"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchWritingThemes } from "@/src/modules/writing/model/writing-api";
import {
  writingThemeMeta,
  type WritingTheme,
} from "@/src/modules/writing/model/writing-types";
import { ButtonLink, Chevron, LoadingBlock, PageTitle, TextAction } from "@/src/shared/view/components/cognix-ui";

/** Web twin of `WritingModeScreen`: chosen theme, then type or send a photo. */
export function WritingModeScreen() {
  const searchParams = useSearchParams();
  const themeId = searchParams.get("id");
  const [theme, setTheme] = useState<WritingTheme | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchWritingThemes({ limit: 50, offset: 0 })
      .then((data) => {
        if (cancelled) return;
        const found = data.items.find((item) => item.id === themeId) ?? data.monthlyTheme;
        setTheme(found ?? null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.isSubscriptionRequired) setLocked(true);
        else setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [themeId, reloadKey]);

  if (loading) {
    return (
      <div>
        <BackLink />
        <LoadingBlock label="Abrindo tema…" />
      </div>
    );
  }

  if (locked) {
    return (
      <div>
        <BackLink />
        <PageTitle title="Redação" subtitle="A correção está disponível com um plano ativo." />
        <ButtonLink href="/assinatura" size="md">Ver planos</ButtonLink>
      </div>
    );
  }

  if (failed || !theme) {
    return (
      <div>
        <BackLink />
        <PageTitle title="Tema não encontrado" subtitle="Escolha outro tema para escrever." />
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/redacao" size="md">Ver temas</ButtonLink>
          <TextAction
            onClick={() => {
              setFailed(false);
              setLoading(true);
              setReloadKey((value) => value + 1);
            }}
          >
            Tentar de novo
          </TextAction>
        </div>
      </div>
    );
  }

  return (
    <div>
      <BackLink />
      <PageTitle title="Como você vai escrever?" subtitle={theme.title} />

      <div className="max-w-2xl">
        <div>
          <p className="text-[14px] text-muted">{writingThemeMeta(theme)}</p>
          <h2 className="mt-1.5 text-[20px] font-semibold leading-[1.25] text-foreground">{theme.title}</h2>
          {theme.description.trim() && (
            <p className="mt-2 font-[family-name:var(--font-reading)] text-[15px] leading-[1.45] text-muted">
              {theme.description}
            </p>
          )}
        </div>

        <div className="mt-6 border-t border-border">
          <Link
            href={`/redacao/editor?tema=${encodeURIComponent(theme.id)}&modo=manual`}
            className="flex items-center gap-4 border-b border-border py-5 transition hover:bg-surface-low"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-semibold text-foreground">Digitar no site</span>
              <span className="mt-0.5 block text-[14px] leading-[1.35] text-muted">
                Um roteiro ajuda a montar tese, repertório e argumentos antes do texto final.
              </span>
            </span>
            <Chevron />
          </Link>
          <Link
            href={`/redacao/editor?tema=${encodeURIComponent(theme.id)}&modo=foto`}
            className="flex items-center gap-4 border-b border-border py-5 transition hover:bg-surface-low"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-semibold text-foreground">Enviar foto da folha</span>
              <span className="mt-0.5 block text-[14px] leading-[1.35] text-muted">
                A IA lê sua letra e você revisa o texto antes da correção.
              </span>
            </span>
            <Chevron />
          </Link>
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/redacao"
      className="-ml-1 mb-4 inline-flex h-10 items-center gap-1.5 rounded-[14px] px-1 text-[15px] font-semibold text-foreground transition hover:text-muted"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <line x1="19" y1="12" x2="5" y2="12" />
        <polyline points="12 19 5 12 12 5" />
      </svg>
      Redação
    </Link>
  );
}
