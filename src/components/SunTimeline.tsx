import { computeSunProgress, formatClockLabel } from '../utils/weatherUtils';

interface SunTimelineProps {
  sunrise: string;
  sunset: string;
  localTimeIso: string;
}

export function SunTimeline({ sunrise, sunset, localTimeIso }: SunTimelineProps) {
  const { percent, isDaytime, dayLengthLabel } = computeSunProgress(
    sunrise,
    sunset,
    localTimeIso
  );

  // Arc math: semicircle from (20, 96) to (220, 96) with radius 100
  const rad = Math.PI - (percent / 100) * Math.PI;
  const sunX = 120 + Math.cos(rad) * 96;
  const sunY = 96 - Math.sin(rad) * 76;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>Daylight arc</span>
        <span className="font-mono-num">{dayLengthLabel}</span>
      </div>
      <svg viewBox="0 0 240 112" className="w-full overflow-visible">
        {/* Horizon line */}
        <line
          x1="12"
          y1="96"
          x2="228"
          y2="96"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        {/* Full path */}
        <path
          d="M 24 96 A 96 76 0 0 1 216 96"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Active solar progress */}
        {percent > 0 && (
          <path
            d={`M 24 96 A 96 76 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`}
            fill="none"
            stroke="url(#sun-arc-grad)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
        {/* Current solar node */}
        <circle
          cx={sunX}
          cy={sunY}
          r={isDaytime ? 8 : 6}
          fill={isDaytime ? '#fde047' : '#a5b4fc'}
          style={{
            filter: isDaytime
              ? 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.85))'
              : 'drop-shadow(0 0 8px rgba(165, 180, 252, 0.7))',
          }}
        />
        <defs>
          <linearGradient id="sun-arc-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="50%" stopColor="#fde047" />
            <stop offset="100%" stopColor="var(--accent)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="flex items-center justify-between text-sm">
        <div>
          <p className="text-xs text-[var(--text-muted)]">Sunrise</p>
          <p className="font-mono-num font-medium text-[var(--text-primary)]">
            {formatClockLabel(sunrise)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-[var(--text-muted)]">Sunset</p>
          <p className="font-mono-num font-medium text-[var(--text-primary)]">
            {formatClockLabel(sunset)}
          </p>
        </div>
      </div>
    </div>
  );
}
