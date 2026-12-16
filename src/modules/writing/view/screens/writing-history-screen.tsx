"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import {
  fetchWritingSubmissionDetail,
  fetchWritingSubmissions,
} from "@/src/modules/writing/model/writing-api";
import {
  formatShortDateTime,
  writingWordCount,
  type WritingFeedback,
  type WritingSubmissionDetail,
  type WritingSubmissionSummary,
  type WritingSubmissionVersion,
  type WritingTheme,
} from "@/src/modules/writing/model/writing-types";
import {
  Button,
  ButtonLink,
  LoadingBlock,
  MessageBox,
  PageTitle,
  SectionTitle,
  TextAction,
} from "@/src/shared/view/components/cognix-ui";

/** Web twin of `WritingHistoryScreen`: every analysed essay, newest first. */
export function WritingHistoryScreen() {
  const [items, setItems] = useState<WritingSubmissionSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchWritingSubmissions({ limit: 5, offset: 0 })
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setTotal(data.total);
        setHasMore(data.hasMore);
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
  }, [reloadKey]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const data = await fetchWritingSubmissions({ limit: 5, offset: items.length });
      setItems((current) => [...current, ...data.items]);
      setTotal(data.total);
      setHasMore(data.hasMore);
    } catch {
      // Keep the loaded list; the retry button remains available.
    } finally {
      setLoadingMore(false);
    }
  }

  const subtitle = loading
    ? "Carregando..."
    : total === 0
      ? "As redações corrigidas aparecem aqui."
      : `${total} ${total === 1 ? "redação corrigida" : "redações corrigidas"}`;

  return (
    <div>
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
      <PageTitle title="Suas redações" subtitle={subtitle} />

      {loading && <LoadingBlock />}

      {!loading && locked && (
        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <p className="text-[17px] font-semibold text-foreground">Correção de redação</p>
          <p className="mt-1 text-[15px] leading-[1.45] text-muted">
            O histórico de correções fica disponível com um plano ativo.
          </p>
          <ButtonLink href="/assinatura" size="md" className="mt-4">Ver planos</ButtonLink>
        </div>
      )}

      {!loading && !locked && failed && (
        <div className="grid gap-3">
          <MessageBox type="error">Não deu para carregar suas redações agora.</MessageBox>
          <div>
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
      )}

      {!loading && !locked && !failed && items.length === 0 && (
        <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
          <p className="text-[17px] font-semibold text-foreground">Nenhuma redação ainda</p>
          <p className="mt-1 text-[15px] leading-[1.45] text-muted">
            Quando você pedir a primeira correção, ela fica guardada aqui com todas as versões.
          </p>
          <ButtonLink href="/redacao" size="md" className="mt-4">Escolher um tema</ButtonLink>
        </div>
      )}

      {!loading && !locked && !failed && items.length > 0 && (
        <div className="border-t border-border">
          {items.map((item) => (
            <HistoryRow key={item.id} item={item} />
          ))}
          {hasMore && (
            <div className="pt-5">
              <Button variant="outline" size="md" loading={loadingMore} onClick={() => void loadMore()}>
                Mostrar mais redações
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function HistoryRow({ item }: { item: WritingSubmissionSummary }) {
  const meta = [
    item.theme.category.trim(),
    `versão ${item.currentVersion}`,
    formatShortDateTime(item.lastAnalyzedAt),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/redacao/historico/${item.id}`}
      className="flex items-start gap-4 border-b border-border py-4 transition hover:bg-surface-low"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-muted">{meta}</span>
        <span className="mt-1 line-clamp-2 block text-[17px] font-semibold leading-[1.25] text-foreground">
          {item.theme.title}
        </span>
        {item.latestSummary.trim() && (
          <span className="mt-1 line-clamp-2 block text-[14px] leading-[1.35] text-muted">
            {item.latestSummary}
          </span>
        )}
      </span>
      {item.latestScore != null && (
        <span className="shrink-0 text-[22px] font-bold tabular-nums text-foreground">{item.latestScore}</span>
      )}
    </Link>
  );
}

/** Web twin of `WritingHistoryDetailScreen`: versions of one essay. */
export function WritingSubmissionScreen({ submissionId }: { submissionId: number }) {
  const [detail, setDetail] = useState<WritingSubmissionDetail | null>(null);
  const [versions, setVersions] = useState<WritingSubmissionVersion[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedVersion, setSelectedVersion] = useState<WritingSubmissionVersion | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchWritingSubmissionDetail(submissionId, { versionsLimit: 5, versionsOffset: 0 })
      .then((result) => {
        if (cancelled) return;
        setDetail(result);
        setVersions(result.versions);
        setHasMore(result.versionsHasMore || result.versions.length < result.versionsTotal);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [submissionId, reloadKey]);

  async function loadMore() {
    if (!detail || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchWritingSubmissionDetail(submissionId, {
        versionsLimit: 5,
        versionsOffset: versions.length,
      });
      setDetail(next);
      setVersions((current) => [...current, ...next.versions]);
      setHasMore(next.versionsHasMore || versions.length + next.versions.length < next.versionsTotal);
    } catch {
      // Keep current versions.
    } finally {
      setLoadingMore(false);
    }
  }

  if (selectedVersion && detail) {
    return (
      <WritingVersionScreen
        theme={detail.theme}
        version={selectedVersion}
        onBack={() => setSelectedVersion(null)}
      />
    );
  }

  return (
    <div>
      <Link
        href="/redacao/historico"
        className="-ml-1 mb-4 inline-flex h-10 items-center gap-1.5 rounded-[14px] px-1 text-[15px] font-semibold text-foreground transition hover:text-muted"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        Suas redações
      </Link>
      <PageTitle title="Versões" subtitle={detail?.theme.title} />

      {loading && <LoadingBlock />}

      {!loading && failed && (
        <div className="grid gap-3">
          <MessageBox type="error">Não deu para abrir esta redação.</MessageBox>
          <div>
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
      )}

      {!loading && !failed && detail && (
        <div className="max-w-3xl">
          <SectionTitle
            title="Histórico"
            count={`${detail.versionsTotal} ${detail.versionsTotal === 1 ? "versão" : "versões"}`}
            subtitle="Abra uma versão para ver a correção ou reescrever a partir dela."
          />
          <div className="border-t border-border">
            {versions.map((version) => (
              <VersionRow
                key={version.id}
                theme={detail.theme}
                version={version}
                isLatest={version.versionNumber === detail.currentVersion}
                onOpen={() => setSelectedVersion(version)}
              />
            ))}
          </div>
          {hasMore && (
            <div className="pt-5">
              <Button variant="outline" size="md" loading={loadingMore} onClick={() => void loadMore()}>
                Mostrar mais versões
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function VersionRow({
  theme,
  version,
  isLatest,
  onOpen,
}: {
  theme: WritingTheme;
  version: WritingSubmissionVersion;
  isLatest: boolean;
  onOpen: () => void;
}) {
  const words = writingWordCount(version.finalText);
  const met = version.checklist.filter((item) => item.completed).length;
  const meta = [
    formatShortDateTime(version.analyzedAt),
    `${words} palavras`,
    version.checklist.length > 0 ? `${met}/${version.checklist.length} no checklist` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full flex-col border-b border-border py-4 text-left transition hover:bg-surface-low"
    >
      <span className="flex items-baseline gap-3">
        <span className="min-w-0 flex-1 text-[17px] font-semibold text-foreground">
          {isLatest ? `Versão ${version.versionNumber} · atual` : `Versão ${version.versionNumber}`}
        </span>
        <span className="text-[22px] font-bold tabular-nums text-foreground">{version.estimatedScore}</span>
      </span>
      <span className="mt-1 block text-[13px] text-muted">{meta}</span>
      {version.summary.trim() && (
        <span className="mt-1.5 line-clamp-2 block text-[14px] leading-[1.35] text-muted">{version.summary}</span>
      )}
      <span className="mt-2 block text-[14px] font-semibold text-foreground underline-offset-4">
        {theme.category.trim() || theme.title}
      </span>
    </button>
  );
}

function WritingVersionScreen({
  theme,
  version,
  onBack,
}: {
  theme: WritingTheme;
  version: WritingSubmissionVersion;
  onBack: () => void;
}) {
  const feedback: WritingFeedback = {
    estimatedScore: version.estimatedScore,
    summary: version.summary,
    competencies: version.competencies,
    rewriteSuggestions: version.rewriteSuggestions,
    checklist: version.checklist,
    submissionId: null,
    versionId: version.id,
    versionNumber: version.versionNumber,
  };
  const met = feedback.checklist.filter((item) => item.completed).length;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-[12px] px-2 text-[14px] font-semibold text-foreground transition hover:bg-surface-low"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Versões
        </button>
        <Link
          href={`/redacao/editor?tema=${encodeURIComponent(theme.id)}&modo=manual&versao=${version.id}`}
          className="inline-flex h-9 items-center rounded-[12px] px-2 text-[14px] font-semibold text-foreground underline-offset-4 hover:bg-surface-low hover:underline"
        >
          Reescrever a partir desta versão
        </Link>
      </div>
      <PageTitle title="Correção" subtitle={theme.title} />

      <div className="max-w-3xl">
        <div className="flex items-end gap-2">
          <p className="text-[56px] font-bold leading-none tabular-nums text-foreground">{feedback.estimatedScore}</p>
          <p className="pb-1 text-[17px] text-muted">de 1000</p>
        </div>
        <p className="mt-1 text-[14px] text-muted">Nota estimada · versão {version.versionNumber}</p>
        {feedback.summary.trim() && (
          <p className="mt-4 font-[family-name:var(--font-reading)] text-[16px] leading-[1.5] text-foreground">
            {feedback.summary}
          </p>
        )}

        {feedback.competencies.length > 0 && (
          <>
            <div className="my-6 border-t border-border" />
            <SectionTitle title="Competências" subtitle="Nota estimada de 0 a 200 em cada uma." />
            <div className="border-t border-border">
              {feedback.competencies.map((competency) => (
                <div key={competency.title} className="flex items-start gap-4 border-b border-border py-3.5 last:border-b-0">
                  <span className="w-14 text-[22px] font-bold tabular-nums text-foreground">{competency.score}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold text-foreground">{competency.title}</span>
                    <span className="mt-1 block font-[family-name:var(--font-reading)] text-[15px] leading-[1.45] text-muted">
                      {competency.comment}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {feedback.checklist.length > 0 && (
          <>
            <div className="my-6 border-t border-border" />
            <SectionTitle title="Checklist" count={`${met} de ${feedback.checklist.length}`} />
            <div className="border-t border-border">
              {feedback.checklist.map((item) => (
                <div key={item.label} className="flex items-start gap-3.5 border-b border-border py-3 last:border-b-0">
                  <span className="mt-0.5 text-[16px]" aria-hidden>{item.completed ? "✓" : "○"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold text-foreground">{item.label}</span>
                    <span className="mt-0.5 block text-[14px] leading-[1.35] text-muted">{item.helper}</span>
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {feedback.rewriteSuggestions.length > 0 && (
          <>
            <div className="my-6 border-t border-border" />
            <SectionTitle title="Para reescrever" subtitle="Trechos para melhorar na próxima versão." />
            <div className="border-t border-border">
              {feedback.rewriteSuggestions.map((suggestion, index) => (
                <div key={index} className="border-b border-border py-4 last:border-b-0">
                  <p className="text-[13px] text-muted">{suggestion.section}</p>
                  <p className="mt-1 text-[16px] font-semibold leading-[1.3] text-foreground">{suggestion.issue}</p>
                  <p className="mt-1.5 font-[family-name:var(--font-reading)] text-[15px] leading-[1.45] text-muted">
                    {suggestion.suggestion}
                  </p>
                  {suggestion.example.trim() && (
                    <p className="mt-3 rounded-[14px] border border-border bg-surface px-3.5 py-3 font-[family-name:var(--font-reading)] text-[15px] italic leading-[1.5] text-foreground">
                      {suggestion.example}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
