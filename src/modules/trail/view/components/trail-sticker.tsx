import type { TrailSticker } from "@/src/modules/trail/model/trail-layout";

const SKY_BLUE = "#7FD3FF";
const ORANGE = "#FFB347";
const LIME = "#C6FF00";
const PAPER = "#FFF1C9";

/** Ink outline (the theme's text color), like the app's onSurface stroke. */
const STROKE = {
  className: "stroke-foreground",
  fill: "none",
  strokeWidth: 2.5,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

/** Soft shape behind objects: light grey in light mode, dark grey in dark mode. */
const SHADOW_FILL = "fill-[#EEEFEB] dark:fill-[#2B2E31]";

/** Study-object sticker on the trail margin, drawn in a 72×72 box (trail_stickers.dart). */
export function TrailStickerView({ sticker, size = 72 }: { sticker: TrailSticker; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" aria-hidden className="shrink-0 overflow-visible">
      {/* Ground shadow */}
      <ellipse cx="36" cy="68" rx="22" ry="3.5" className={SHADOW_FILL} />
      <StickerShape sticker={sticker} />
    </svg>
  );
}

function StickerShape({ sticker }: { sticker: TrailSticker }) {
  switch (sticker) {
    case "leaf": {
      const leaf = "M12 56 C10 26 32 8 62 10 C64 40 46 60 12 56 Z";
      return (
        <>
          <path d={leaf} fill={LIME} />
          <path d={leaf} {...STROKE} />
          <line x1="14" y1="56" x2="54" y2="18" {...STROKE} />
        </>
      );
    }
    case "flask": {
      const glass = "M28 8 L44 8 L44 26 L60 56 Q62 64 54 64 L18 64 Q10 64 12 56 L28 26 Z";
      const liquid = "M17 46 L55 46 L60 56 Q62 64 54 64 L18 64 Q10 64 12 56 Z";
      return (
        <>
          <path d={glass} className={SHADOW_FILL} />
          <path d={liquid} fill={SKY_BLUE} />
          <path d={glass} {...STROKE} />
          <rect x="25" y="4" width="22" height="6" rx="3" className="fill-foreground" />
          <circle cx="30" cy="54" r="2.5" className="fill-foreground opacity-50" />
          <circle cx="41" cy="58" r="1.8" className="fill-foreground opacity-50" />
        </>
      );
    }
    case "atom":
      return (
        <>
          {[0, 60, -60].map((angle) => (
            <ellipse key={angle} cx="36" cy="34" rx="29" ry="10" transform={`rotate(${angle} 36 34)`} {...STROKE} />
          ))}
          <circle cx="36" cy="34" r="7" fill={ORANGE} />
          <circle cx="36" cy="34" r="7" {...STROKE} />
        </>
      );
    case "globe":
      return (
        <>
          <circle cx="36" cy="34" r="24" fill={SKY_BLUE} />
          <path
            d="M22 22 C30 16 38 22 34 30 C30 36 22 34 20 30 Z M40 40 C48 36 56 42 50 50 C46 54 40 50 40 40 Z"
            fill={LIME}
          />
          <circle cx="36" cy="34" r="24" {...STROKE} />
          <ellipse cx="36" cy="34" rx="11" ry="24" {...STROKE} />
          <line x1="12" y1="34" x2="60" y2="34" {...STROKE} />
        </>
      );
    case "scroll":
      return (
        <>
          <rect x="16" y="14" width="40" height="44" rx="4" fill={PAPER} />
          <rect x="16" y="14" width="40" height="44" rx="4" {...STROKE} />
          {[16, 56].map((y) => (
            <g key={y}>
              <rect x="11" y={y - 4.5} width="50" height="9" rx="4.5" fill={ORANGE} />
              <rect x="11" y={y - 4.5} width="50" height="9" rx="4.5" {...STROKE} />
            </g>
          ))}
          {[28, 36, 44].map((y) => (
            <line key={y} x1="24" y1={y} x2={y === 44 ? 40 : 48} y2={y} {...STROKE} />
          ))}
        </>
      );
    case "book": {
      const left = "M36 22 C28 16 16 16 8 20 L8 56 C16 52 28 52 36 58 Z";
      const right = "M36 22 C44 16 56 16 64 20 L64 56 C56 52 44 52 36 58 Z";
      return (
        <>
          <path d={left} fill="#FFFFFF" />
          <path d={right} fill={LIME} />
          <path d={left} {...STROKE} />
          <path d={right} {...STROKE} />
          {[30, 38].map((y) => (
            <line key={y} x1="15" y1={y} x2="29" y2={y + 1} {...STROKE} />
          ))}
        </>
      );
    }
    case "pencil":
      return (
        <g transform="translate(36 36) rotate(-45)">
          <rect x="-24" y="-7" width="36" height="14" rx="2" fill={ORANGE} />
          <rect x="-24" y="-7" width="36" height="14" rx="2" {...STROKE} />
          <path d="M12 -7 L26 0 L12 7 Z" fill={PAPER} />
          <path d="M12 -7 L26 0 L12 7 Z" {...STROKE} />
          <circle cx="23" cy="0" r="2.5" className="fill-foreground" />
          <rect x="-30" y="-7" width="7" height="14" rx="2" fill="#FF8FA3" />
          <rect x="-30" y="-7" width="7" height="14" rx="2" {...STROKE} />
        </g>
      );
    case "setSquare":
      return (
        <>
          {/* Lime ring between the outer and the inner triangle. */}
          <path d="M12 60 L12 10 L62 60 Z M21 51 L41 51 L21 31 Z" fill={LIME} fillRule="evenodd" />
          <path d="M12 60 L12 10 L62 60 Z" {...STROKE} />
          <path d="M21 51 L21 31 L41 51 Z" {...STROKE} />
          {[18, 26, 34, 42].map((y) => (
            <line key={y} x1="12" y1={y} x2="16" y2={y} {...STROKE} />
          ))}
        </>
      );
    case "compass":
      return (
        <>
          <line x1="36" y1="16" x2="18" y2="60" {...STROKE} strokeWidth={4} />
          <line x1="36" y1="16" x2="54" y2="60" {...STROKE} strokeWidth={4} />
          <circle cx="36" cy="14" r="6" fill={ORANGE} />
          <circle cx="36" cy="14" r="6" {...STROKE} />
          <line x1="24" y1="40" x2="48" y2="40" {...STROKE} />
          <circle cx="54" cy="60" r="3" fill={SKY_BLUE} />
        </>
      );
  }
}
