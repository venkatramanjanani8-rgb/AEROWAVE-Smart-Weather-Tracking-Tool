import {
  Bookmark,
  Compass,
  Droplets,
  Eye,
  Gauge,
  Share2,
  Sun,
  Wind,
} from 'lucide-react';
import type {
  TempUnit,
  WeatherBundle,
  WindUnit,
} from '../types/weather';
import {
  convertTemp,
  formatClockLabel,
  formatTemp,
  formatWind,
  getUvLabel,
  getVisibilityLabel,
  windDirectionLabel,
} from '../utils/weatherUtils';
import { AnimatedNumber } from './AnimatedNumber';
import { RainGauge } from './RainGauge';
import { SunTimeline } from './SunTimeline';
import { WeatherIcon } from './WeatherIcon';

interface OverviewViewProps {
  bundle: WeatherBundle;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  isSaved: boolean;
  onToggleSave: () => void;
  onOpenShare: () => void;
  onNavigateForecast: () => void;
  animationsEnabled: boolean;
}

export function OverviewView({
  bundle,
  tempUnit,
  windUnit,
  isSaved,
  onToggleSave,
  onOpenShare,
  onNavigateForecast,
  animationsEnabled,
}: OverviewViewProps) {
  const { location, current, hourly, insights, recommendations, isSampleData } = bundle;
  const displayTemp = convertTemp(current.temperatureC, tempUnit);
  const displayFeels = convertTemp(current.feelsLikeC, tempUnit);

  const metricCards = [
    {
      label: 'Humidity',
      value: `${Math.round(current.humidity)}%`,
      sub: current.humidity > 70 ? 'Humid air mass' : current.humidity < 35 ? 'Dry airflow' : 'Balanced comfort',
      icon: Droplets,
    },
    {
      label: 'Wind',
      value: formatWind(current.windSpeedKmh, windUnit),
      sub: `From ${windDirectionLabel(current.windDirectionDeg)} (${Math.round(current.windDirectionDeg)}°)`,
      icon: Wind,
    },
    {
      label: 'Pressure',
      value: `${Math.round(current.pressureHpa)} hPa`,
      sub: current.pressureHpa >= 1013 ? 'High / stable' : 'Low / unsettled',
      icon: Gauge,
    },
    {
      label: 'Visibility',
      value: `${current.visibilityKm.toFixed(1)} km`,
      sub: getVisibilityLabel(current.visibilityKm),
      icon: Eye,
    },
    {
      label: 'UV Index',
      value: current.uvIndex.toFixed(1),
      sub: getUvLabel(current.uvIndex),
      icon: Sun,
    },
    {
      label: 'Cloud Cover',
      value: `${Math.round(current.cloudCover)}%`,
      sub: `Local ${formatClockLabel(current.localTimeIso)}`,
      icon: Compass,
    },
  ];

  return (
    <div className="view-enter space-y-6">
      {/* Sample data warning banner (never disguise sample data as live) */}
      {isSampleData && (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border-amber-400/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          <span>
            Showing <strong>sample demonstration data</strong> because the Open-Meteo API is temporarily unreachable. Live data resumes automatically once connectivity returns.
          </span>
        </div>
      )}

      {/* Hero Atmospheric Panel */}
      <section className="glass-panel relative overflow-hidden rounded-[2rem] p-6 sm:p-8 lg:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* Left: City, large temperature, actions */}
          <div className="lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
              <span>{bundle.dataSourceLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{formatClockLabel(current.localTimeIso)} local</span>
            </div>

            <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {location.name}
              <span className="font-normal text-[var(--text-secondary)]">
                , {location.country}
              </span>
            </h1>

            <div className="mt-5 flex flex-wrap items-end gap-5">
              <div className="font-display tabular-nums text-[clamp(4.5rem,11vw,7.75rem)] leading-[0.88] font-semibold tracking-tight text-[var(--text-primary)]">
                <AnimatedNumber value={displayTemp} />
                <span className="ml-0.5 align-top text-[0.52em] font-normal text-[var(--text-secondary)]">
                  °
                </span>
              </div>
              <div className="pb-2">
                <p className="font-display text-2xl font-medium text-[var(--text-primary)]">
                  {current.condition}
                </p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Feels like{' '}
                  <span className="font-mono-num font-medium text-[var(--text-primary)]">
                    <AnimatedNumber value={displayFeels} suffix={`°${tempUnit}`} />
                  </span>
                  <span className="mx-2 text-[var(--text-muted)]">·</span>
                  H {formatTemp(bundle.daily[0]?.tempMaxC ?? current.temperatureC, tempUnit, false)} / L{' '}
                  {formatTemp(bundle.daily[0]?.tempMinC ?? current.temperatureC, tempUnit, false)}
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onToggleSave}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                  isSaved
                    ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text-primary)]'
                    : 'border-white/15 bg-white/5 text-[var(--text-secondary)] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                {isSaved ? 'Saved location' : 'Save city'}
              </button>

              <button
                type="button"
                onClick={onOpenShare}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-white/10 hover:text-white"
              >
                <Share2 size={16} />
                Share summary
              </button>

              <button
                type="button"
                onClick={onNavigateForecast}
                className="accent-button inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                View 7-day forecast
              </button>
            </div>
          </div>

          {/* Right: Animated weather illustration + daylight preview */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
              <div
                className="absolute inset-0 rounded-full opacity-45 blur-3xl"
                style={{ background: 'var(--accent)' }}
              />
              <WeatherIcon
                code={current.weatherCode}
                isDay={current.isDay}
                size={168}
                animated={animationsEnabled}
                className="relative z-10 drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]"
              />
            </div>
            <div className="mt-2 flex items-center gap-6 text-xs text-[var(--text-secondary)]">
              <span>
                Sunrise{' '}
                <strong className="font-mono-num text-[var(--text-primary)]">
                  {formatClockLabel(current.sunrise)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Sunset{' '}
                <strong className="font-mono-num text-[var(--text-primary)]">
                  {formatClockLabel(current.sunset)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Atmospheric Telemetry Row */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {metricCards.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className="glass-panel glass-panel-hover rounded-2xl p-4"
            >
              <div className="mb-2 flex items-center justify-between text-[var(--text-muted)]">
                <span className="text-xs font-medium">{m.label}</span>
                <Icon size={15} />
              </div>
              <p className="font-mono-num text-xl font-semibold text-[var(--text-primary)]">
                {m.value}
              </p>
              <p className="mt-1 truncate text-xs text-[var(--text-muted)]">{m.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Horizontally Scrollable 24-Hour Forecast */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Next 24 Hours
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Hourly temperature, rain probability, and surface wind
            </p>
          </div>
          <span className="font-mono-num text-xs text-[var(--text-muted)]">
            {hourly.length} hrs
          </span>
        </div>

        <div className="aero-scroll flex gap-3 overflow-x-auto pb-2">
          {hourly.map((h, i) => (
            <div
              key={h.timeIso}
              className={`flex min-w-[96px] shrink-0 flex-col items-center gap-2 rounded-2xl border p-3.5 transition-all hover:-translate-y-0.5 ${
                i === 0
                  ? 'border-[var(--accent)]/50 bg-[var(--accent)]/12'
                  : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08]'
              }`}
            >
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {h.label}
              </span>
              <WeatherIcon
                code={h.weatherCode}
                isDay={h.isDay}
                size={34}
                animated={animationsEnabled && i < 4}
              />
              <span className="font-mono-num text-base font-semibold text-[var(--text-primary)]">
                {formatTemp(h.temperatureC, tempUnit, false)}
              </span>
              <span className="font-mono-num text-[11px] text-sky-300">
                {Math.round(h.rainProbability)}% rain
              </span>
              <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                {formatWind(h.windSpeedKmh, windUnit)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Smart Split: Rain Gauge + Sun Arc + Insights & Recommendations */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel flex items-center justify-center rounded-3xl p-6 lg:col-span-3">
          <RainGauge
            probability={current.rainProbability}
            precipitationMm={current.precipitationMm}
          />
        </div>

        <div className="glass-panel flex flex-col justify-center rounded-3xl p-6 lg:col-span-4">
          <SunTimeline
            sunrise={current.sunrise}
            sunset={current.sunset}
            localTimeIso={current.localTimeIso}
          />
        </div>

        <div className="glass-panel rounded-3xl p-6 lg:col-span-5">
          <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Weather Insights &amp; Guidance
          </h3>
          <div className="mt-3 space-y-2.5">
            {insights.slice(0, 2).map((ins) => (
              <div
                key={ins.id}
                className="border-b border-white/10 pb-2.5 last:border-b-0 last:pb-0"
              >
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {ins.title}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{ins.detail}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="mb-1.5 text-xs font-medium text-[var(--accent)]">
              Recommended today
            </p>
            <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
              {recommendations.slice(0, 2).map((rec, i) => (
                <li key={i}>• {rec}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
