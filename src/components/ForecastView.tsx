import type { TempUnit, WeatherBundle, WindUnit } from '../types/weather';
import { formatTemp, formatWind } from '../utils/weatherUtils';
import { ForecastChart } from './ForecastChart';
import { WeatherIcon } from './WeatherIcon';

interface ForecastViewProps {
  bundle: WeatherBundle;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  animationsEnabled: boolean;
}

export function ForecastView({
  bundle,
  tempUnit,
  windUnit,
  animationsEnabled,
}: ForecastViewProps) {
  const { daily, history, location } = bundle;
  const minAll = Math.min(...daily.map((d) => d.tempMinC));
  const maxAll = Math.max(...daily.map((d) => d.tempMaxC));
  const span = Math.max(maxAll - minAll, 1);

  return (
    <div className="view-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            7-Day Forecast
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Outlook and historical baseline for {location.name}, {location.country}
          </p>
        </div>
        <span className="text-xs text-[var(--text-muted)]">{bundle.dataSourceLabel}</span>
      </div>

      {/* Interactive Chart */}
      <ForecastChart daily={daily} tempUnit={tempUnit} windUnit={windUnit} />

      {/* Daily Rows */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <h2 className="mb-4 font-display text-lg font-semibold text-[var(--text-primary)]">
          Daily Breakdown
        </h2>
        <div className="divide-y divide-white/10">
          {daily.map((day) => {
            const leftPct = ((day.tempMinC - minAll) / span) * 100;
            const widthPct = Math.max(10, ((day.tempMaxC - day.tempMinC) / span) * 100);
            return (
              <div
                key={day.dateIso}
                className="grid grid-cols-12 items-center gap-3 py-3.5 text-sm"
              >
                <div className="col-span-4 sm:col-span-3">
                  <p className="font-medium text-[var(--text-primary)]">{day.dayName}</p>
                  <p className="text-xs text-[var(--text-muted)]">{day.shortDate}</p>
                </div>

                <div className="col-span-3 flex items-center gap-2 sm:col-span-3">
                  <WeatherIcon
                    code={day.weatherCode}
                    isDay={true}
                    size={30}
                    animated={animationsEnabled}
                  />
                  <span className="hidden truncate text-xs text-[var(--text-secondary)] sm:inline">
                    {day.condition}
                  </span>
                </div>

                <div className="col-span-2 text-center font-mono-num text-xs text-sky-300 sm:col-span-2">
                  {Math.round(day.rainProbability)}%
                </div>

                <div className="col-span-3 flex items-center gap-2 sm:col-span-4">
                  <span className="w-9 text-right font-mono-num text-xs text-[var(--text-muted)]">
                    {formatTemp(day.tempMinC, tempUnit, false)}
                  </span>
                  <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="absolute top-0 h-full rounded-full"
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        background: 'linear-gradient(90deg, #60a5fa, var(--accent), #fbbf24)',
                      }}
                    />
                  </div>
                  <span className="w-9 font-mono-num text-xs font-semibold text-[var(--text-primary)]">
                    {formatTemp(day.tempMaxC, tempUnit, false)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Historical Baseline (Past 7 days from Open-Meteo past_days=7) */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Past 7-Day Weather History
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Observed daily highs, lows, and rainfall totals
            </p>
          </div>
          {bundle.isSampleData && (
            <span className="text-xs text-amber-300">Sample baseline</span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-[var(--text-muted)]">
              <tr>
                <th className="pb-2.5 font-medium">Date</th>
                <th className="pb-2.5 font-medium">Condition</th>
                <th className="pb-2.5 font-medium text-right">High</th>
                <th className="pb-2.5 font-medium text-right">Low</th>
                <th className="pb-2.5 font-medium text-right">Rain</th>
                <th className="pb-2.5 font-medium text-right">Peak Wind</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {history.map((h) => (
                <tr key={h.dateIso} className="hover:bg-white/[0.03]">
                  <td className="py-2.5 font-medium text-[var(--text-primary)]">
                    {h.dayLabel}
                  </td>
                  <td className="py-2.5 text-[var(--text-secondary)]">{h.condition}</td>
                  <td className="py-2.5 text-right font-mono-num text-[var(--text-primary)]">
                    {formatTemp(h.tempMaxC, tempUnit)}
                  </td>
                  <td className="py-2.5 text-right font-mono-num text-[var(--text-muted)]">
                    {formatTemp(h.tempMinC, tempUnit)}
                  </td>
                  <td className="py-2.5 text-right font-mono-num text-sky-300">
                    {h.precipitationMm.toFixed(1)} mm
                  </td>
                  <td className="py-2.5 text-right font-mono-num text-[var(--text-secondary)]">
                    {formatWind(h.windSpeedMaxKmh, windUnit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
