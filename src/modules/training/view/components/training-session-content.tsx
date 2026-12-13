"use client";

import { useState } from "react";
import { InlineMarkdown } from "@/src/shared/view/components/inline-markdown";

/** Same image detection as the app (training_session_question_card.dart). */
export function isImageUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return /\.(png|jpe?g|gif|webp|bmp)(\?|#|$)/i.test(url.pathname);
  } catch {
    return false;
  }
}

type Block = { type: "text"; value: string } | { type: "image"; url: string };

function parseBlocks(content: string): Block[] {
  const blocks: Block[] = [];
  const textBuf: string[] = [];

  const flush = () => {
    const text = textBuf.join("\n").trim();
    textBuf.length = 0;
    if (text) blocks.push({ type: "text", value: text });
  };

  for (const line of content.split(/\r?\n/)) {
    if (isImageUrl(line.trim())) {
      flush();
      blocks.push({ type: "image", url: line.trim() });
    } else {
      textBuf.push(line);
    }
  }
  flush();
  return blocks;
}

/** Statement text (Atkinson Hyperlegible Next 17/1.5) with inline question images. */
export function QuestionContent({ content, emphasis = false }: { content: string; emphasis?: boolean }) {
  const blocks = parseBlocks(content);
  return (
    <div className="grid gap-3">
      {blocks.map((b, i) =>
        b.type === "image" ? (
          <QuestionImage key={i} src={b.url} />
        ) : (
          <p
            key={i}
            className={`whitespace-pre-wrap font-[family-name:var(--font-reading)] text-[17px] leading-[1.5] text-foreground ${emphasis ? "font-semibold" : ""}`}
          >
            <InlineMarkdown text={b.value} />
          </p>
        ),
      )}
    </div>
  );
}

/**
 * Zoomable image (TrainingZoomableNetworkImage): opens full screen on click.
 * Clicks stop here so an image inside an alternative doesn't also select it.
 */
export function QuestionImage({ src, maxHeight = 320 }: { src: string; maxHeight?: number }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setExpanded(true);
        }}
        className="block w-fit max-w-full cursor-zoom-in text-left"
        aria-label="Ampliar imagem da questão"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- remote question images of unknown size */}
        <img
          src={src}
          alt="Imagem da questão"
          className="w-auto max-w-full rounded-[14px] border border-border object-contain"
          style={{ maxHeight }}
        />
        <span className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          Clique para ampliar
        </span>
      </button>
      {expanded && (
        <div
          role="dialog"
          aria-label="Imagem ampliada"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(false);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- remote question images of unknown size */}
          <img src={src} alt="Imagem ampliada" className="max-h-full max-w-full rounded-[14px] object-contain" />
        </div>
      )}
    </>
  );
}
