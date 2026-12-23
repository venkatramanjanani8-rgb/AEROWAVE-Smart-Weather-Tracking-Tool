import type { LocationItem, WeatherBundle, WeatherTheme } from '../types/weather';
import {
  buildInsights,
  buildRecommendations,
  deriveAlerts,
  gradeAirQuality,
  mapWmoCode,
} from '../utils/weatherUtils';

export const PRESET_CITIES: LocationItem[] = [
  {
    id: 'bengaluru-in',
    name: 'Bengaluru',
    country: 'India',
    admin1: 'Karnataka',
    latitude: 12.9716,
    longitude: 77.5946,
    timezone: 'Asia/Kolkata',
  },
  {
    id: 'london-gb',
    name: 'London',
    country: 'United Kingdom',
    admin1: 'England',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
  },
  {
    id: 'tokyo-jp',
    name: 'Tokyo',
    country: 'Japan',
    admin1: 'Tokyo',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
  },
  {
    id: 'newyork-us',
    name: 'New York',
    country: 'United States',
    admin1: 'New York',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
  },
  {
    id: 'reykjavik-is',
    name: 'Reykjavik',
    country: 'Iceland',
    admin1: 'Capital Region',
    latitude: 64.1466,
    longitude: -21.9426,
    timezone: 'Atlantic/Reykjavik',
  },
  {
    id: 'singapore-sg',
    name: 'Singapore',
    country: 'Singapore',
    admin1: 'Central Singapore',
    latitude: 1.3521,
    longitude: 103.8198,
    timezone: 'Asia/Singapore',
  },
  {
    id: 'dubai-ae',
    name: 'Dubai',
    country: 'United Arab Emirates',
    admin1: 'Dubai',
    latitude: 25.2048,
    longitude: 55.2708,
    timezone: 'Asia/Dubai',
  },
  {
    id: 'sydney-au',
    name: 'Sydney',
    country: 'Australia',
    admin1: 'New South Wales',
    latitude: -33.8688,
    longitude: 151.2093,
    timezone: 'Australia/Sydney',
  },
];

const SAMPLE_PROFILES: Record<string, { tempC: number; code: number; isDay: boolean; humidity: number; wind: number; aqi: number }> = {
  'bengaluru-in': { tempC: 25.4, code: 2, isDay: true, humidity: 64, wind: 14, aqi: 58 },
  'london-gb': { tempC: 11.2, code: 61, isDay: true, humidity: 84, wind: 26, aqi: 34 },
  'tokyo-jp': { tempC: 16.8, code: 0, isDay: false, humidity: 52, wind: 12, aqi: 42 },
  'newyork-us': { tempC: 9.5, code: 3, isDay: true, humidity: 69, wind: 19, aqi: 47 },
  'reykjavik-is': { tempC: -1.8, code: 73, isDay: true, humidity: 78, wind: 31, aqi: 18 },
  'singapore-sg': { tempC: 29.6, code: 95, isDay: true, humidity: 88, wind: 22, aqi: 62 },
  'dubai-ae': { tempC: 31.8, code: 0, isDay: true, humidity: 35, wind: 16, aqi: 96 },
  'sydney-au': { tempC: 22.1, code: 1, isDay: true, humidity: 59, wind: 18, aqi: 29 },
};

