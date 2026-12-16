"use client";

import Link from "next/link";
import { useWritingThemes } from "@/src/modules/writing/controller/use-writing-themes";
import { writingThemeMeta, type WritingTheme } from "@/src/modules/writing/model/writing-types";
import {
  Button,
  ButtonLink,
  Chevron,
  ChoiceChips,
  CoverCard,
  LockIcon,
  Notice,
  Section,
  SectionTitle,
  TextAction,
  inputClass,
} from "@/src/shared/view/components/cognix-ui";

/** Web twin of `WritingThemeScreen`: cover, history shortcut, monthly theme and searchable list. */
export function WritingThemesScreen() {
  const themes = useWritingThemes();
  const { data, loading, failed, locked } = themes;
  const monthly = data?.monthlyTheme ?? null;

  return (
    <div>
      <CoverCard
        src="/covers/redacao.jpg"
        title="Redação"
        caption="Escreva e receba a correção por competência"
        className="h-[200px] rounded-[20px]! sm:h-[240px] xl:h-[260px]"
        titleSize={30}
        position="center"
      />

      <div className="mt-8 grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_420px] 2xl:gap-10">
        <div className="min-w-0">
          <Link
            href={locked ? "/assinatura" : "/redacao/historico"}
            className="flex w-full items-center gap-4 rounded-[16px] px-2 py-3.5 transition hover:bg-surface-low"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-highlight text-on-highlight" aria-hidden>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-semibold text-foreground">Suas redações</span>
              <span className="mt-0.5 block text-[14px] text-muted">Correções e versões anteriores</span>
            </span>
            {locked ? <LockIcon size={20} /> : <Chevron />}
          </Link>

          {locked && (
            <div className="mt-4 rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
              <p className="text-[17px] font-semibold text-foreground">Correção de redação</p>
              <p className="mt-1 text-[15px] leading-[1.45] text-muted">
                Escreva sobre estes temas e receba a nota por competência com um plano ativo.
              </p>
              <ButtonLink href="/assinatura" size="md" className="mt-4">
                Ver planos
              </ButtonLink>
            </div>
          )}

          {monthly && !loading && !failed && (
            <>
              <Section className="mt-4">
                <SectionTitle title="Tema do mês" />
                <ThemeSummary theme={monthly} />
                <div className="mt-5 max-w-xs">
                  <ButtonLink
                    href={locked ? "/assinatura" : `/redacao/tema?id=${encodeURIComponent(monthly.id)}`}
                    block
                    size="lg"
                  >
                    {locked ? "Ver planos" : "Escrever sobre este tema"}
                  </ButtonLink>
                </div>
              </Section>
            </>
          )}

          <Section className="mt-2">
            <SectionTitle
              title={themes.activeSearch ? "Resultados" : "Temas"}
              count={
                !data || data.total === 0
                  ? undefined
                  : data.items.length >= data.total
                    ? String(data.total)
                    : `${data.items.length} de ${data.total}`
              }
            />

            <div className="relative mb-4 max-w-xl">
              <svg
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                aria-label="Buscar tema"
                placeholder="Buscar tema"
                value={themes.searchInput}
                onChange={(event) => themes.setSearchInput(event.target.value)}
                className={`${inputClass} pl-11`}
              />
            </div>

            {data && data.categories.length > 0 && (
              <ChoiceChips
                ariaLabel="Categorias de tema"
                options={[
                  { value: "__all__", label: "Todos" },
                  ...data.categories.map((category) => ({ value: category, label: category })),
                ]}
                value={themes.category ?? "__all__"}
                onChange={(value) => themes.setCategory(value === "__all__" ? null : value)}
              />
            )}

            <div className="mt-4">
              {loading && <ThemesSkeleton />}

              {!loading && failed && (
                <Notice
                  title="Não deu para carregar os temas"
                  body="Confira a internet e tente de novo."
                  action={<TextAction onClick={() => void themes.reload()}>Tentar de novo</TextAction>}
                />
              )}

              {!loading && !failed && locked && (
                <Notice
                  title="Temas bloqueados"
                  body="A correção de redação fica disponível com um plano ativo."
                  action={<ButtonLink href="/assinatura" size="md">Ver planos</ButtonLink>}
                />
              )}

              {!loading && !failed && !locked && data && data.items.length === 0 && (
                <Notice
                  title="Nenhum tema encontrado"
                  body={
                    themes.activeSearch.length === 0 && themes.category === null
                      ? "Ainda não há temas cadastrados."
                      : "Tente outra palavra ou outra categoria."
                  }
                />
              )}

              {!loading && !failed && !locked && data && data.items.length > 0 && (
                <>
                  <div className="border-t border-border">
                    {data.items.map((theme) => (
                      <ThemeRow key={theme.id} theme={theme} />
                    ))}
                  </div>
                  {data.hasMore && (
                    <div className="mt-5">
                      <Button
                        variant="outline"
                        size="md"
                        loading={themes.loadingMore}
                        onClick={() => void themes.loadMore()}
                      >
                        Mostrar mais temas
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </Section>
        </div>

        <aside className="grid min-w-0 gap-5 xl:sticky xl:top-8">
          <div className="rounded-[20px] border border-border bg-surface-low p-5 sm:p-6">
            <h2 className="text-[20px] font-semibold text-foreground">Como funciona</h2>
            <ol className="mt-3 grid list-decimal gap-2 pl-5 text-[14px] leading-[1.45] text-muted">
              <li>Escolha um tema.</li>
              <li>Digite ou envie uma foto da folha.</li>
              <li>Receba nota estimada, competências e sugestões de reescrita.</li>
            </ol>
            <p className="mt-4 text-[13px] text-muted">
              A nota é uma estimativa por competência e não substitui a correção oficial da banca.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ThemesSkeleton() {
  return (
    <div role="status" aria-label="Carregando temas">
      <span className="sr-only">Carregando temas…</span>
      <div className="mb-4 flex flex-wrap gap-2" aria-hidden>
        {[64, 86, 74, 96, 82].map((width, index) => (
          <span
            key={index}
            className="h-11 animate-pulse rounded-[14px] bg-surface-container"
            style={{ width }}
          />
        ))}
      </div>
      <div className="border-t border-border" aria-hidden>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="border-b border-border px-1 py-4 last:border-b-0">
            <div className="h-3 w-24 animate-pulse rounded-full bg-surface-high" />
            <div className="mt-2 h-5 w-4/5 animate-pulse rounded-full bg-surface-high" />
            <div className="mt-2 h-3.5 w-full animate-pulse rounded-full bg-surface-container" />
            <div className="mt-1.5 h-3.5 w-2/3 animate-pulse rounded-full bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ThemeSummary({ theme }: { theme: WritingTheme }) {
  return (
    <div>
      <p className="text-[14px] text-muted">{writingThemeMeta(theme)}</p>
      <h3 className="mt-1.5 text-[20px] font-semibold leading-[1.25] text-foreground">{theme.title}</h3>
      {theme.description.trim() && (
        <p className="mt-2 font-[family-name:var(--font-reading)] text-[15px] leading-[1.45] text-muted">
          {theme.description}
        </p>
      )}
      {theme.keywords.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {theme.keywords.map((keyword) => (
            <span
              key={keyword}
              className="rounded-full border border-border px-2.5 py-0.5 text-[12.5px] text-muted"
            >
              {keyword}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ThemeRow({ theme }: { theme: WritingTheme }) {
  return (
    <Link
      href={`/redacao/tema?id=${encodeURIComponent(theme.id)}`}
      className="flex w-full items-center gap-4 border-b border-border px-1 py-4 transition last:border-b-0 hover:bg-surface-low"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] text-muted">{writingThemeMeta(theme)}</span>
        <span className="mt-1 block text-[17px] font-semibold leading-[1.25] text-foreground">
          {theme.title}
        </span>
        {theme.description.trim() && (
          <span className="mt-1 line-clamp-2 block text-[14px] leading-[1.35] text-muted">
            {theme.description}
          </span>
        )}
      </span>
      <Chevron />
    </Link>
  );
}
