import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { UserSettings, WeatherBundle } from '../types/weather';

interface AlertsViewProps {
  bundle: WeatherBundle;
  settings: UserSettings;
}

export function AlertsView({ bundle, settings }: AlertsViewProps) {
  const { alerts, location } = bundle;

  const severityMeta = {
    severe: {
      icon: ShieldAlert,
      border: 'border-rose-400/40',
      bg: 'bg-rose-500/12',
      label: 'Severe warning',
      text: 'text-rose-200',
    },
    warning: {
      icon: AlertTriangle,
      border: 'border-amber-400/40',
      bg: 'bg-amber-500/12',
      label: 'Weather warning',
      text: 'text-amber-200',
    },
    advisory: {
      icon: AlertTriangle,
      border: 'border-sky-400/35',
      bg: 'bg-sky-500/10',
      label: 'Condition advisory',
      text: 'text-sky-200',
    },
    info: {
      icon: Info,
      border: 'border-white/15',
      bg: 'bg-white/5',
      label: 'Notice',
      text: 'text-slate-200',
    },
  };

  return (
    <div className="view-enter space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
          Weather Alerts
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Severe weather advisories for {location.name}, {location.country}
        </p>
      </div>

      {/* Honest official feed notice */}
      <div className="glass-panel flex items-start gap-3 rounded-2xl border-white/15 px-5 py-4 text-sm text-[var(--text-secondary)]">
        <Info size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" />
        <p>
          <strong>Official government warning feeds are not available</strong> via the free Open-Meteo endpoint for all regions. Below are transparent condition-derived advisories calculated directly from live forecast thresholds (heavy rain, storms, extreme temperatures, snowfall, and strong winds).
        </p>
      </div>

      {alerts.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-10 text-center">
          <CheckCircle2 size={42} className="text-emerald-400" />
          <h2 className="mt-4 font-display text-xl font-semibold text-[var(--text-primary)]">
            No active threshold advisories
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
            Current forecast readings for {location.name} remain within standard calm parameters over the next 12 hours.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {alerts.map((alert) => {
            const meta = severityMeta[alert.severity];
            const Icon = meta.icon;
            return (
              <article
                key={alert.id}
                className={`glass-panel rounded-3xl border p-6 ${meta.border} ${meta.bg}`}
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className={`inline-flex items-center gap-2 text-xs font-semibold ${meta.text}`}>
                    <Icon size={16} />
                    <span>{meta.label}</span>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">
                    {alert.category} · Derived
                  </span>
                </div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {alert.title}
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {alert.description}
                </p>
                <p className="mt-3 border-t border-white/10 pt-3 text-xs text-[var(--text-primary)]">
                  Guidance: {alert.recommendation}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {/* In-app alert rule status */}
      <section className="glass-panel rounded-3xl p-6">
        <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
          In-App Monitoring Preferences
        </h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          In-app banner notifications trigger when active conditions match your saved rules in Settings. Browser push notifications are not configured.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
          {[
            { label: 'Heavy rain', on: settings.inAppAlerts.heavyRain },
            { label: 'Thunderstorms', on: settings.inAppAlerts.thunderstorm },
            { label: 'Extreme heat', on: settings.inAppAlerts.extremeHeat },
            { label: 'High winds', on: settings.inAppAlerts.highWind },
            { label: 'Poor air quality', on: settings.inAppAlerts.poorAqi },
          ].map((rule) => (
            <div
              key={rule.label}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
            >
              <span className="text-[var(--text-secondary)]">{rule.label}</span>
              <span className={rule.on ? 'font-medium text-emerald-300' : 'text-[var(--text-muted)]'}>
                {rule.on ? 'On' : 'Off'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
