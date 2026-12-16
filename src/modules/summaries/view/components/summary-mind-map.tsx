"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { summaryRootTitle, type SummaryData } from "@/src/modules/summaries/model/summary-types";

const COLUMN_GAP = 96;
const NODE_GAP = 18;
const NODE_WIDTH = 224;
const NODE_HEIGHT = 56;
const CANVAS_PADDING = 48;

interface PositionedNode {
  id: string;
  title: string;
  depth: number;
  x: number;
  y: number;
  isRoot: boolean;
  category: string;
}

interface Graph {
  nodes: PositionedNode[];
  edges: Array<{ from: PositionedNode; to: PositionedNode }>;
  width: number;
  height: number;
}

/**
 * Left-to-right tree: root on the left, the summary nodes in the middle and
 * each key point on the right. Positions are plain geometry so the map can be
 * panned and zoomed like the app's `reactive_mind_map` panel.
 */
function buildGraph(summary: SummaryData, subject: string): Graph {
  const rootTitle = summaryRootTitle(summary, subject);
  const leafCount = summary.nodes.reduce((total, node) => total + Math.max(node.items.length, 1), 0);
  const rowHeight = NODE_HEIGHT + NODE_GAP;
  const totalHeight = Math.max(leafCount, 1) * rowHeight;
  const root: PositionedNode = {
    id: "root",
    title: rootTitle,
    depth: 0,
    x: CANVAS_PADDING,
    y: CANVAS_PADDING + Math.max(0, totalHeight / 2 - NODE_HEIGHT / 2),
    isRoot: true,
    category: rootTitle,
  };

  const nodes: PositionedNode[] = [root];
  const edges: Graph["edges"] = [];
  const col1X = CANVAS_PADDING + NODE_WIDTH + COLUMN_GAP;
  const col2X = col1X + NODE_WIDTH + COLUMN_GAP;
  let row = 0;

  for (const [nodeIndex, summaryNode] of summary.nodes.entries()) {
    const items = summaryNode.items;
    const firstRow = row;
    const lastRow = row + Math.max(items.length, 1) - 1;
    const categoryNode: PositionedNode = {
      id: `node-${nodeIndex}`,
      title: summaryNode.title,
      depth: 1,
      x: col1X,
      y: CANVAS_PADDING + ((firstRow + lastRow) / 2) * rowHeight,
      isRoot: false,
      category: summaryNode.title,
    };
    nodes.push(categoryNode);
    edges.push({ from: root, to: categoryNode });

    if (items.length === 0) {
      row += 1;
      continue;
    }
    for (const [itemIndex, item] of items.entries()) {
      const leaf: PositionedNode = {
        id: `node-${nodeIndex}-item-${itemIndex}`,
        title: item,
        depth: 2,
        x: col2X,
        y: CANVAS_PADDING + row * rowHeight,
        isRoot: false,
        category: summaryNode.title,
      };
      nodes.push(leaf);
      edges.push({ from: categoryNode, to: leaf });
      row += 1;
    }
  }

  const width = col2X + NODE_WIDTH + CANVAS_PADDING;
  const height = Math.max(totalHeight, NODE_HEIGHT) + CANVAS_PADDING * 2;
  return { nodes, edges, width, height };
}

