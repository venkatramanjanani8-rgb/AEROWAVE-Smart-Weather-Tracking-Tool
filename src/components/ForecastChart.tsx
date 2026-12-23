import { useMemo, useState } from 'react';
import type { DailyItem, TempUnit, WindUnit } from '../types/weather';
import { convertTemp, convertWind } from '../utils/weatherUtils';

export type ChartMetric = 'temperature' | 'rainfall' | 'wind';

interface ForecastChartProps {
  daily: DailyItem[];
  tempUnit: TempUnit;
  windUnit: WindUnit;
}

export function ForecastChart({ daily, tempUnit, windUnit }: ForecastChartProps) {
  const [metric, setMetric] = useState<ChartMetric>('temperature');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 250;
  const padL = 48;
  const padR = 24;
  const padT = 26;
  const padB = 40;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const series = useMemo(() => {
    if (metric === 'temperature') {
      const highs = daily.map((d) => convertTemp(d.tempMaxC, tempUnit));
      const lows = daily.map((d) => convertTemp(d.tempMinC, tempUnit));
      const min = Math.floor(Math.min(...lows) - 2);
      const max = Math.ceil(Math.max(...highs) + 2);
      return { highs, lows, min, max, unit: `°${tempUnit}` };
    }
    if (metric === 'rainfall') {
      const vals = daily.map((d) => d.rainProbability);
      return { vals, min: 0, max: 100, unit: '%' };
    }
    const vals = daily.map((d) => convertWind(d.windSpeedMaxKmh, windUnit));
    const max = Math.max(20, Math.ceil(Math.max(...vals) * 1.25));
    return { vals, min: 0, max, unit: windUnit };
  }, [daily, metric, tempUnit, windUnit]);

  const xAt = (i: number) =>
    daily.length <= 1 ? padL + plotW / 2 : padL + (i / (daily.length - 1)) * plotW;

  const yAt = (v: number) => {
    const range = Math.max(series.max - series.min, 1);
    return padT + plotH - ((v - series.min) / range) * plotH;
  };

  const smoothPath = (pts: Array<{ x: number; y: number }>) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  };

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    (t) => series.min + (series.max - series.min) * t
  );

  const highPts =
    metric === 'temperature' && series.highs
      ? series.highs.map((v, i) => ({ x: xAt(i), y: yAt(v) }))
      : [];
  const lowPts =
    metric === 'temperature' && series.lows
      ? series.lows.map((v, i) => ({ x: xAt(i), y: yAt(v) }))
      : [];
  const valPts =
    metric !== 'temperature' && series.vals
      ? series.vals.map((v, i) => ({ x: xAt(i), y: yAt(v) }))
      : [];

  const activeDay = hoverIdx !== null ? daily[hoverIdx] : null;

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            7-Day Forecast Trend
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Hover across the chart to inspect daily metrics
          </p>
        </div>

        <div
          className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/20 p-1"
          role="tablist"
          aria-label="Forecast chart metric"
        >
          {(
            [
              { id: 'temperature', label: 'Temperature' },
              { id: 'rainfall', label: 'Rainfall' },
              { id: 'wind', label: 'Wind speed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={metric === tab.id}
              onClick={() => setMetric(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                metric === tab.id
                  ? 'bg-[var(--accent)] text-slate-950'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[520px]"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="chart-area-main" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.34" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="chart-area-low" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {yTicks.map((val, idx) => {
            const y = yAt(val);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="3 5"
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="rgba(203,213,225,0.68)"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  {Math.round(val)}
                </text>
              </g>
            );
          })}

          {/* Temperature High/Low lines */}
          {metric === 'temperature' && highPts.length > 0 && (
            <>
              <path
                d={`${smoothPath(highPts)} L ${highPts[highPts.length - 1].x} ${padT + plotH} L ${highPts[0].x} ${padT + plotH} Z`}
                fill="url(#chart-area-main)"
              />
              <path
                d={smoothPath(lowPts)}
                fill="none"
                stroke="#94a3b8"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              <path
                d={smoothPath(highPts)}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              {highPts.map((pt, i) => (
                <circle
                  key={`h-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoverIdx === i ? 6 : 4}
                  fill="var(--accent)"
                  stroke="#081424"
                  strokeWidth="2"
                />
              ))}
              {lowPts.map((pt, i) => (
                <circle
                  key={`l-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoverIdx === i ? 5 : 3}
                  fill="#cbd5e1"
                />
              ))}
            </>
          )}

          {/* Rainfall bars */}
          {metric === 'rainfall' &&
            valPts.map((pt, i) => {
              const barW = Math.min(44, plotW / daily.length - 16);
              const barH = Math.max(4, padT + plotH - pt.y);
              return (
                <g key={`b-${i}`}>
                  <rect
                    x={pt.x - barW / 2}
                    y={pt.y}
                    width={barW}
                    height={barH}
                    rx="8"
                    fill={hoverIdx === i ? '#38bdf8' : 'url(#chart-area-main)'}
                    stroke="rgba(56,189,248,0.6)"
                    strokeWidth="1"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 8}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                  >
                    {Math.round(daily[i].rainProbability)}%
                  </text>
                </g>
              );
            })}

          {/* Wind speed smooth line */}
          {metric === 'wind' && valPts.length > 0 && (
            <>
              <path
                d={`${smoothPath(valPts)} L ${valPts[valPts.length - 1].x} ${padT + plotH} L ${valPts[0].x} ${padT + plotH} Z`}
                fill="url(#chart-area-main)"
              />
              <path
                d={smoothPath(valPts)}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
              />
              {valPts.map((pt, i) => (
                <circle
                  key={`w-${i}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={hoverIdx === i ? 6 : 4}
                  fill="var(--accent)"
                  stroke="#081424"
                  strokeWidth="2"
                />
              ))}
            </>
          )}

          {/* Hover vertical guideline + invisible hit columns */}
          {daily.map((d, i) => {
            const x = xAt(i);
            const colW = plotW / Math.max(daily.length - 1, 1);
            return (
              <g key={d.dateIso}>
                {hoverIdx === i && (
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke="rgba(255,255,255,0.28)"
                    strokeDasharray="3 3"
                  />
                )}
                <text
                  x={x}
                  y={height - 14}
                  textAnchor="middle"
                  fill={hoverIdx === i ? '#f8fafc' : 'rgba(203,213,225,0.75)'}
                  fontSize="12"
                  fontWeight={hoverIdx === i ? '600' : '400'}
                >
                  {d.dayName}
                </text>
                <rect
                  x={x - colW / 2}
                  y={padT}
                  width={colW}
                  height={plotH + padB}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                  className="cursor-crosshair"
                />
              </g>
            );
          })}
        </svg>

        {activeDay && hoverIdx !== null && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/25 px-4 py-2.5 text-xs">
            <span className="font-medium text-[var(--text-primary)]">
              {activeDay.dayName} · {activeDay.shortDate} · {activeDay.condition}
            </span>
            <span className="font-mono-num text-[var(--text-secondary)]">
              High {Math.round(convertTemp(activeDay.tempMaxC, tempUnit))}°{tempUnit} · Low{' '}
              {Math.round(convertTemp(activeDay.tempMinC, tempUnit))}°{tempUnit} · Rain{' '}
              {Math.round(activeDay.rainProbability)}% · Wind{' '}
              {Math.round(convertWind(activeDay.windSpeedMaxKmh, windUnit))} {windUnit}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
