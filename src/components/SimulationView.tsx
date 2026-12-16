import React, { useMemo, useState } from 'react';
import { SimulationParams } from '../types/bursa';
import { formatRMCompact, formatRMInteger } from '../utils/formatters';

interface SimulationViewProps {
  simulation: SimulationParams;
  onUpdate: (partial: Partial<SimulationParams>) => void;
  onReset: () => void;
}

type ScenarioKey = 'konservatif' | 'sederhana' | 'agresif';

function projectSeries(
  principal: number,
  monthlyDca: number,
  annualRate: number,
  years: number
): number[] {
  const series = [principal];
  let current = principal;
  for (let y = 1; y <= years; y++) {
    current =
      current * (1 + annualRate) + monthlyDca * 12 * (1 + annualRate * 0.5);
    series.push(current);
  }
  return series;
}

const X_COORDS = [48, 147, 246, 342];
const Y_TOP = 20;
const Y_BOTTOM = 155;

function buildPath(pts: { x: number; y: number }[]): string {
  return pts
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    )
    .join(' ');
}

export const SimulationView: React.FC<SimulationViewProps> = ({
  simulation,
  onUpdate,
  onReset,
}) => {
  const [focusedScenario, setFocusedScenario] =
    useState<ScenarioKey>('sederhana');
  const [hoveredYearIdx, setHoveredYearIdx] = useState<number | null>(null);

  const { principal, monthlyDca, years } = simulation;

  const computed = useMemo(() => {
    const konAll = projectSeries(principal, monthlyDca, 0.2, 3);
    const sedAll = projectSeries(principal, monthlyDca, 0.35, 3);
    const agrAll = projectSeries(principal, monthlyDca, 1.0, 3);

    const konSlice = konAll.slice(0, years + 1);
    const sedSlice = sedAll.slice(0, years + 1);
    const agrSlice = agrAll.slice(0, years + 1);

    const maxVal = Math.max(...agrSlice, principal * 1.2);
    const minVal = principal * 0.9;

    const mapPoints = (arr: number[]) =>
      arr.map((v, i) => {
        const norm = (v - minVal) / (maxVal - minVal || 1);
        const y = Y_BOTTOM - norm * (Y_BOTTOM - Y_TOP);
        return { x: X_COORDS[i], y, val: v };
      });

    const konPts = mapPoints(konSlice);
    const sedPts = mapPoints(sedSlice);
    const agrPts = mapPoints(agrSlice);

    const sedPath = buildPath(sedPts);
    const lastX = sedPts[sedPts.length - 1].x.toFixed(1);
    const firstX = sedPts[0].x.toFixed(1);
    const areaPath = `${sedPath} L ${lastX} ${Y_BOTTOM} L ${firstX} ${Y_BOTTOM} Z`;

    const activeSeries =
      focusedScenario === 'konservatif'
        ? konAll
        : focusedScenario === 'agresif'
        ? agrAll
        : sedAll;

    const inspectIdx =
      hoveredYearIdx !== null && hoveredYearIdx <= years
        ? hoveredYearIdx
        : years;
    const targetVal = activeSeries[inspectIdx];
    const totalInvested = principal + monthlyDca * 12 * inspectIdx;
    const pctGain =
      totalInvested > 0
        ? ((targetVal - totalInvested) / totalInvested) * 100
        : 0;

    return {
      konAll,
      sedAll,
      agrAll,
      konPts,
      sedPts,
      agrPts,
      konPath: buildPath(konPts),
      sedPath,
      agrPath: buildPath(agrPts),
      areaPath,
      maxVal,
      minVal,
      targetVal,
      pctGain,
      inspectIdx,
    };
  }, [principal, monthlyDca, years, focusedScenario, hoveredYearIdx]);

  const scenarioTitle =
    focusedScenario === 'konservatif'
      ? 'Conservative'
      : focusedScenario === 'agresif'
      ? 'Aggressive'
      : 'Moderate';

  const yearLabelText =
    computed.inspectIdx === 0
      ? 'Start (2026)'
      : `Year ${computed.inspectIdx} (${2026 + computed.inspectIdx})`;

  return (
    <div className="space-y-5">
      {/* Screen Title & Context Header */}
      <section className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-on-surface tracking-tight">
            2027–2029 Simulation
          </h1>
          <p className="text-xs text-on-surface-variant mt-0.5">
            Portfolio Growth &amp; Risk Simulator
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-full bg-primary-container/15 text-primary text-xs font-medium tabular-nums shrink-0">
          3 Scenarios
        </div>
      </section>

      {/* Top Desktop Grid: Chart + Parameter Sliders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Multi-Line Chart Card */}
        <section className="lg:col-span-7 bg-surface-container rounded-xl p-4 sm:p-5 border border-outline-variant/40">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[11px] font-medium text-on-surface-variant uppercase tracking-wider">
                Projected Portfolio Value
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-display text-2xl font-bold text-primary tabular-nums">
                  {formatRMInteger(computed.targetVal)}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-container/15 text-primary tabular-nums">
                  +{computed.pctGain.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-medium text-on-surface-variant block">
                {scenarioTitle} Target
              </span>
              <span className="text-xs font-medium text-on-surface tabular-nums">
                {yearLabelText}
              </span>
            </div>
          </div>

          {/* Interactive Scenario Legend Pills */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <button
              type="button"
              onClick={() => setFocusedScenario('konservatif')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                focusedScenario === 'konservatif'
                  ? 'bg-secondary/20 border border-secondary/50 text-secondary'
                  : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
              <span>Conservative (20%)</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusedScenario('sederhana')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                focusedScenario === 'sederhana'
                  ? 'bg-primary-container/15 border border-primary/30 text-primary'
                  : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
              <span>Moderate (35%)</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusedScenario('agresif')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                focusedScenario === 'agresif'
                  ? 'bg-tertiary/20 border border-tertiary/40 text-tertiary'
                  : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
              <span>Aggressive (100%)</span>
            </button>
          </div>

          {/* SVG Multi-Line Chart */}
          <div className="relative w-full h-56 mt-2">
            <svg
              className="w-full h-full overflow-visible"
              viewBox="0 0 360 190"
              preserveAspectRatio="none"
              role="img"
              aria-label="Projected portfolio growth chart from 2027 to 2029"
            >
              <defs>
                <linearGradient
                  id="emeraldAreaGrad"
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              <g
                stroke="#3c4a42"
                strokeDasharray="3 3"
                strokeOpacity="0.35"
                strokeWidth="1"
              >
                <line x1="42" x2="346" y1="20" y2="20" />
                <line x1="42" x2="346" y1="65" y2="65" />
                <line x1="42" x2="346" y1="110" y2="110" />
                <line x1="42" x2="346" y1="155" y2="155" />
              </g>

              {/* Y-Axis Labels */}
              <g className="fill-on-surface-variant text-[10px] tabular-nums">
                <text textAnchor="end" x="36" y="24">
                  {formatRMCompact(computed.maxVal)}
                </text>
                <text textAnchor="end" x="36" y="69">
                  {formatRMCompact(
                    computed.minVal + (computed.maxVal - computed.minVal) * 0.66
                  )}
                </text>
                <text textAnchor="end" x="36" y="114">
                  {formatRMCompact(
                    computed.minVal + (computed.maxVal - computed.minVal) * 0.33
                  )}
                </text>
                <text textAnchor="end" x="36" y="159">
                  {formatRMCompact(principal)}
                </text>
              </g>

              {/* X-Axis Labels */}
              <g className="fill-on-surface-variant text-[10px] tabular-nums">
                <text textAnchor="middle" x="48" y="178">
                  Start
                </text>
                <text textAnchor="middle" x="147" y="178">
                  2027 (Y1)
                </text>
                <text textAnchor="middle" x="246" y="178">
                  2028 (Y2)
                </text>
                <text textAnchor="middle" x="342" y="178">
                  2029 (Y3)
                </text>
              </g>

              {/* Area under Moderate */}
              <path d={computed.areaPath} fill="url(#emeraldAreaGrad)" />

              {/* Scenario Lines */}
              <path
                d={computed.konPath}
                fill="none"
                stroke="#ffb95f"
                strokeDasharray="5 4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
              <path
                d={computed.agrPath}
                fill="none"
                stroke="#ffb3ad"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
              <path
                d={computed.sedPath}
                fill="none"
                stroke="#10b981"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
              />

              {/* Data Points + Interactive Hover Columns */}
              {computed.konPts.map((pt, idx) => (
                <circle
                  key={`kon-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="3.5"
                  fill="#ffb95f"
                  stroke="#0b1326"
                  strokeWidth="2"
                />
              ))}
              {computed.agrPts.map((pt, idx) => (
                <circle
                  key={`agr-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="3.5"
                  fill="#ffb3ad"
                  stroke="#0b1326"
                  strokeWidth="2"
                />
              ))}
              {computed.sedPts.map((pt, idx) => (
                <circle
                  key={`sed-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="4.5"
                  fill="#10b981"
                  stroke="#0b1326"
                  strokeWidth="2"
                />
              ))}

              {/* Invisible hover/click hit targets per year column */}
              {computed.sedPts.map((pt, idx) => (
                <rect
                  key={`hit-${idx}`}
                  x={pt.x - 22}
                  y={10}
                  width={44}
                  height={155}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredYearIdx(idx)}
                  onMouseLeave={() => setHoveredYearIdx(null)}
                  onClick={() =>
                    setHoveredYearIdx((prev) => (prev === idx ? null : idx))
                  }
                />
              ))}
            </svg>
          </div>
        </section>

        {/* Interactive Sliders */}
        <section className="lg:col-span-5 bg-surface-container rounded-xl p-4 sm:p-5 border border-outline-variant/40 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-on-surface">
                Simulation Parameters
              </h2>
              <button
                type="button"
                onClick={onReset}
                className="text-xs font-medium text-primary hover:text-primary-fixed active:scale-95 transition-all"
              >
                Reset
              </button>
            </div>

            {/* Slider 1: Initial Capital */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="slider-modal"
                  className="text-sm text-on-surface-variant"
                >
                  Initial Capital
                </label>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMInteger(principal)}
                </span>
              </div>
              <input
                id="slider-modal"
                type="range"
                min="10000"
                max="200000"
                step="5000"
                value={principal}
                onChange={(e) => onUpdate({ principal: Number(e.target.value) })}
                className="w-full bursa-slider"
              />
              <div className="flex justify-between text-[11px] text-on-surface-variant/70 tabular-nums">
                <span>RM 10k</span>
                <span>RM 200k</span>
              </div>
            </div>

            {/* Slider 2: Monthly Contribution */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="slider-dca"
                  className="text-sm text-on-surface-variant"
                >
                  Monthly Contribution
                </label>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMInteger(monthlyDca)}
                </span>
              </div>
              <input
                id="slider-dca"
                type="range"
                min="0"
                max="5000"
                step="100"
                value={monthlyDca}
                onChange={(e) =>
                  onUpdate({ monthlyDca: Number(e.target.value) })
                }
                className="w-full bursa-slider"
              />
              <div className="flex justify-between text-[11px] text-on-surface-variant/70 tabular-nums">
                <span>RM 0</span>
                <span>RM 5,000/mo</span>
              </div>
            </div>

            {/* Slider 3: Duration */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="slider-tempoh"
                  className="text-sm text-on-surface-variant"
                >
                  Duration
                </label>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {years} {years === 1 ? 'Year' : 'Years'} ({2026 + years})
                </span>
              </div>
              <input
                id="slider-tempoh"
                type="range"
                min="1"
                max="3"
                step="1"
                value={years}
                onChange={(e) =>
                  onUpdate({ years: Number(e.target.value) as 1 | 2 | 3 })
                }
                className="w-full bursa-slider"
              />
              <div className="flex justify-between text-[11px] text-on-surface-variant/70 tabular-nums">
                <span>1 Year</span>
                <span>2 Years</span>
                <span>3 Years</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-outline-variant/25 flex items-center justify-between text-xs text-on-surface-variant tabular-nums">
            <span>Total Capital Invested ({years} yr)</span>
            <span className="font-semibold text-on-surface">
              {formatRMInteger(principal + monthlyDca * 12 * years)}
            </span>
          </div>
        </section>
      </div>

      {/* Summary Comparison Cards */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-on-surface">
            Projection Summary
          </h2>
          <span className="text-[11px] font-medium text-on-surface-variant">
            Projected Value (RM)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Conservative Card */}
          <div
            onClick={() => setFocusedScenario('konservatif')}
            className={`cursor-pointer bg-surface-container rounded-xl p-4 border transition-colors ${
              focusedScenario === 'konservatif'
                ? 'border-secondary/60'
                : 'border-outline-variant/40 hover:border-outline-variant'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                <span className="text-sm font-semibold text-on-surface">
                  Conservative
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-surface-container-high text-secondary tabular-nums">
                  20%/yr
                </span>
              </div>
              <span className="text-[11px] text-on-surface-variant">
                Low Risk
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-outline-variant/30">
              <div>
                <span className="text-[11px] text-on-surface-variant block">
                  Year 1 (2027)
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMCompact(computed.konAll[1])}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-on-surface-variant block">
                  Year 2 (2028)
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMCompact(computed.konAll[2])}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-on-surface-variant block">
                  Year 3 (2029)
                </span>
                <span className="text-sm font-semibold text-secondary tabular-nums">
                  {formatRMCompact(computed.konAll[3])}
                </span>
              </div>
            </div>
          </div>

          {/* Moderate Card (Highlighted in Emerald) */}
          <div
            onClick={() => setFocusedScenario('sederhana')}
            className={`cursor-pointer bg-primary-container/15 rounded-xl p-4 border transition-colors ${
              focusedScenario === 'sederhana'
                ? 'border-primary/60'
                : 'border-primary/35 hover:border-primary/50'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                <span className="text-sm font-semibold text-on-surface">
                  Moderate
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-semibold tabular-nums">
                  35%/yr
                </span>
              </div>
              <span className="text-[11px] text-primary font-semibold">
                Recommended
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-primary/25">
              <div>
                <span className="text-[11px] text-on-surface-variant block">
                  Year 1 (2027)
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMCompact(computed.sedAll[1])}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-on-surface-variant block">
                  Year 2 (2028)
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMCompact(computed.sedAll[2])}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-on-surface-variant block">
                  Year 3 (2029)
                </span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatRMCompact(computed.sedAll[3])}
                </span>
              </div>
            </div>
          </div>

          {/* Aggressive Card */}
          <div
            onClick={() => setFocusedScenario('agresif')}
            className={`cursor-pointer bg-surface-container rounded-xl p-4 border transition-colors ${
              focusedScenario === 'agresif'
                ? 'border-tertiary/60'
                : 'border-outline-variant/40 hover:border-outline-variant'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                <span className="text-sm font-semibold text-on-surface">
                  Aggressive
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-surface-container-high text-tertiary tabular-nums">
                  100%/yr
                </span>
              </div>
              <span className="text-[11px] text-on-surface-variant">
                High Risk
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-outline-variant/30">
              <div>
                <span className="text-[11px] text-on-surface-variant block">
                  Year 1 (2027)
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMCompact(computed.agrAll[1])}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-on-surface-variant block">
                  Year 2 (2028)
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMCompact(computed.agrAll[2])}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-on-surface-variant block">
                  Year 3 (2029)
                </span>
                <span className="text-sm font-semibold text-tertiary tabular-nums">
                  {formatRMCompact(computed.agrAll[3])}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