function connectionPath(from: PositionedNode, to: PositionedNode): string {
  const startX = from.x + NODE_WIDTH;
  const startY = from.y + NODE_HEIGHT / 2;
  const endX = to.x;
  const endY = to.y + NODE_HEIGHT / 2;
  const midX = startX + (endX - startX) / 2;
  return `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
}

export function SummaryMindMap({ summary, subject }: { summary: SummaryData; subject: string }) {
  const graph = useMemo(() => buildGraph(summary, subject), [summary, subject]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null);
  const [selected, setSelected] = useState<PositionedNode | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const clampScale = useCallback((value: number) => Math.min(2.4, Math.max(0.55, value)), []);

  const fit = useCallback(() => {
    const element = containerRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const nextScale = clampScale(Math.min(rect.width / graph.width, rect.height / graph.height, 1));
    setScale(nextScale);
    setOffset({
      x: Math.max(0, (rect.width - graph.width * nextScale) / 2),
      y: Math.max(0, (rect.height - graph.height * nextScale) / 2),
    });
  }, [clampScale, graph.height, graph.width]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => fit());
    return () => window.cancelAnimationFrame(frame);
  }, [fit, summary.title, subject]);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("[data-map-node]")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    setOffset({
      x: current.originX + (event.clientX - current.startX),
      y: current.originY + (event.clientY - current.startY),
    });
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  }

  function zoomBy(factor: number) {
    setScale((current) => clampScale(current * factor));
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-muted">Arraste o mapa para explorar. Use os botões ou Ctrl + scroll para aproximar.</p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => zoomBy(1 / 1.15)}
            aria-label="Diminuir zoom"
            title="Diminuir zoom"
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-border text-[18px] text-foreground transition hover:bg-surface-low"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1.15)}
            aria-label="Aumentar zoom"
            title="Aumentar zoom"
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-border text-[18px] text-foreground transition hover:bg-surface-low"
          >
            +
          </button>
          <button
            type="button"
            onClick={fit}
            className="h-9 rounded-[10px] border border-border px-3 text-[13px] font-semibold text-foreground transition hover:bg-surface-low"
          >
            Ajustar à tela
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={(event) => {
          if (!event.ctrlKey && !event.metaKey && !event.altKey) return;
          event.preventDefault();
          zoomBy(event.deltaY < 0 ? 1.08 : 1 / 1.08);
        }}
        className="relative h-[520px] min-h-[420px] w-full cursor-grab touch-none overflow-hidden rounded-[18px] border border-border bg-surface-low active:cursor-grabbing xl:h-[620px]"
      >
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: graph.width,
            height: graph.height,
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
        >
          <svg
            width={graph.width}
            height={graph.height}
            className="pointer-events-none absolute inset-0 overflow-visible"
            aria-hidden
          >
            {graph.edges.map(({ from, to }, index) => {
              const active = hovered === to.id || selected?.id === to.id || selected?.id === from.id;
              return (
                <path
                  key={index}
                  d={connectionPath(from, to)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={active ? 2 : 1.4}
                  className={active ? "text-foreground" : "text-muted/50"}
                />
              );
            })}
          </svg>

          {graph.nodes.map((node) => {
            const isSelected = selected?.id === node.id || hovered === node.id;
            const tone =
              node.depth === 2
                ? "bg-surface text-foreground"
                : node.isRoot
                  ? "bg-foreground text-background"
                  : "bg-surface-container text-foreground";
            return (
              <button
                key={node.id}
                type="button"
                data-map-node
                onClick={() => setSelected((current) => (current?.id === node.id ? null : node))}
                onMouseEnter={() => setHovered(node.id)}
                onMouseLeave={() => setHovered((current) => (current === node.id ? null : current))}
                title={node.title}
                className={`absolute flex items-center justify-center rounded-[14px] px-3 py-2 text-center text-[13px] font-semibold leading-[1.25] transition ${tone} ${
                  isSelected ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface-low" : "border border-border"
                }`}
                style={{ left: node.x, top: node.y, width: NODE_WIDTH, minHeight: NODE_HEIGHT }}
              >
                <span className="line-clamp-3">{node.title}</span>
              </button>
            );
          })}
        </div>

        {selected && (
          <div className="absolute bottom-3 left-3 right-3 rounded-[14px] border border-border bg-background/95 px-4 py-3 shadow-sm sm:max-w-md">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">
                  {selected.depth === 0 ? "Tema central" : selected.depth === 1 ? "Tópico" : selected.category}
                </p>
                <p className="mt-0.5 text-[15px] font-semibold leading-[1.3] text-foreground">{selected.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Fechar detalhe"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-foreground transition hover:bg-surface-low"
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
