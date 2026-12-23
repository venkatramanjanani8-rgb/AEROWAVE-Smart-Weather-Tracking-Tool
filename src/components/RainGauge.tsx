interface RainGaugeProps {
  probability: number;
  precipitationMm: number;
}

export function RainGauge({ probability, precipitationMm }: RainGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(probability)));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const tone =
    clamped >= 70
      ? 'High chance'
      : clamped >= 40
        ? 'Possible showers'
        : clamped >= 15
          ? 'Low chance'
          : 'Dry air';

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="relative h-32 w-32">
        <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="10"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="url(#rain-grad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 650ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          <defs>
            <linearGradient id="rain-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="#60a5fa" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {clamped}%
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">Rain prob.</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-[var(--text-primary)]">{tone}</p>
        <p className="font-mono-num text-xs text-[var(--text-muted)]">
          {precipitationMm.toFixed(1)} mm precipitation
        </p>
      </div>
    </div>
  );
}
