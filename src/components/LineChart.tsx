import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  values: Array<number | null>;
  fill?: boolean;
  dashed?: boolean;
}

export interface ChartXTick {
  index: number;
  label: string;
}

export interface ChartAnnotation {
  index: number;
  label: string;
}

export interface LineChartProps {
  series: ChartSeries[];
  labels: string[];
  xTicks: ChartXTick[];
  height?: number;
  yTickCount?: number;
  domain?: [number, number];
  formatY?: (value: number) => string;
  formatValue?: (value: number) => string;
  highlightIndex?: number | null;
  annotations?: ChartAnnotation[];
  ariaLabel: string;
  emptyMessage?: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function isFiniteNumber(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

interface PlotPoint {
  x: number;
  y: number;
  index: number;
  value: number;
}

function smoothPath(points: PlotPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  let path = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let index = 0; index < points.length - 1; index++) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

function buildDomain(
  values: number[],
  yTickCount: number,
  explicit?: [number, number],
): { min: number; max: number; ticks: number[] } {
  if (explicit) {
    const [min, max] = explicit;
    const ticks = Array.from({ length: yTickCount + 1 }, (_, index) => min + ((max - min) * index) / yTickCount);
    return { min, max, ticks };
  }
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin;
  const roughSpan = span > 0 ? span : Math.max(Math.abs(rawMax) * 0.2, 1);
  const roughStep = (roughSpan * 1.3) / Math.max(2, yTickCount);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const step =
    (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10) *
    magnitude;
  let min = Math.floor((rawMin - roughSpan * 0.06) / step) * step;
  let max = Math.ceil((rawMax + roughSpan * 0.06) / step) * step;
  if (max <= min) max = min + step;
  const ticks: number[] = [];
  const count = Math.min(12, Math.round((max - min) / step));
  for (let index = 0; index <= count; index++) {
    ticks.push(Number((min + index * step).toPrecision(12)));
  }
  max = ticks[ticks.length - 1];
  return { min, max, ticks };
}

export function LineChart({
  series,
  labels,
  xTicks,
  height = 220,
  yTickCount = 4,
  domain,
  formatY = (value) => String(Math.round(value)),
  formatValue,
  highlightIndex = null,
  annotations = [],
  ariaLabel,
  emptyMessage = 'No data available for this chart.',
}: LineChartProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const gradientPrefix = useId().replace(/:/g, '');

  useEffect(() => {
    const element = wrapperRef.current;
    if (!element) return undefined;
    const update = () => {
      const next = element.clientWidth;
      if (next > 0) setWidth(Math.round(next));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const pointCount = useMemo(
    () => Math.max(0, ...series.map((item) => item.values.length)),
    [series],
  );

  const finiteValues = useMemo(
    () => series.flatMap((item) => item.values).filter(isFiniteNumber),
    [series],
  );
  const hasData = finiteValues.length > 0 && pointCount > 0;

  const plotLeft = 10;
  const plotRight = Math.max(plotLeft + 40, width - 44);
  const plotTop = 26;
  const plotBottom = height - 26;

  const scale = useMemo(
    () => (hasData ? buildDomain(finiteValues, yTickCount, domain) : null),
    [hasData, finiteValues, yTickCount, domain],
  );

  if (!hasData || !scale) {
    return (
      <div className="line-chart line-chart--empty" ref={wrapperRef} style={{ height }}>
        <span>{emptyMessage}</span>
      </div>
    );
  }

  const xFor = (index: number) =>
    pointCount <= 1 ? (plotLeft + plotRight) / 2 : plotLeft + (index / (pointCount - 1)) * (plotRight - plotLeft);
  const yFor = (value: number) =>
    plotBottom - ((value - scale.min) / (scale.max - scale.min || 1)) * (plotBottom - plotTop);

  const prepared = series.map((item) => {
    const segments: PlotPoint[][] = [];
    let current: PlotPoint[] = [];
    item.values.forEach((value, index) => {
      if (isFiniteNumber(value)) {
        current.push({ x: xFor(index), y: yFor(value), index, value });
      } else if (current.length > 0) {
        segments.push(current);
        current = [];
      }
    });
    if (current.length > 0) segments.push(current);
    return { ...item, segments };
  });

  const activeIndex = hoverIndex ?? highlightIndex;
  const safeLabels = labels.length > 0 ? labels : Array.from({ length: pointCount }, (_, index) => String(index + 1));

  const handlePointer = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const localX = ((event.clientX - rect.left) / rect.width) * width;
    const ratio = (localX - plotLeft) / (plotRight - plotLeft);
    const nextIndex = Math.round(clamp(ratio, 0, 1) * (pointCount - 1));
    setHoverIndex(nextIndex);
  };

  const activeX = activeIndex !== null ? xFor(activeIndex) : null;
  const tooltipRows =
    hoverIndex !== null
      ? prepared
          .map((item) => ({ ...item, value: item.values[hoverIndex] }))
          .filter((item): item is typeof item & { value: number } => isFiniteNumber(item.value))
      : [];

  return (
    <div className="line-chart" ref={wrapperRef}>
      <svg
        className="line-chart__svg"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        onPointerDown={handlePointer}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' || event.buttons > 0) handlePointer(event);
        }}
        onPointerLeave={() => setHoverIndex(null)}
        onPointerCancel={() => setHoverIndex(null)}
      >
        <defs>
          {prepared.map((item) => (
            <linearGradient
              key={item.id}
              id={`${gradientPrefix}-${item.id}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0" stopColor={item.color} stopOpacity="0.4" />
              <stop offset="0.72" stopColor={item.color} stopOpacity="0.08" />
              <stop offset="1" stopColor={item.color} stopOpacity="0.01" />
            </linearGradient>
          ))}
        </defs>

        <rect x="0" y="0" width={width} height={height} fill="transparent" />

        {/* Vertical guide lines for labeled hours */}
        {xTicks.map((tick) => {
          if (tick.index < 0 || tick.index >= pointCount) return null;
          const x = xFor(tick.index);
          return (
            <line
              key={`xgrid-${tick.index}`}
              x1={x}
              y1={plotTop}
              x2={x}
              y2={plotBottom}
              stroke="rgba(255,255,255,.1)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          );
        })}

        {/* Horizontal grid + right-side axis labels */}
        {scale.ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={`ytick-${tick}`}>
              <line
                x1={plotLeft}
                y1={y}
                x2={plotRight}
                y2={y}
                stroke="rgba(255,255,255,.11)"
                strokeWidth="1"
              />
              <text
                x={width - 4}
                y={y + 4}
                textAnchor="end"
                className="line-chart__axis-label"
              >
                {formatY(tick)}
              </text>
            </g>
          );
        })}

        {/* X axis labels */}
        {xTicks.map((tick) => {
          if (tick.index < 0 || tick.index >= pointCount) return null;
          const x = xFor(tick.index);
          const anchor = tick.index === 0 ? 'start' : tick.index === pointCount - 1 ? 'end' : 'middle';
          return (
            <text
              key={`xtick-${tick.index}`}
              x={x}
              y={height - 6}
              textAnchor={anchor}
              className="line-chart__axis-label"
            >
              {tick.label}
            </text>
          );
        })}

        {/* Area fills first */}
        {prepared.map((item) =>
          item.fill
            ? item.segments.map((segment, segmentIndex) => {
                if (segment.length < 2) return null;
                const line = smoothPath(segment);
                const first = segment[0];
                const last = segment[segment.length - 1];
                const area = `${line} L${last.x.toFixed(2)} ${plotBottom} L${first.x.toFixed(2)} ${plotBottom} Z`;
                return (
                  <path
                    key={`area-${item.id}-${segmentIndex}`}
                    d={area}
                    fill={`url(#${gradientPrefix}-${item.id})`}
                  />
                );
              })
            : null,
        )}

        {/* Smooth lines */}
        {prepared.map((item) =>
          item.segments.map((segment, segmentIndex) => {
            const path = smoothPath(segment);
            return (
              <g key={`line-${item.id}-${segmentIndex}`}>
                <path
                  d={path}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={item.dashed ? '2 6' : undefined}
                />
                {segment.length === 1 && (
                  <circle cx={segment[0].x} cy={segment[0].y} r="3.5" fill={item.color} />
                )}
              </g>
            );
          }),
        )}

        {/* Persistent annotations (H/L/Now) */}
        {annotations.map((annotation) => {
          if (annotation.index < 0 || annotation.index >= pointCount) return null;
          const value = prepared[0]?.values[annotation.index];
          if (!isFiniteNumber(value)) return null;
          const x = xFor(annotation.index);
          const y = yFor(value) - 10;
          return (
            <text
              key={`${annotation.label}-${annotation.index}`}
              x={x}
              y={Math.max(13, y)}
              textAnchor="middle"
              className="line-chart__annotation"
            >
              {annotation.label}
            </text>
          );
        })}

        {/* Active guide line + dots */}
        {activeIndex !== null && activeX !== null && activeIndex >= 0 && activeIndex < pointCount && (
          <g>
            <line
              x1={activeX}
              y1={plotTop}
              x2={activeX}
              y2={plotBottom}
              stroke="rgba(255,255,255,.34)"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            {prepared.map((item) => {
              const value = item.values[activeIndex];
              if (!isFiniteNumber(value)) return null;
              return (
                <g key={`dot-${item.id}`}>
                  <circle
                    cx={activeX}
                    cy={yFor(value)}
                    r="5"
                    fill={item.color}
                    stroke="#1a1a1e"
                    strokeWidth="2.5"
                  />
                </g>
              );
            })}
          </g>
        )}
      </svg>

      {hoverIndex !== null && tooltipRows.length > 0 && activeX !== null && (
        <div
          className="chart-tooltip"
          style={{ left: `${clamp((activeX / width) * 100, 15, 85)}%` }}
          role="status"
        >
          <span className="chart-tooltip__label">{safeLabels[hoverIndex]}</span>
          <span className="chart-tooltip__values">
            {tooltipRows.map((row) => (
              <span key={row.id} className="chart-tooltip__value">
                <span className="chart-tooltip__dot" style={{ background: row.color }} />
                {formatValue ? formatValue(row.value) : formatY(row.value)}
              </span>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}
