import { useMemo, useState } from 'react';
import * as d3 from 'd3';
import type { ProjectTrendMetric, ProjectTrendPoint } from '../data/portfolioData';

interface ProjectTrendChartProps {
  metric: ProjectTrendMetric;
  projectId: string;
  compact?: boolean;
}

export default function ProjectTrendChart({
  metric,
  projectId,
  compact = true,
}: ProjectTrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const width = compact ? 220 : 480;
  const height = compact ? 94 : 156;
  const padLeft = compact ? 10 : 18;
  const padRight = compact ? 10 : 18;
  const padTop = compact ? 12 : 16;
  const padBottom = compact ? 20 : 26;

  const { linePath, areaPath, coords, gridYs } = useMemo(() => {
    const pts = metric.points;
    const xScale = d3
      .scaleLinear()
      .domain([0, Math.max(1, pts.length - 1)])
      .range([padLeft, width - padRight]);

    const yScale = d3
      .scaleLinear()
      .domain([0, 100])
      .range([height - padBottom, padTop]);

    const lineGenerator = d3
      .line<ProjectTrendPoint>()
      .x((_, index) => xScale(index))
      .y((point) => yScale(point.value))
      .curve(d3.curveMonotoneX);

    const areaGenerator = d3
      .area<ProjectTrendPoint>()
      .x((_, index) => xScale(index))
      .y0(height - padBottom)
      .y1((point) => yScale(point.value))
      .curve(d3.curveMonotoneX);

    const computedCoords = pts.map((point, index) => ({
      x: xScale(index),
      y: yScale(point.value),
      stage: point.stage,
      value: point.value,
    }));

    return {
      linePath: lineGenerator(pts) ?? '',
      areaPath: areaGenerator(pts) ?? '',
      coords: computedCoords,
      gridYs: [25, 50, 75].map((tick) => yScale(tick)),
    };
  }, [metric.points, width, height, padLeft, padRight, padTop, padBottom]);

  const gradientId = `trend-grad-${projectId}-${compact ? 'card' : 'modal'}`;
  const activePoint =
    hoveredIndex !== null ? coords[hoveredIndex] : coords[coords.length - 1];
  const activeIndex = hoveredIndex !== null ? hoveredIndex : coords.length - 1;

  return (
    <div
      className={`border border-[#292929] bg-[#080808] ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      }`}
    >
      {/* Chart Header */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[#999999]">
            {metric.label}
          </p>
          {!compact && (
            <p className="mt-0.5 text-xs text-[#999999]/80">{metric.subtitle}</p>
          )}
        </div>
        <span className="shrink-0 font-display text-lg font-bold tabular-nums text-[#D7192D]">
          {hoveredIndex !== null
            ? `${activePoint.value}`
            : metric.delta}
        </span>
      </div>

      {/* D3 SVG Line Chart */}
      <div className="mt-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full overflow-visible"
          role="img"
          aria-label={`${metric.label}: ${metric.delta} across ${metric.points
            .map((p) => `${p.stage} ${p.value}`)
            .join(', ')}`}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D7192D" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#D7192D" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {gridYs.map((gy, idx) => (
            <line
              key={idx}
              x1={padLeft}
              x2={width - padRight}
              y1={gy}
              y2={gy}
              stroke="#292929"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
          ))}

          {/* Baseline */}
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={height - padBottom}
            y2={height - padBottom}
            stroke="#292929"
            strokeWidth={1}
          />

          {/* Vertical Active Guide */}
          <line
            x1={activePoint.x}
            x2={activePoint.x}
            y1={padTop}
            y2={height - padBottom}
            stroke="#D7192D"
            strokeOpacity={0.35}
            strokeWidth={1}
          />

          {/* Area Under Line */}
          <path d={areaPath} fill={`url(#${gradientId})`} />

          {/* Trend Line */}
          <path
            d={linePath}
            fill="none"
            stroke="#D7192D"
            strokeWidth={compact ? 1.85 : 2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Nodes & Stage Labels */}
          {coords.map((pt, idx) => {
            const isActive = idx === activeIndex;
            return (
              <g
                key={pt.stage}
                onMouseEnter={() => setHoveredIndex(idx)}
                className="cursor-crosshair"
              >
                {/* Invisible wider hit zone */}
                <rect
                  x={pt.x - (compact ? 16 : 28)}
                  y={padTop - 4}
                  width={compact ? 32 : 56}
                  height={height - padTop + 4}
                  fill="transparent"
                />

                {isActive && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={compact ? 5.5 : 7}
                    fill="#D7192D"
                    fillOpacity={0.22}
                  />
                )}

                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? (compact ? 3.2 : 4.2) : compact ? 2.2 : 3}
                  fill={isActive ? '#D7192D' : '#080808'}
                  stroke="#D7192D"
                  strokeWidth={1.5}
                />

                <text
                  x={pt.x}
                  y={height - 4}
                  textAnchor="middle"
                  fill={isActive ? '#F5F5F5' : '#999999'}
                  fontSize={compact ? 8.5 : 10}
                  fontWeight={isActive ? 600 : 400}
                  style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                >
                  {pt.stage}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Sub-caption readout */}
      <div className="mt-1.5 flex items-center justify-between border-t border-[#292929] pt-1.5 text-[10px] text-[#999999]">
        <span className="truncate">
          {hoveredIndex !== null
            ? `Stage: ${activePoint.stage}`
            : metric.subtitle}
        </span>
        <span className="shrink-0 tabular-nums text-[#F5F5F5]/80">
          {activePoint.value} {metric.unit}
        </span>
      </div>
    </div>
  );
}
