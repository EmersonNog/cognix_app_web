"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { formatPercent } from "@/src/modules/performance/model/analytics-format";
import { cx, TONE_BG, type Tone } from "@/src/modules/performance/view/components/performance-parts";

const TONE_STROKE: Record<Tone, string> = {
  success: "stroke-success",
  warning: "stroke-[#B7791F] dark:stroke-[#FFC857]",
  danger: "stroke-danger",
  guided: "stroke-[#2F5BD3] dark:stroke-[#7AA7FF]",
  chart: "stroke-[#5B9CF2] dark:stroke-[#7FB2FF]",
  track: "stroke-surface-high",
};

const CHART_FILL = "fill-[#5B9CF2] dark:fill-[#7FB2FF]";

/** Width of the element in CSS pixels, kept up to date while it resizes. */
function useElementWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => setWidth(entries[0]?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

const DONUT_SIZE = 132;
const DONUT_STROKE = DONUT_SIZE * 0.12;

/** Ring split into `segments`, starting at 12 o'clock, with `center` inside (the app's _Donut). */
export function Donut({
  segments,
  center,
  label,
}: {
  segments: { value: number; tone: Tone }[];
  center: ReactNode;
  label: string;
}) {
  const c = DONUT_SIZE / 2;
  const r = (DONUT_SIZE - DONUT_STROKE) / 2;
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  // Small gaps between slices, only when there is more than one.
  const visible = segments.filter((segment) => segment.value > 0).length;
  const gap = visible > 1 ? 0.04 : 0;
  const point = (angle: number) => `${c + r * Math.cos(angle)} ${c + r * Math.sin(angle)}`;

  const arcs: { d: string | null; tone: Tone }[] = [];
  let start = -Math.PI / 2;
  if (total > 0) {
    for (const { value, tone } of segments) {
      if (value <= 0) continue;
      const sweep = (value / total) * Math.PI * 2;
      const from = start + gap / 2;
      const length = Math.max(sweep - gap, 0.001);
      // A full ring can't be one SVG arc: draw it as a circle.
      const d =
        length >= Math.PI * 2 - 1e-6
          ? null
          : `M ${point(from)} A ${r} ${r} 0 ${length > Math.PI ? 1 : 0} 1 ${point(from + length)}`;
      arcs.push({ d, tone });
      start += sweep;
    }
  }

  return (
    <div role="img" aria-label={label} className="relative h-[132px] w-[132px] shrink-0">
      <svg width={DONUT_SIZE} height={DONUT_SIZE} viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`} aria-hidden className="block">
        <circle cx={c} cy={c} r={r} fill="none" strokeWidth={DONUT_STROKE} className="stroke-surface-high" />
        {arcs.map((arc, i) =>
          arc.d ? (
            <path key={i} d={arc.d} fill="none" strokeWidth={DONUT_STROKE} className={TONE_STROKE[arc.tone]} />
          ) : (
            <circle key={i} cx={c} cy={c} r={r} fill="none" strokeWidth={DONUT_STROKE} className={TONE_STROKE[arc.tone]} />
          ),
        )}
      </svg>
      <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        {center}
      </div>
    </div>
  );
}

const CHART_HEIGHT = 220;
const AXIS_WIDTH = 38;
const PLOT_TOP = 24;
const PLOT_BOTTOM = CHART_HEIGHT - 22;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;
const TICKS = [0, 25, 50, 75, 100];

/**
 * Percent line chart (the app's _PercentLineChart): 0–100% axis, one point
 * per label, null values skipped. Tapping (or hovering, or the arrow keys)
 * highlights a point and shows its line of `details` under the chart.
 */
export function PercentLineChart({
  values,
  labels,
  details,
  label,
}: {
  values: (number | null)[];
  labels: string[];
  details: string[];
  label: string;
}) {
  const { ref, width } = useElementWidth();
  const [picked, setPicked] = useState<number | null>(null);
  const count = labels.length;
  const hasValue = (index: number) => index >= 0 && index < count && values[index] != null;
  const selected = picked != null && hasValue(picked) ? picked : null;
  const plotWidth = Math.max(width - AXIS_WIDTH, 0);
  const step = count > 0 ? plotWidth / count : 0;
  const xAt = (index: number) => AXIS_WIDTH + step * (index + 0.5);

  function indexAt(event: PointerEvent<HTMLDivElement>) {
    if (count === 0 || step === 0) return null;
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const index = Math.min(Math.max(Math.floor((x - AXIS_WIDTH) / step), 0), count - 1);
    return hasValue(index) ? index : null;
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") return;
    const index = indexAt(event);
    if (index != null) setPicked(selected === index ? null : index);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const index = indexAt(event);
    if (index != null) setPicked(index);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      setPicked(null);
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    let index = selected ?? (direction < 0 ? count : -1);
    do index += direction;
    while (index >= 0 && index < count && !hasValue(index));
    if (hasValue(index)) setPicked(index);
  }

  // Many points (30 days, long histories): label about six of them,
  // counted back from the newest, plus the selected one.
  const labelEvery = count <= 8 ? 1 : Math.ceil(count / 6);
  const axisLabels = labels.flatMap((text, i) => {
    const isSelected = i === selected;
    if (!isSelected && (count - 1 - i) % labelEvery !== 0) return [];
    if (!isSelected && selected != null && Math.abs(i - selected) < labelEvery) return [];
    return [{ i, text, isSelected }];
  });

  const points = values.slice(0, count).flatMap((value, i) =>
    value == null ? [] : [{ i, value, x: xAt(i), y: PLOT_BOTTOM - (PLOT_HEIGHT * Math.min(Math.max(value, 0), 100)) / 100 }],
  );
  const radius = count > 14 ? 2.2 : 3;
  const selectedPoint = points.find((point) => point.i === selected);

  return (
    <div>
      <div
        ref={ref}
        role="img"
        aria-label={label}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={(event) => event.pointerType === "mouse" && setPicked(null)}
        onKeyDown={onKeyDown}
        className="h-[220px] w-full touch-pan-y select-none rounded-[4px]"
      >
        {width > 0 && (
          <svg width={width} height={CHART_HEIGHT} viewBox={`0 0 ${width} ${CHART_HEIGHT}`} aria-hidden className="block overflow-visible">
            {TICKS.map((tick) => {
              const y = PLOT_BOTTOM - (PLOT_HEIGHT * tick) / 100;
              return (
                <g key={tick}>
                  <line x1={AXIS_WIDTH} x2={width} y1={y} y2={y} strokeWidth={1} className="stroke-surface-high" />
                  <text x={AXIS_WIDTH - 6} y={y} dy="0.35em" textAnchor="end" fontSize={11} className="fill-muted">
                    {tick}%
                  </text>
                </g>
              );
            })}
            {axisLabels.map(({ i, text, isSelected }) => (
              <text
                key={i}
                x={xAt(i)}
                y={PLOT_BOTTOM + 16}
                textAnchor="middle"
                fontSize={11}
                fontWeight={isSelected ? 600 : 400}
                className={isSelected ? "fill-foreground" : "fill-muted"}
              >
                {text}
              </text>
            ))}
            {/* Points rise from the baseline when the chart first shows. */}
            <g
              className="transition-[scale] duration-[600ms] ease-[cubic-bezier(0.33,1,0.68,1)] starting:scale-y-0 motion-reduce:transition-none"
              style={{ transformOrigin: `0px ${PLOT_BOTTOM}px` }}
            >
              {points.length > 1 && (
                <polyline
                  points={points.map((point) => `${point.x},${point.y}`).join(" ")}
                  fill="none"
                  strokeWidth={1.6}
                  strokeLinejoin="round"
                  className={TONE_STROKE.chart}
                />
              )}
              {points.map((point) => (
                <circle key={point.i} cx={point.x} cy={point.y} r={point.i === selected ? 5 : radius} className={CHART_FILL} />
              ))}
            </g>
            {selectedPoint && (
              <g>
                <circle cx={selectedPoint.x} cy={selectedPoint.y} r={2} className="fill-surface-low" />
                <text
                  x={selectedPoint.x}
                  y={selectedPoint.y - 10}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  className="fill-foreground"
                >
                  {formatPercent(selectedPoint.value)}
                </text>
              </g>
            )}
          </svg>
        )}
      </div>
      <div aria-live="polite">
        {selectedPoint && selected != null && selected < details.length && (
          <div className="mt-2.5 flex items-center gap-2 rounded-[10px] bg-surface-container px-3 py-[9px]">
            <span aria-hidden className={cx("h-[9px] w-[9px] shrink-0 rounded-full", TONE_BG.chart)} />
            <span className="min-w-0 flex-1 text-[13px] font-semibold text-foreground">{details[selected]}</span>
            <span className="shrink-0 text-[14px] font-bold tabular-nums text-foreground">
              {formatPercent(selectedPoint.value)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

const BAR_LABEL_WIDTH = 104;
/** Label column, its 8px gap and room for the count after the longest bar. */
const BAR_RESERVED = BAR_LABEL_WIDTH + 8 + 28;

/**
 * Horizontal bars with a label column on the left and a 0…max axis with
 * vertical gridlines underneath (the app's _HorizontalBarChart).
 */
export function HorizontalBarChart({ rows, maxValue }: { rows: { label: string; value: number }[]; maxValue: number }) {
  // Axis end rounded up to a multiple of 4 so the four steps are whole.
  const axisMax = Math.max(4, Math.ceil(maxValue / 4) * 4);
  const ticks = [0, 1, 2, 3, 4].map((i) => Math.floor((axisMax * i) / 4));
  const at = (fraction: number) => `calc(${BAR_LABEL_WIDTH + 8}px + (100% - ${BAR_RESERVED}px) * ${fraction})`;

  return (
    <div>
      <div className="relative">
        {ticks.map((tick) => (
          <span
            key={tick}
            aria-hidden
            className="absolute inset-y-0 w-px bg-surface-high"
            style={{ left: at(tick / axisMax) }}
          />
        ))}
        <ul className="relative">
          {rows.map((row) => (
            <li key={row.label} className="mb-3 flex items-center">
              <span className="w-[104px] shrink-0 truncate text-right text-[12px] text-muted">{row.label}</span>
              <span
                aria-hidden
                className={cx(
                  "ml-2 h-7 shrink-0 origin-left rounded-[3px] transition-[width,scale] duration-[650ms] ease-out starting:scale-x-0 motion-reduce:transition-none",
                  TONE_BG.chart,
                )}
                style={{ width: `max(2px, calc((100% - ${BAR_RESERVED}px) * ${row.value / axisMax}))` }}
              />
              <span className="ml-1.5 text-[12px] font-bold tabular-nums text-foreground">{row.value}</span>
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden className="relative h-4">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute top-0 w-6 -translate-x-1/2 text-center text-[11px] text-muted"
            style={{ left: at(tick / axisMax) }}
          >
            {tick}
          </span>
        ))}
      </div>
    </div>
  );
}
