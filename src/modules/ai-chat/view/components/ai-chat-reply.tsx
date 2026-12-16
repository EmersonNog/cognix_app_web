"use client";

import { InlineMarkdown } from "@/src/shared/view/components/inline-markdown";

const DISPLAY_MATH = /\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$/g;
const INLINE_MATH = /\\\((.+?)\\\)|(?<![\w$\\])\$(?![\s$])([^$\n]+?)(?<![\s\\])\$(?![\w$])/g;
const MATH_HINT = /[\\^_=]/;
const HEADING = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/;

type Block =
  | { kind: "text"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "math"; tex: string };

function pushTextBlocks(blocks: Block[], segment: string) {
  const paragraph: string[] = [];
  function flush() {
    while (paragraph.length > 0 && paragraph[paragraph.length - 1].trim() === "") paragraph.pop();
    if (paragraph.length > 0) blocks.push({ kind: "text", text: paragraph.join("\n") });
    paragraph.length = 0;
  }
  for (const line of segment.split("\n")) {
    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      blocks.push({ kind: "heading", text: heading[1] });
    } else if (line.trim() === "") {
      flush();
    } else {
      paragraph.push(line);
    }
  }
  flush();
}

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let cursor = 0;
  for (const match of text.matchAll(DISPLAY_MATH)) {
    const start = match.index ?? 0;
    pushTextBlocks(blocks, text.slice(cursor, start));
    const tex = (match[1] ?? match[2] ?? "").trim();
    if (tex) blocks.push({ kind: "math", tex });
    cursor = start + match[0].length;
  }
  pushTextBlocks(blocks, text.slice(cursor));
  return blocks;
}

function renderInline(source: string, keyPrefix: string) {
  const parts: Array<string | { tex: string }> = [];
  let cursor = 0;
  for (const match of source.matchAll(INLINE_MATH)) {
    const start = match.index ?? 0;
    const dollarTex = match[2];
    if (dollarTex !== undefined && !MATH_HINT.test(dollarTex)) continue;
    if (start > cursor) parts.push(source.slice(cursor, start));
    const tex = (match[1] ?? dollarTex ?? "").trim();
    if (tex) parts.push({ tex });
    cursor = start + match[0].length;
  }
  if (cursor < source.length) parts.push(source.slice(cursor));
  return parts.map((part, index) =>
    typeof part === "string" ? (
      <InlineMarkdown key={`${keyPrefix}-${index}`} text={part} />
    ) : (
      <span
        key={`${keyPrefix}-${index}`}
        className="mx-0.5 inline-block rounded-[4px] bg-surface-container px-1.5 py-0.5 font-mono text-[0.92em] text-foreground"
        title="Fórmula em LaTeX"
      >
        {part.tex}
      </span>
    ),
  );
}

/** AI reply text: paragraphs, headings, inline Markdown and math source fallback. */
export function AiChatReply({ text }: { text: string }) {
  const blocks = parseBlocks(text);
  return (
    <div className="flex flex-col gap-2">
      {blocks.map((block, index) => {
        if (block.kind === "math") {
          return (
            <div
              key={index}
              className="overflow-x-auto rounded-[10px] border border-border bg-surface-container px-3 py-2 font-mono text-[14px] text-foreground"
            >
              {block.tex}
            </div>
          );
        }
        if (block.kind === "heading") {
          return (
            <p key={index} className="font-semibold text-foreground">
              {renderInline(block.text, `h-${index}`)}
            </p>
          );
        }
        return (
          <p key={index} className="whitespace-pre-wrap">
            {renderInline(block.text, `p-${index}`)}
          </p>
        );
      })}
    </div>
  );
}
