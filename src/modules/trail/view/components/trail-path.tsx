"use client";

import type { ReactNode } from "react";
import type { TrailLayout, TrailNode, TrailNodeKind, TrailNodeState } from "@/src/modules/trail/model/trail-layout";
import type { TrailUnit } from "@/src/modules/trail/model/trail-types";
import { TrailStickerView } from "@/src/modules/trail/view/components/trail-sticker";

/** Press depth of the solid base under each oval (app's _depth). */
const DEPTH = 7;
/** Space the progress ring takes around the current node (TrailNodeButton.ringInsets). */
const RING = { left: 20, top: 16, right: 20, bottom: 12 };

function ovalSize(kind: TrailNodeKind) {
  return kind === "checkpoint" ? { width: 96, height: 70 } : { width: 74, height: 58 };
}

/** The trail canvas (TrailPathView): dividers, ovals, the current round's bubble and margin stickers. */
export function TrailPathView({ layout, onNodeTap }: { layout: TrailLayout; onNodeTap?: (node: TrailNode) => void }) {
  return (
    <div className="relative" style={{ height: layout.height }}>
      {layout.items.map((item, i) => {
        if (item.type === "sticker") {
          return (
            <div key={i} className="absolute" style={{ left: item.x - 36, top: item.y - 36 }}>
              <TrailStickerView sticker={item.sticker} />
            </div>
          );
        }
        if (item.type === "divider") {
          return (
            <div key={i} className="absolute inset-x-5" style={{ top: item.y - 14 }}>
              <UnitDivider unit={item.unit} />
            </div>
          );
        }
        const size = ovalSize(item.node.kind);
        const unit = item.node.item.type === "unit" ? item.node.item : null;
        const isCurrent = item.node.state === "current" && unit !== null;
        // The ring adds RING around the oval; anchor the oval itself on the center so neighbours never overlap.
        const ovalTop = item.y - size.height / 2;
        const buttonTop = isCurrent ? ovalTop - RING.top : ovalTop;
        return (
          <div key={i}>
            {isCurrent && unit && (
              <CurrentBubble
                unit={unit}
                round={item.node.roundIndex}
                nodeX={item.x}
                pathWidth={layout.width}
                // Anchored by its bottom edge, so a taller bubble grows upwards.
                bottom={layout.height - (buttonTop - 6)}
              />
            )}
            <div className="absolute flex w-[140px] justify-center" style={{ left: item.x - 70, top: buttonTop }}>
              <TrailNodeButton
                node={item.node}
                progress={unit && unit.total > 0 ? unit.answered / unit.total : null}
                onTap={onNodeTap ? () => onNodeTap(item.node) : undefined}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function UnitDivider({ unit }: { unit: TrailUnit }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-[1.5px] min-w-0 flex-1 bg-surface-high" />
      <span
        className={`line-clamp-2 max-w-[240px] text-center text-[15px] font-semibold leading-[1.25] ${
          unit.state === "locked" ? "text-muted" : "text-foreground"
        }`}
      >
        {unit.title}
      </span>
      <span className="h-[1.5px] min-w-0 flex-1 bg-surface-high" />
    </div>
  );
}

/** Width of the box the bubble is centered in (the app's 220). */
const BUBBLE_BOX = 220;

/**
 * Speech bubble over the current round: "Rodada N de M" / "X de Y respondidas".
 * Kept inside the path on narrow phones; the tail still points at the node.
 */
function CurrentBubble({
  unit,
  round,
  nodeX,
  pathWidth,
  bottom,
}: {
  unit: TrailUnit;
  round: number;
  nodeX: number;
  pathWidth: number;
  bottom: number;
}) {
  const left = Math.min(Math.max(nodeX - BUBBLE_BOX / 2, 4), Math.max(pathWidth - BUBBLE_BOX - 4, 4));
  return (
    <div className="absolute flex justify-center" style={{ left, width: BUBBLE_BOX, bottom }}>
      <div className="mb-2 rounded-[14px] border-[1.5px] border-surface-high bg-surface px-3.5 pb-[9px] pt-[9px] text-center dark:bg-surface-container">
        <p className="whitespace-nowrap text-[15px] font-bold leading-[1.25] text-foreground">
          Rodada {round + 1} de {Math.max(unit.rounds, 1)}
        </p>
        <p className="whitespace-nowrap text-[13px] leading-[1.3] text-muted">
          {unit.answered} de {unit.total} respondidas
        </p>
      </div>
      {/* Tail pointing at the node, same fill and border as the body. */}
      <span
        aria-hidden
        className="absolute h-3 w-3 rotate-45 border-b-[1.5px] border-r-[1.5px] border-surface-high bg-surface dark:bg-surface-container"
        style={{ left: nodeX - left - 6, bottom: 2.5 }}
      />
    </div>
  );
}

const FACE: Record<TrailNodeState, string> = {
  done: "bg-highlight text-on-highlight",
  current: "bg-foreground text-highlight dark:text-background",
  open: "bg-foreground text-highlight dark:text-background",
  locked: "bg-[#EEEFEB] text-muted dark:bg-[#2B2E31]",
};

const BASE: Record<TrailNodeState, string> = {
  done: "bg-[#93BE00] dark:bg-[#7FA300]",
  current: "bg-black dark:bg-[#9A9D98]",
  open: "bg-black dark:bg-[#9A9D98]",
  locked: "bg-[#D3D5CF] dark:bg-[#1F2224]",
};

const STATE_LABEL: Record<TrailNodeState, string> = {
  done: "concluída",
  current: "atual",
  open: "liberada",
  locked: "bloqueada",
};

/** Answer-sheet oval with a solid base, pressed down on tap (TrailNodeButton). */
function TrailNodeButton({
  node,
  progress,
  onTap,
}: {
  node: TrailNode;
  progress: number | null;
  onTap?: () => void;
}) {
  const size = ovalSize(node.kind);
  const isCheckpoint = node.kind === "checkpoint";
  const icon =
    node.state === "done" && !isCheckpoint ? <CheckIcon /> : node.kind === "round" ? <EditIcon /> : node.kind === "lastRound" ? <StarIcon /> : <TrophyIcon />;
  const label = isCheckpoint
    ? `${node.item.title}, ${STATE_LABEL[node.state]}`
    : `${node.item.title}, rodada ${node.roundIndex + 1}, ${STATE_LABEL[node.state]}`;
  const showRing = node.state === "current" && progress !== null;

  const oval = (
    <span className="relative block" style={{ width: size.width, height: size.height + DEPTH }}>
      <span className={`absolute inset-x-0 rounded-[50%] ${BASE[node.state]}`} style={{ top: DEPTH, height: size.height }} />
      <span
        className={`absolute inset-x-0 top-0 flex items-center justify-center rounded-[50%] transition-transform duration-[70ms] group-active:translate-y-[5px] ${FACE[node.state]}`}
        style={{ height: size.height }}
      >
        <span className="shrink-0" style={{ width: isCheckpoint ? 34 : 28, height: isCheckpoint ? 34 : 28 }}>
          {icon}
        </span>
      </span>
    </span>
  );

  const content = showRing ? (
    <span
      className="relative block"
      style={{
        paddingLeft: RING.left,
        paddingTop: RING.top,
        paddingRight: RING.right,
        paddingBottom: RING.bottom,
      }}
    >
      <ProgressRing
        width={size.width + RING.left + RING.right}
        height={size.height + DEPTH + RING.top + RING.bottom}
        progress={Math.min(Math.max(progress ?? 0, 0), 1)}
      />
      {oval}
    </span>
  ) : (
    oval
  );

  if (!onTap) return <span className="block">{content}</span>;
  return (
    <button type="button" aria-label={label} title={label} onClick={onTap} className="group block rounded-[50%]">
      {content}
    </button>
  );
}

/** Oval track with the unit's progress, starting at 12 o'clock (_RingPainter). */
function ProgressRing({ width, height, progress }: { width: number; height: number; progress: number }) {
  // Same rect as the app: 4 in from the left, top and right, down to the bottom edge.
  const cx = width / 2;
  const rx = (width - 8) / 2;
  const ry = (height - 4) / 2;
  const cy = 4 + ry;
  const ellipse = `M ${cx} ${cy - ry} A ${rx} ${ry} 0 1 1 ${cx} ${cy + ry} A ${rx} ${ry} 0 1 1 ${cx} ${cy - ry}`;
  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      className="pointer-events-none absolute inset-0 overflow-visible"
    >
      <path d={ellipse} fill="none" strokeWidth={7} className="stroke-surface-high" />
      {progress > 0 && (
        <path
          d={ellipse}
          fill="none"
          strokeWidth={7}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${progress * 100} 100`}
          className="stroke-highlight"
        />
      )}
    </svg>
  );
}

function MaterialIcon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor" aria-hidden className="block">
      {children}
    </svg>
  );
}

/** Icons.edit */
function EditIcon() {
  return (
    <MaterialIcon>
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
    </MaterialIcon>
  );
}

/** Icons.star */
function StarIcon() {
  return (
    <MaterialIcon>
      <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
    </MaterialIcon>
  );
}

/** Icons.emoji_events */
function TrophyIcon() {
  return (
    <MaterialIcon>
      <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
    </MaterialIcon>
  );
}

/** Icons.check */
function CheckIcon() {
  return (
    <MaterialIcon>
      <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
    </MaterialIcon>
  );
}
