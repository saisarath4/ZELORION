import { useState } from 'react';
import { REGIONAL_REVENUE, REVENUE_SERIES_12M } from '../../data/mockData';
import { formatCurrency } from '../../utils/formatters';

type PeriodRange = '6M' | '12M';

export function RevenueChart() {
  const [range, setRange] = useState<PeriodRange>('12M');
  const [showExpenses, setShowExpenses] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const points = range === '6M' ? REVENUE_SERIES_12M.slice(6) : REVENUE_SERIES_12M;
  const maxVal = Math.max(...points.map((p) => Math.max(p.actual, p.target))) * 1.12;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  const chartWidth = 680;
  const chartHeight = 230;
  const padLeft = 48;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 28;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const getX = (idx: number) =>
    points.length === 1 ? padLeft + innerW / 2 : padLeft + (idx / (points.length - 1)) * innerW;
  const getY = (val: number) => padTop + innerH - (val / maxVal) * innerH;

  const actualLinePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(p.actual).toFixed(1)}`)
    .join(' ');

  const actualAreaPath = `${actualLinePath} L ${getX(points.length - 1).toFixed(1)} ${(
    padTop + innerH
  ).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const targetLinePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(p.target).toFixed(1)}`)
    .join(' ');

  const expenseLinePath = points
    .map(
      (p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(p.expenses).toFixed(1)}`
    )
    .join(' ');

  const gridLevels = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-xl p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Consolidated Revenue & Operating Margin
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Hover any period to inspect actual revenue against target and operating cost
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowExpenses((prev) => !prev)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                showExpenses
                  ? 'border-[#D4A853]/50 bg-[#D4A853]/10 text-[#E5C17B]'
                  : 'border-white/10 bg-transparent text-zinc-400 hover:text-white'
              }`}
            >
              {showExpenses ? 'OpEx Visible' : 'Show OpEx'}
            </button>

            <div
              className="inline-flex items-center p-0.5 bg-[#18181E] border border-white/[0.08] rounded-md"
              role="group"
              aria-label="Chart period"
            >
              {(['6M', '12M'] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => {
                    setRange(period);
                    setHoveredIdx(null);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    range === period ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Active Point Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-white/[0.06]">
          <div>
            <p className="text-xs text-zinc-500">Period ({activePoint.month} 2026)</p>
            <p className="font-mono text-base font-semibold text-white tabular-nums mt-0.5">
              {formatCurrency(activePoint.actual, true)}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Plan Target</p>
            <p className="font-mono text-base font-semibold text-zinc-300 tabular-nums mt-0.5">
              {formatCurrency(activePoint.target, true)}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Operating Expenses</p>
            <p className="font-mono text-base font-semibold text-zinc-400 tabular-nums mt-0.5">
              {formatCurrency(activePoint.expenses, true)}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Net Margin</p>
            <p className="font-mono text-base font-semibold text-emerald-400 tabular-nums mt-0.5">
              {(((activePoint.actual - activePoint.expenses) / activePoint.actual) * 100).toFixed(
                1
              )}
              %
            </p>
          </div>
        </div>

        {/* SVG Chart */}
        <div className="mt-4 w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Consolidated monthly revenue chart"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="zelorionRevFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D4A853" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#D4A853" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines & Y-Axis Labels */}
            {gridLevels.map((level) => {
              const val = maxVal * level;
              const y = getY(val);
              return (
                <g key={level}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="#71717A"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val === 0 ? '$0' : `$${(val / 1_000_000).toFixed(1)}M`}
                  </text>
                </g>
              );
            })}

            {/* Area Fill */}
            <path d={actualAreaPath} fill="url(#zelorionRevFill)" />

            {/* Target Dashed Line */}
            <path
              d={targetLinePath}
              fill="none"
              stroke="#71717A"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />

            {/* OpEx Line */}
            {showExpenses ? (
              <path d={expenseLinePath} fill="none" stroke="#52525B" strokeWidth="1.75" />
            ) : null}

            {/* Actual Revenue Line */}
            <path d={actualLinePath} fill="none" stroke="#D4A853" strokeWidth="2.25" />

            {/* Interactive Hover Vertical Guide & Points */}
            {points.map((p, idx) => {
              const cx = getX(idx);
              const cy = getY(p.actual);
              const isHovered = hoveredIdx === idx;
              const colWidth = innerW / points.length;

              return (
                <g key={p.month}>
                  {isHovered ? (
                    <line
                      x1={cx}
                      y1={padTop}
                      x2={cx}
                      y2={padTop + innerH}
                      stroke="rgba(212,168,83,0.35)"
                      strokeWidth="1"
                    />
                  ) : null}

                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 4.5 : 2.5}
                    fill={isHovered ? '#FFFFFF' : '#D4A853'}
                    stroke="#09090B"
                    strokeWidth="1.5"
                  />

                  <text
                    x={cx}
                    y={chartHeight - 6}
                    textAnchor="middle"
                    fill={isHovered ? '#FAFAFA' : '#71717A'}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {p.month}
                  </text>

                  {/* Invisible Hit Target for smooth hovering */}
                  <rect
                    x={cx - colWidth / 2}
                    y={padTop}
                    width={colWidth}
                    height={innerH + padBottom}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Chart Legend */}
        <div className="mt-2 flex flex-wrap items-center gap-6 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#D4A853] inline-block" aria-hidden="true" />
            <span>Actual Revenue</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              className="w-3 h-0.5 border-t border-dashed border-zinc-500 inline-block"
              aria-hidden="true"
            />
            <span>Plan Target</span>
          </span>
          {showExpenses ? (
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-zinc-600 inline-block" aria-hidden="true" />
              <span>Operating Expenses</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Regional Revenue Distribution */}
      <div className="mt-6 pt-5 border-t border-white/[0.07]">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-medium text-zinc-300">Annualized Revenue by Region</p>
          <p className="font-mono text-xs text-zinc-500 tabular-nums">Total $22.36M</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {REGIONAL_REVENUE.map((item) => (
            <div key={item.region} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300">{item.region}</span>
                <span className="font-mono text-zinc-400 tabular-nums">{item.share}%</span>
              </div>
              <div className="h-1.5 bg-[#1B1B22] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4A853] rounded-full"
                  style={{ width: `${item.share}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-zinc-500">{formatCurrency(item.revenue, true)}</span>
                <span className="text-emerald-400">{item.growth}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
