import { mapWmoCode } from '../utils/weatherUtils';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  size?: number;
  animated?: boolean;
  className?: string;
}

export function WeatherIcon({
  code,
  isDay = true,
  size = 32,
  animated = false,
  className = '',
}: WeatherIconProps) {
  const { iconKey } = mapWmoCode(code, isDay);
  const floatCls = animated ? 'animate-float' : '';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`${floatCls} ${className}`}
      aria-hidden="true"
    >
      {iconKey === 'sun' && (
        <g>
          <g className={animated ? 'animate-sun-spin' : ''} style={{ transformOrigin: '32px 32px' }}>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="32"
                y1="7"
                x2="32"
                y2="13"
                stroke="#FDE047"
                strokeWidth="3.5"
                strokeLinecap="round"
                transform={`rotate(${deg} 32 32)`}
              />
            ))}
          </g>
          <circle cx="32" cy="32" r="14" fill="url(#aw-sun)" />
          <defs>
            <radialGradient id="aw-sun" cx="0.35" cy="0.35" r="0.7">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#F97316" />
            </radialGradient>
          </defs>
        </g>
      )}

      {iconKey === 'moon' && (
        <g>
          <circle cx="34" cy="32" r="20" fill="rgba(165,180,252,0.16)" />
          <path
            d="M42.5 39.5A14.5 14.5 0 0 1 24.5 21.5a14.5 14.5 0 1 0 18 18Z"
            fill="url(#aw-moon)"
          />
          <circle cx="44" cy="18" r="2" fill="#E0E7FF" />
          <circle cx="50" cy="26" r="1.4" fill="#C7D2FE" />
          <defs>
            <linearGradient id="aw-moon" x1="20" y1="18" x2="44" y2="46">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#A5B4FC" />
            </linearGradient>
          </defs>
        </g>
      )}

      {iconKey === 'sun-cloud' && (
        <g>
          <circle cx="24" cy="24" r="11" fill="url(#aw-sc-sun)" />
          <path
            d="M22 46h24a10 10 0 0 0 1.4-19.9A13.5 13.5 0 0 0 21.5 29 8.5 8.5 0 0 0 22 46Z"
            fill="url(#aw-cloud-light)"
          />
          <defs>
            <radialGradient id="aw-sc-sun" cx="0.35" cy="0.35" r="0.7">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </radialGradient>
            <linearGradient id="aw-cloud-light" x1="16" y1="22" x2="52" y2="46">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
        </g>
      )}

      {iconKey === 'moon-cloud' && (
        <g>
          <path
            d="M31 24.5a9.5 9.5 0 0 1-11.5-11.5 9.5 9.5 0 1 0 11.5 11.5Z"
            fill="#C7D2FE"
          />
          <path
            d="M22 46h24a9.8 9.8 0 0 0 1.3-19.5 13 13 0 0 0-25.2 2.9A8.2 8.2 0 0 0 22 46Z"
            fill="url(#aw-cloud-night)"
          />
          <defs>
            <linearGradient id="aw-cloud-night" x1="16" y1="24" x2="50" y2="46">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
          </defs>
        </g>
      )}

      {(iconKey === 'cloud' || iconKey === 'fog') && (
        <g>
          <path
            d="M27 36h22a8.2 8.2 0 0 0 1.2-16.3 11 11 0 0 0-21.1 2.4A7 7 0 0 0 27 36Z"
            fill="rgba(148,163,184,0.45)"
          />
          <path
            d="M16 46h28a10.2 10.2 0 0 0 1.4-20.3 13.8 13.8 0 0 0-26.6 3A8.5 8.5 0 0 0 16 46Z"
            fill="url(#aw-cloud)"
          />
          {iconKey === 'fog' && (
            <>
              <line x1="15" y1="52" x2="47" y2="52" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
              <line x1="21" y1="58" x2="41" y2="58" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
          <defs>
            <linearGradient id="aw-cloud" x1="14" y1="18" x2="48" y2="48">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="65%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
        </g>
      )}

      {(iconKey === 'rain' || iconKey === 'drizzle') && (
        <g>
          <path
            d="M19 38h27a9.8 9.8 0 0 0 1.4-19.5A13.5 13.5 0 0 0 21 21.6a8.2 8.2 0 0 0-2 16.4Z"
            fill="url(#aw-rain-cloud)"
          />
          <line x1="22" y1="44" x2="18" y2="53" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          <line x1="33" y1="44" x2="29" y2="55" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" />
          <line x1="44" y1="44" x2="40" y2="53" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          <defs>
            <linearGradient id="aw-rain-cloud" x1="14" y1="12" x2="50" y2="39">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>
        </g>
      )}

      {iconKey === 'snow' && (
        <g>
          <path
            d="M19 38h27a9.8 9.8 0 0 0 1.4-19.5A13.5 13.5 0 0 0 21 21.6a8.2 8.2 0 0 0-2 16.4Z"
            fill="url(#aw-snow-cloud)"
          />
          <circle cx="22" cy="47" r="3" fill="#E0F2FE" />
          <circle cx="33" cy="52" r="3" fill="#BAE6FD" />
          <circle cx="43" cy="47" r="2.8" fill="#E0F2FE" />
          <defs>
            <linearGradient id="aw-snow-cloud" x1="14" y1="12" x2="50" y2="39">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#7DD3FC" />
            </linearGradient>
          </defs>
        </g>
      )}

      {iconKey === 'storm' && (
        <g>
          <path
            d="M19 37h27a9.5 9.5 0 0 0 1.4-19A13.5 13.5 0 0 0 21 21a8 8 0 0 0-2 16Z"
            fill="url(#aw-storm-cloud)"
          />
          <polygon points="34,37 26,49 32,49 29,59 41,45 35,45" fill="#FDE047" />
          <defs>
            <linearGradient id="aw-storm-cloud" x1="14" y1="10" x2="50" y2="37">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#5B21B6" />
            </linearGradient>
          </defs>
        </g>
      )}
    </svg>
  );
}
