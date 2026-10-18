import React, { useMemo, useRef, useState } from 'react';

import { Change } from './Change';
import { Emphasis } from './Emphasis';
import { useRevealPhase } from './Reveal';

import { useDrawReveal } from '../../hooks/useDrawReveal';
import { useElementSize } from '../../hooks/useElementSize';
import { usePrinting } from '../../hooks/usePrinting';

import { FORCED_COLORS, Y_LABEL_GAP, chartHeight, lineGeometry, token } from '../../lib/chart';
import { formatCount, formatDayDate } from '../../lib/format';

import { PRINT_CHART_WIDTH } from '../../constants/config';

import type { SeriesPoint } from '../../lib/series';

/** Plot height (px) a filling chart prints at, since a printed panel has no height of its own to fill. */
const PRINT_FILL_HEIGHT = 250;

interface LineChartProps {
  /** The daily series, oldest first; must not be empty. */
  points: SeriesPoint[];
  /** The value at the release before the first point, when the series is a window of a longer one, so its first change still reads. */
  previous?: number;
  /** Desktop plot height (px), shortened on narrow widths, or `fill` to cover its positioned parent on screen. */
  height: number | 'fill';
  /** The least vertical padding, in series units, above and below the line. */
  minPad: number;
  /** Accessible one-line summary of the series. */
  ariaLabel: string;
}

/**
 * A daily line chart with weekend bands, a fitted value axis, and a readout that follows the pointer.
 * @param props - The series and the value before it, desktop plot height (or `fill`), vertical padding, and an accessible summary
 * @returns The chart, sized to its container, or drawn at `PRINT_CHART_WIDTH` and fitted to it while printing
 */
export const LineChart: React.FC<LineChartProps> = ({ points, previous, height, minPad, ariaLabel }) => {
  const [ref, { width: measured, height: filled }] = useElementSize<HTMLDivElement>();
  const printing = usePrinting();
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  // The hovered index stays with the series it was read from, so a new series (a range switch) renders unhovered.
  const [hover, setHover] = useState<{ points: SeriesPoint[]; index: number } | null>(null);
  useDrawReveal(pathRef, useRevealPhase());

  const last = points.length - 1;
  // A hover never prints, so paper reads the latest release.
  const hovered = !printing && hover?.points === points ? hover.index : null;
  const active = hovered ?? last;
  const fill = height === 'fill';
  // While printing, the drawing is sized for paper and the box keeps its screen size, so nothing on screen reflows.
  const width = printing ? PRINT_CHART_WIDTH : measured;
  const plotHeight = fill ? (printing ? PRINT_FILL_HEIGHT : filled) : chartHeight(width, height);
  const geometry = useMemo(() => {
    if (width <= 0 || plotHeight <= 0 || points.length === 0) return null;
    return lineGeometry(points, width, plotHeight, minPad);
  }, [points, width, plotHeight, minPad]);

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>): void => {
    if (!geometry || !svgRef.current) return;
    const px = event.clientX - svgRef.current.getBoundingClientRect().left;
    const span = geometry.plotRight - geometry.plotLeft;
    const index = Math.round(((px - geometry.plotLeft) / span) * last);
    setHover(Number.isFinite(index) && index >= 0 && index <= last ? { points, index } : null);
  };
  const handlePointerLeave = (): void => setHover(null);

  const activePoint = points[active];
  const prior = active > 0 ? points[active - 1].value : previous;

  // Inline-size containment keeps the svg's explicit pixel width from becoming the container's
  // minimum, so the chart can always shrink with the viewport. A filling chart covers its parent on screen. On paper
  // the svg takes its card's width and its viewBox scales the drawing to match.
  return (
    <div
      ref={ref}
      className={`w-full [contain:inline-size] print:relative print:!h-auto ${fill ? 'absolute inset-0' : 'relative'}`}
      style={fill ? undefined : { height: chartHeight(measured, height) }}
    >
      {geometry && (
        <svg
          ref={svgRef}
          width={width}
          height={plotHeight}
          viewBox={`0 0 ${width} ${plotHeight}`}
          role="img"
          aria-label={ariaLabel}
          className="block touch-pan-y touch-pinch-zoom overflow-visible print:h-auto print:w-full"
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          {geometry.weekends.map((band) => (
            <rect key={band.x} x={band.x} y={geometry.plotTop} width={band.width} height={geometry.plotBottom - geometry.plotTop} fill={token('--weekend')} className={FORCED_COLORS.weekend} />
          ))}
          {geometry.yTicks.map((tick) => (
            <g key={tick}>
              <line x1={geometry.plotLeft} x2={geometry.plotRight} y1={geometry.y(tick)} y2={geometry.y(tick)} stroke={token('--line')} shapeRendering="crispEdges" className={FORCED_COLORS.rule} />
              <text x={geometry.plotLeft - Y_LABEL_GAP} y={geometry.y(tick) + 4} textAnchor="end" fill={token('--ink-3')} className={`text-[11.5px] ${FORCED_COLORS.fill}`}>
                {formatCount(tick)}
              </text>
            </g>
          ))}
          <path ref={pathRef} d={geometry.path} fill="none" stroke={token('--ink')} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" className={FORCED_COLORS.stroke} />
          {geometry.xTicks.map((tick) => (
            <text key={tick.index} x={geometry.x(tick.index)} y={plotHeight - 6} textAnchor={tick.anchor} fill={token('--ink-3')} className={`text-[11.5px] ${FORCED_COLORS.fill}`}>
              {tick.label}
            </text>
          ))}
          <circle cx={geometry.x(last)} cy={geometry.y(points[last].value)} r={4} fill={token('--ink')} className={FORCED_COLORS.fill} />
          {hovered !== null && (
            <g>
              <line x1={geometry.x(active)} x2={geometry.x(active)} y1={geometry.plotTop} y2={geometry.plotBottom} stroke={token('--ink')} strokeOpacity={0.35} className={FORCED_COLORS.stroke} />
              <circle cx={geometry.x(active)} cy={geometry.y(activePoint.value)} r={4} fill={token('--paper')} stroke={token('--ink')} strokeWidth={1.5} className={`${FORCED_COLORS.paper} ${FORCED_COLORS.stroke}`} />
            </g>
          )}
        </svg>
      )}
      {geometry && (
        <div className="pointer-events-none absolute -top-1.5 flex gap-3 whitespace-nowrap text-[12.5px] text-ink-2" style={{ left: geometry.plotLeft }}>
          <span>{formatDayDate(activePoint.date)}</span>
          <Emphasis>{formatCount(activePoint.value)}</Emphasis>
          {prior !== undefined && <Change delta={activePoint.value - prior} />}
        </div>
      )}
    </div>
  );
};
