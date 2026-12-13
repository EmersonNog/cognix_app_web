import type { ReactNode } from "react";

/**
 * `**negrito**`, `_itálico_`, `*itálico*` and `[rótulo](url)` links, as the app
 * renders question statements (cognix_inline_markdown.dart).
 *
 * - Emphasis may span lines.
 * - Math variables glued to numbers (`4_ab_²`, `100_p_`) are italic too, when
 *   the marked part has no spaces.
 * - Links show only their label.
 */
const INLINE_MARKDOWN = new RegExp(
  [
    String.raw`\[([^\]\n]+)\]\((?:https?:\/\/|www\.)[^)\s]+\)`,
    String.raw`\*\*(?!\s)([\s\S]+?)\*\*`,
    String.raw`(?<![\w*])\*(?![\s*])([^\n*]+?)(?<!\s)\*(?![\w*])`,
    String.raw`(?<![\w/])_(?![\s_])([^_]+?)(?<!\s)_(?![_/])`,
    String.raw`(?<=\w)_([^\s_]+)_`,
  ].join("|"),
  "gu",
);

/** Web addresses keep their underscores; trailing punctuation is not part of them. */
const URL_PATTERN = /(?:https?:\/\/|www\.)\S+?(?=[.,;:)_]*(?:\s|$))/gu;

/** `**a****b**` is two bold runs glued together: merge them. */
const GLUED_BOLD = /\*{4}/g;

function renderInline(source: string, keyPrefix: string): ReactNode[] {
  const text = source.replace(GLUED_BOLD, "");
  const urls = [...text.matchAll(URL_PATTERN)].map((m) => [m.index, m.index + m[0].length] as const);
  const inUrl = (index: number) => urls.some(([start, end]) => index >= start && index < end);

  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(INLINE_MARKDOWN)) {
    const start = match.index;
    const end = start + match[0].length;
    const underscoreItalic = match[4] ?? match[5];
    // A marker underscore inside a URL (`site.com/a_b_c`) is not italic.
    if (underscoreItalic !== undefined && (inUrl(start) || inUrl(end - 1))) continue;

    if (start > cursor) nodes.push(text.slice(cursor, start));
    const key = `${keyPrefix}-${start}`;
    const [, link, bold, starItalic] = match;
    if (link !== undefined) {
      nodes.push(link);
    } else if (bold !== undefined) {
      nodes.push(<strong key={key}>{renderInline(bold.trim(), key)}</strong>);
    } else {
      nodes.push(<em key={key}>{starItalic ?? underscoreItalic}</em>);
    }
    cursor = end;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

/** Text with the app's inline Markdown styled and its markers removed. */
export function InlineMarkdown({ text }: { text: string }) {
  return <>{renderInline(text, "md")}</>;
}
