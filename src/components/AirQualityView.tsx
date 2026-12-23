import type { WeatherBundle } from '../types/weather';

interface AirQualityViewProps {
  bundle: WeatherBundle;
}

export function AirQualityView({ bundle }: AirQualityViewProps) {
  const { airQuality: aq, location } = bundle;

  const pollutants = [
    {
      name: 'PM2.5',
      label: 'Fine particulate matter',
      value: aq.pm25,
      unit: 'µg/m³',
      refMax: 75,
    },
    {
      name: 'PM10',
      label: 'Coarse inhalable dust',
      value: aq.pm10,
      unit: 'µg/m³',
      refMax: 150,
    },
    {
      name: 'CO',
      label: 'Carbon monoxide',
      value: aq.co,
      unit: 'µg/m³',
      refMax: 1000,
    },
    {
      name: 'NO₂',
      label: 'Nitrogen dioxide',
      value: aq.no2,
      unit: 'µg/m³',
      refMax: 120,
    },
    {
      name: 'O₃',
      label: 'Ground-level ozone',
      value: aq.o3,
      unit: 'µg/m³',
      refMax: 180,
    },
  ];

  const aqiPct = Math.max(0, Math.min(100, (aq.aqi / 300) * 100));

  return (
    <div className="view-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Air Quality Monitor
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Atmospheric composition for {location.name}, {location.country}
          </p>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          {aq.available
            ? aq.isSample
              ? 'Sample demonstration data'
              : 'Live · Open-Meteo Air Quality API'
            : 'Data unavailable'}
        </span>
      </div>

      {!aq.available ? (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
            Air quality readings unavailable
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            The air quality endpoint did not return measurements for this location. Please retry shortly or choose another city.
          </p>
        </div>
      ) : (
        <>
          <section className="glass-panel grid items-center gap-8 rounded-[2rem] p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                US Air Quality Index
              </p>
              <div className="mt-2 flex items-baseline gap-4">
                <span
                  className="font-display font-mono-num text-6xl font-semibold sm:text-7xl"
                  style={{ color: aq.levelColor }}
                >
                  {aq.aqi}
                </span>
                <span className="font-display text-2xl font-medium text-[var(--text-primary)]">
                  {aq.level}
                </span>
              </div>
              <p className="mt-3 max-w-md text-sm text-[var(--text-secondary)]">
                {aq.explanation}
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="mb-2 flex justify-between text-xs text-[var(--text-muted)]">
                <span>Good (0–50)</span>
                <span>Moderate (51–100)</span>
                <span>Unhealthy (151+)</span>
                <span>Hazardous (300+)</span>
              </div>
              <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full w-full"
                  style={{
                    background:
                      'linear-gradient(90deg, #34d399 0%, #facc15 28%, #fb923c 50%, #f87171 68%, #c084fc 85%, #fb7185 100%)',
                  }}
                />
                <div
                  className="absolute top-0 h-full w-1.5 rounded-full bg-white shadow-[0_0_12px_#fff]"
                  style={{ left: `calc(${aqiPct}% - 3px)` }}
                />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 text-xs text-[var(--text-secondary)] sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[var(--text-muted)]">Outdoor exercise</p>
                  <p className="mt-1 font-medium text-[var(--text-primary)]">
                    {aq.aqi <= 100 ? 'Generally suitable' : 'Limit intensity'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[var(--text-muted)]">Ventilation</p>
                  <p className="mt-1 font-medium text-[var(--text-primary)]">
                    {aq.aqi <= 100 ? 'Open windows freely' : 'Keep filtered indoors'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[var(--text-muted)]">Sensitive groups</p>
                  <p className="mt-1 font-medium text-[var(--text-primary)]">
                    {aq.aqi <= 50 ? 'Minimal impact' : 'Take precautions'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {pollutants.map((p) => {
              const barPct = Math.min(100, (p.value / p.refMax) * 100);
              return (
                <div key={p.name} className="glass-panel glass-panel-hover rounded-2xl p-5">
                  <p className="font-display text-lg font-semibold text-[var(--text-primary)]">
                    {p.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">{p.label}</p>
                  <p className="mt-4 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
                    {p.value.toFixed(p.name === 'CO' ? 0 : 1)}
                    <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                      {p.unit}
                    </span>
                  </p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, barPct)}%`,
                        background: barPct > 75 ? '#f87171' : barPct > 45 ? '#facc15' : 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
