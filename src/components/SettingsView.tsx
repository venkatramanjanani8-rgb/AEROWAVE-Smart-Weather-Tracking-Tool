import type { LocationItem, TempUnit, UserSettings, WeatherTheme, WindUnit } from '../types/weather';

interface SettingsViewProps {
  settings: UserSettings;
  savedCities: LocationItem[];
  onChange: (next: UserSettings) => void;
  onReset: () => void;
}

const THEMES: Array<{ id: WeatherTheme; label: string; swatch: string }> = [
  { id: 'rain', label: 'Rain', swatch: 'linear-gradient(135deg,#0c2f63,#22d3ee)' },
  { id: 'sunny', label: 'Sunny', swatch: 'linear-gradient(135deg,#f59e0b,#fb7185)' },
  { id: 'cloudy', label: 'Cloudy', swatch: 'linear-gradient(135deg,#64748b,#a78bfa)' },
  { id: 'thunderstorm', label: 'Thunderstorm', swatch: 'linear-gradient(135deg,#1e1b4b,#c084fc)' },
  { id: 'snow', label: 'Snow', swatch: 'linear-gradient(135deg,#0ea5e9,#e0f2fe)' },
  { id: 'night', label: 'Night', swatch: 'linear-gradient(135deg,#1e1b4b,#6366f1)' },
];

export function SettingsView({
  settings,
  savedCities,
  onChange,
  onReset,
}: SettingsViewProps) {
  const patch = (partial: Partial<UserSettings>) =>
    onChange({ ...settings, ...partial });

  return (
    <div className="view-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Preferences are stored locally in your browser
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-white"
        >
          Reset defaults
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Units & Default city */}
        <section className="glass-panel space-y-5 rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Units &amp; Location
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Temperature unit</p>
              <p className="text-xs text-[var(--text-muted)]">Applies across dashboards and charts</p>
            </div>
            <div className="flex rounded-xl border border-white/10 bg-black/25 p-1">
              {(['C', 'F'] as TempUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => patch({ tempUnit: u })}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
                    settings.tempUnit === u
                      ? 'bg-[var(--accent)] text-slate-950'
                      : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Wind-speed unit</p>
              <p className="text-xs text-[var(--text-muted)]">Displayed on hourly and summary views</p>
            </div>
            <div className="flex rounded-xl border border-white/10 bg-black/25 p-1">
              {(['km/h', 'mph', 'm/s'] as WindUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => patch({ windUnit: u })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    settings.windUnit === u
                      ? 'bg-[var(--accent)] text-slate-950'
                      : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4">
            <label
              htmlFor="default-city-select"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Default startup city
            </label>
            <select
              id="default-city-select"
              value={settings.defaultCityId}
              onChange={(e) => patch({ defaultCityId: e.target.value })}
              className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950/60 px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            >
              {savedCities.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900">
                  {c.name}, {c.country}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Dynamic Atmospheric Themes */}
        <section className="glass-panel space-y-5 rounded-3xl p-6">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            Atmospheric Theme Engine
          </h2>

          <label className="flex cursor-pointer items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Automatic weather theme
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Adapts colors and particle effects to live weather conditions
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoWeatherTheme}
              onChange={(e) => patch({ autoWeatherTheme: e.target.checked })}
              className="h-5 w-5 accent-[var(--accent)]"
            />
          </label>

          <div>
            <p className="mb-2.5 text-xs font-medium text-[var(--text-muted)]">
              {settings.autoWeatherTheme
                ? 'Select a theme to override automatic mode:'
                : 'Active manual theme:'}
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {THEMES.map((t) => {
                const selected = !settings.autoWeatherTheme && settings.manualTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => patch({ autoWeatherTheme: false, manualTheme: t.id })}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs font-medium transition-all ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-[var(--text-secondary)] hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-white/20"
                      style={{ background: t.swatch }}
                    />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Atmospheric animations
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Rain, snow, stars, clouds, sun rays, and lightning
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.animationsEnabled}
                onChange={(e) => patch({ animationsEnabled: e.target.checked })}
                className="h-5 w-5 accent-[var(--accent)]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Reduced motion
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Minimizes transitions and animated particles
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => patch({ reducedMotion: e.target.checked })}
                className="h-5 w-5 accent-[var(--accent)]"
              />
            </label>
          </div>
        </section>

        {/* In-App Alert Triggers */}
        <section className="glass-panel rounded-3xl p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
            In-App Alert Notifications
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Receive subtle in-app popups when the selected city meets these conditions.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(
              [
                { key: 'heavyRain', label: 'Heavy rain' },
                { key: 'thunderstorm', label: 'Thunderstorms' },
                { key: 'extremeHeat', label: 'Extreme heat' },
                { key: 'highWind', label: 'High winds' },
                { key: 'poorAqi', label: 'Poor AQI (>100)' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-sm"
              >
                <span className="text-[var(--text-secondary)]">{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings.inAppAlerts[item.key]}
                  onChange={(e) =>
                    patch({
                      inAppAlerts: {
                        ...settings.inAppAlerts,
                        [item.key]: e.target.checked,
                      },
                    })
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
