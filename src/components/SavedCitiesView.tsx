import { ArrowRight, Trash2 } from 'lucide-react';
import type { LocationItem, TempUnit, WeatherBundle, WindUnit } from '../types/weather';
import { formatTemp, formatWind } from '../utils/weatherUtils';
import { WeatherIcon } from './WeatherIcon';

interface SavedCitiesViewProps {
  savedCities: LocationItem[];
  cityWeatherMap: Record<string, WeatherBundle>;
  activeCityId: string;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  onSelectCity: (city: LocationItem) => void;
  onRemoveCity: (id: string) => void;
  onAddPreset: (city: LocationItem) => void;
  presetCities: LocationItem[];
}

export function SavedCitiesView({
  savedCities,
  cityWeatherMap,
  activeCityId,
  tempUnit,
  windUnit,
  onSelectCity,
  onRemoveCity,
  onAddPreset,
  presetCities,
}: SavedCitiesViewProps) {
  const unaddedPresets = presetCities.filter(
    (p) => !savedCities.some((s) => s.id === p.id)
  );

  return (
    <div className="view-enter space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          Saved Cities &amp; Comparison
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Quickly switch between favorites and compare atmospheric conditions side by side
        </p>
      </div>

      {/* Saved Cards Grid */}
      {savedCities.length === 0 ? (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            No saved cities yet. Add a preset below or search any location from the top bar.
          </p>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {savedCities.map((city) => {
            const data = cityWeatherMap[city.id];
            const isActive = city.id === activeCityId;
            return (
              <div
                key={city.id}
                className={`glass-panel glass-panel-hover flex flex-col justify-between rounded-3xl p-5 ${
                  isActive ? 'border-[var(--accent)]/60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      {city.name}
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      {city.country}
                      {isActive ? ' · Active' : ''}
                    </p>
                  </div>
                  {data ? (
                    <WeatherIcon code={data.current.weatherCode} isDay={data.current.isDay} size={42} />
                  ) : (
                    <div className="skeleton-box h-10 w-10 rounded-full" />
                  )}
                </div>

                {data ? (
                  <div className="my-4 flex items-baseline justify-between">
                    <span className="font-display font-mono-num text-4xl font-semibold text-[var(--text-primary)]">
                      {formatTemp(data.current.temperatureC, tempUnit, false)}
                    </span>
                    <div className="text-right text-xs text-[var(--text-secondary)]">
                      <p>{data.current.condition}</p>
                      <p className="font-mono-num text-[var(--text-muted)]">
                        Humidity {Math.round(data.current.humidity)}%
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="my-4 space-y-2">
                    <div className="skeleton-box h-9 w-24 rounded-lg" />
                    <div className="skeleton-box h-3 w-36 rounded" />
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectCity(city)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    Open dashboard
                    <ArrowRight size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCity(city.id)}
                    aria-label={`Remove ${city.name}`}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Side-by-side comparison table */}
      {savedCities.length >= 2 && (
        <section className="glass-panel rounded-3xl p-5 sm:p-6">
          <h2 className="mb-4 font-display text-lg font-semibold text-[var(--text-primary)]">
            Weather Comparison
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="pb-2.5 font-medium">City</th>
                  <th className="pb-2.5 font-medium">Condition</th>
                  <th className="pb-2.5 font-medium text-right">Temp</th>
                  <th className="pb-2.5 font-medium text-right">Feels like</th>
                  <th className="pb-2.5 font-medium text-right">Humidity</th>
                  <th className="pb-2.5 font-medium text-right">Wind</th>
                  <th className="pb-2.5 font-medium text-right">AQI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {savedCities.map((city) => {
                  const data = cityWeatherMap[city.id];
                  if (!data) return null;
                  return (
                    <tr key={city.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 font-medium text-[var(--text-primary)]">
                        {city.name}, {city.country}
                      </td>
                      <td className="py-3 text-[var(--text-secondary)]">
                        {data.current.condition}
                      </td>
                      <td className="py-3 text-right font-mono-num font-semibold text-[var(--text-primary)]">
                        {formatTemp(data.current.temperatureC, tempUnit)}
                      </td>
                      <td className="py-3 text-right font-mono-num text-[var(--text-secondary)]">
                        {formatTemp(data.current.feelsLikeC, tempUnit)}
                      </td>
                      <td className="py-3 text-right font-mono-num text-[var(--text-secondary)]">
                        {Math.round(data.current.humidity)}%
                      </td>
                      <td className="py-3 text-right font-mono-num text-[var(--text-secondary)]">
                        {formatWind(data.current.windSpeedKmh, windUnit)}
                      </td>
                      <td className="py-3 text-right font-mono-num text-[var(--text-primary)]">
                        {data.airQuality.available ? data.airQuality.aqi : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Quick add presets */}
      {unaddedPresets.length > 0 && (
        <section className="glass-panel rounded-3xl p-5 sm:p-6">
          <h2 className="mb-3 font-display text-base font-semibold text-[var(--text-primary)]">
            Add Popular Destinations
          </h2>
          <div className="flex flex-wrap gap-2">
            {unaddedPresets.map((city) => (
              <button
                key={city.id}
                type="button"
                onClick={() => onAddPreset(city)}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/15 hover:text-white"
              >
                + {city.name}, {city.country}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