export function createSampleWeatherBundle(location: LocationItem): WeatherBundle {
  const profile = SAMPLE_PROFILES[location.id] ?? {
    tempC: 21.5,
    code: 2,
    isDay: true,
    humidity: 60,
    wind: 15,
    aqi: 45,
  };
  const mapped = mapWmoCode(profile.code, profile.isDay);
  const now = new Date();
  const baseDate = now.toISOString().slice(0, 10);
  const localHour = profile.isDay ? 14 : 22;
  const localTimeIso = `${baseDate}T${String(localHour).padStart(2, '0')}:30`;
  const sunrise = `${baseDate}T06:24`;
  const sunset = `${baseDate}T18:19`;

  const hourly = Array.from({ length: 24 }, (_, idx) => {
    const h = (localHour + idx) % 24;
    const wave = Math.sin(((h - 8) / 24) * Math.PI * 2);
    const t = profile.tempC + wave * 4.2;
    const hourIsDay = h >= 6 && h <= 18;
    const code = profile.code === 61 && idx > 5 && idx < 11 ? 63 : profile.code;
    const info = mapWmoCode(code, hourIsDay);
    const hour12 = h % 12 || 12;
    return {
      timeIso: `${baseDate}T${String(h).padStart(2, '0')}:00`,
      label: `${hour12} ${h >= 12 ? 'PM' : 'AM'}`,
      temperatureC: Number(t.toFixed(1)),
      weatherCode: code,
      condition: info.condition,
      isDay: hourIsDay,
      rainProbability: Math.min(
        95,
        Math.max(5, (code >= 51 ? 68 : 14) + Math.round(Math.sin(idx * 0.7) * 18))
      ),
      windSpeedKmh: Number((profile.wind + Math.cos(idx * 0.6) * 5).toFixed(1)),
      precipitationMm: code >= 51 ? Number((1.2 + Math.max(0, Math.sin(idx * 0.5) * 2.4)).toFixed(1)) : 0,
    };
  });

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const drift = Math.sin(i * 1.1) * 2.4;
    const codeCycle = [profile.code, 2, 0, 61, 3, 1, profile.code][i];
    const info = mapWmoCode(codeCycle, true);
    return {
      dateIso: iso,
      dayName: i === 0 ? 'Today' : dayNames[d.getDay()],
      shortDate: `${monthNames[d.getMonth()]} ${d.getDate()}`,
      weatherCode: codeCycle,
      condition: info.condition,
      tempMaxC: Number((profile.tempC + 3.2 + drift).toFixed(1)),
      tempMinC: Number((profile.tempC - 4.6 + drift * 0.6).toFixed(1)),
      rainProbability: codeCycle >= 51 ? 72 : codeCycle === 3 ? 35 : 14,
      precipitationSumMm: codeCycle >= 51 ? 6.4 : codeCycle === 3 ? 0.8 : 0,
      windSpeedMaxKmh: Number((profile.wind + 4 + (i % 3) * 3).toFixed(1)),
      sunrise: `${iso}T06:24`,
      sunset: `${iso}T18:19`,
      uvIndexMax: codeCycle === 0 ? 8.2 : codeCycle <= 2 ? 5.6 : 2.8,
    };
  });

  const history = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (7 - i));
    const iso = d.toISOString().slice(0, 10);
    const delta = Math.cos(i * 0.9) * 2.8;
    const hCode = [1, 0, 2, 61, 3, 2, 1][i];
    return {
      dateIso: iso,
      dayLabel: `${dayNames[d.getDay()]} ${d.getDate()}`,
      tempMaxC: Number((profile.tempC + 1.8 + delta).toFixed(1)),
      tempMinC: Number((profile.tempC - 5.1 + delta * 0.6).toFixed(1)),
      precipitationMm: hCode >= 51 ? 4.2 : 0.2,
      windSpeedMaxKmh: Number((profile.wind + 2 + (i % 4) * 2).toFixed(1)),
      weatherCode: hCode,
      condition: mapWmoCode(hCode, true).condition,
    };
  });

  const current = {
    temperatureC: profile.tempC,
    feelsLikeC: Number((profile.tempC + (profile.humidity > 75 ? 1.8 : -0.7)).toFixed(1)),
    humidity: profile.humidity,
    windSpeedKmh: profile.wind,
    windDirectionDeg: 225,
    pressureHpa: profile.code >= 61 ? 1004 : 1016,
    visibilityKm: profile.code >= 61 ? 6.4 : profile.code === 73 ? 3.2 : 14.0,
    uvIndex: profile.isDay ? (profile.code <= 1 ? 7.4 : 3.8) : 0,
    precipitationMm: profile.code >= 61 ? 2.6 : profile.code === 95 ? 5.2 : 0,
    rainProbability: hourly[0]?.rainProbability ?? 20,
    weatherCode: profile.code,
    condition: mapped.condition,
    theme: mapped.theme as WeatherTheme,
    isDay: profile.isDay,
    cloudCover: profile.code === 0 ? 10 : profile.code <= 2 ? 42 : 88,
    sunrise,
    sunset,
    localTimeIso,
    timezone: location.timezone ?? 'UTC',
  };

  const aqGrade = gradeAirQuality(profile.aqi);
  const airQuality = {
    available: true,
    isSample: true,
    aqi: profile.aqi,
    level: aqGrade.level,
    levelColor: aqGrade.color,
    explanation: aqGrade.explanation,
    pm25: Number((profile.aqi * 0.28).toFixed(1)),
    pm10: Number((profile.aqi * 0.54).toFixed(1)),
    co: Number((220 + profile.aqi * 3.1).toFixed(0)),
    no2: Number((12 + profile.aqi * 0.42).toFixed(1)),
    o3: Number((52 + profile.aqi * 0.35).toFixed(1)),
    updatedAt: localTimeIso,
  };

  return {
    location,
    current,
    hourly,
    daily,
    history,
    airQuality,
    alerts: deriveAlerts(current, hourly, daily),
    insights: buildInsights(current, hourly, daily, history, 'C'),
    recommendations: buildRecommendations(current, hourly, airQuality),
    isSampleData: true,
    dataSourceLabel: 'Sample Data · API Unavailable',
    fetchedAt: new Date().toISOString(),
  };
}
