import type {
  AirQualityData,
  DailyItem,
  HistoryDay,
  HourlyItem,
  LocationItem,
  WeatherBundle,
} from '../types/weather';
import {
  buildInsights,
  buildRecommendations,
  deriveAlerts,
  gradeAirQuality,
  mapWmoCode,
} from '../utils/weatherUtils';
import { PRESET_CITIES, createSampleWeatherBundle } from '../data/sampleWeather';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

const cache = new Map<string, { expires: number; data: WeatherBundle }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function searchLocations(query: string): Promise<LocationItem[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return PRESET_CITIES.slice(0, 6);

  try {
    const url = `${GEOCODING_URL}?name=${encodeURIComponent(trimmed)}&count=8&language=en&format=json`;
    const data = await fetchJsonWithTimeout<{
      results?: Array<{
        id: number;
        name: string;
        country?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
        timezone?: string;
      }>;
    }>(url, 6000);

    if (!data.results || data.results.length === 0) {
      return [];
    }

    return data.results.map((item) => ({
      id: `om-${item.id}`,
      name: item.name,
      country: item.country ?? 'Unknown',
      admin1: item.admin1,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone ?? 'auto',
    }));
  } catch {
    const lowered = trimmed.toLowerCase();
    return PRESET_CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(lowered) ||
        c.country.toLowerCase().includes(lowered)
    );
  }
}

function formatHourLabel(iso: string): string {
  const timePart = iso.includes('T') ? iso.split('T')[1] : iso;
  const hour = Number(timePart.slice(0, 2));
  if (Number.isNaN(hour)) return timePart.slice(0, 5);
  const h12 = hour % 12 || 12;
  return `${h12} ${hour >= 12 ? 'PM' : 'AM'}`;
}

export async function fetchWeatherBundle(location: LocationItem): Promise<WeatherBundle> {
  const cacheKey = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) {
    return { ...hit.data, location };
  }

  const forecastParams = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'surface_pressure',
      'pressure_msl',
      'wind_speed_10m',
      'wind_direction_10m',
      'visibility',
    ].join(','),
    hourly: [
      'temperature_2m',
      'precipitation_probability',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
      'is_day',
      'uv_index',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'sunrise',
      'sunset',
      'uv_index_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
    ].join(','),
    past_days: '7',
    forecast_days: '7',
    timezone: 'auto',
  });

  const aqParams = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: [
      'us_aqi',
      'pm10',
      'pm2_5',
      'carbon_monoxide',
      'nitrogen_dioxide',
      'ozone',
    ].join(','),
    timezone: 'auto',
  });

  try {
    const [forecastRaw, aqResult] = await Promise.all([
      fetchJsonWithTimeout<any>(`${FORECAST_URL}?${forecastParams.toString()}`, 9000),
      fetchJsonWithTimeout<any>(`${AIR_QUALITY_URL}?${aqParams.toString()}`, 7000).catch(() => null),
    ]);

    const c = forecastRaw.current;
    const isDay = c.is_day === 1;
    const code = Number(c.weather_code ?? 0);
    const mapped = mapWmoCode(code, isDay);

    const hourlyTimes: string[] = forecastRaw.hourly?.time ?? [];
    const currentHourPrefix = String(c.time ?? '').slice(0, 13);
    let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
    if (startIdx < 0) startIdx = Math.max(0, hourlyTimes.length - 168);

    const hourly: HourlyItem[] = hourlyTimes
      .slice(startIdx, startIdx + 24)
      .map((timeIso, offset) => {
        const i = startIdx + offset;
        const hCode = Number(forecastRaw.hourly.weather_code?.[i] ?? code);
        const hIsDay = (forecastRaw.hourly.is_day?.[i] ?? 1) === 1;
        return {
          timeIso,
          label: offset === 0 ? 'Now' : formatHourLabel(timeIso),
          temperatureC: Number(forecastRaw.hourly.temperature_2m?.[i] ?? c.temperature_2m),
          weatherCode: hCode,
          condition: mapWmoCode(hCode, hIsDay).condition,
          isDay: hIsDay,
          rainProbability: Number(forecastRaw.hourly.precipitation_probability?.[i] ?? 0),
          windSpeedKmh: Number(forecastRaw.hourly.wind_speed_10m?.[i] ?? c.wind_speed_10m),
          precipitationMm: Number(forecastRaw.hourly.precipitation?.[i] ?? 0),
        };
      });

    const dailyTimes: string[] = forecastRaw.daily?.time ?? [];
    const todayDate = String(c.time ?? '').slice(0, 10);
    const todayIdx = Math.max(
      0,
      dailyTimes.findIndex((d) => d >= todayDate)
    );

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const formatDayObj = (iso: string) => {
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      return {
        dayName: dayNames[dt.getDay()],
        shortDate: `${monthNames[dt.getMonth()]} ${dt.getDate()}`,
      };
    };

    const daily: DailyItem[] = dailyTimes
      .slice(todayIdx, todayIdx + 7)
      .map((dateIso, idx) => {
        const i = todayIdx + idx;
        const dCode = Number(forecastRaw.daily.weather_code?.[i] ?? 0);
        const f = formatDayObj(dateIso);
        return {
          dateIso,
          dayName: idx === 0 ? 'Today' : f.dayName,
          shortDate: f.shortDate,
          weatherCode: dCode,
          condition: mapWmoCode(dCode, true).condition,
          tempMaxC: Number(forecastRaw.daily.temperature_2m_max?.[i] ?? 0),
          tempMinC: Number(forecastRaw.daily.temperature_2m_min?.[i] ?? 0),
          rainProbability: Number(forecastRaw.daily.precipitation_probability_max?.[i] ?? 0),
          precipitationSumMm: Number(forecastRaw.daily.precipitation_sum?.[i] ?? 0),
          windSpeedMaxKmh: Number(forecastRaw.daily.wind_speed_10m_max?.[i] ?? 0),
          sunrise: String(forecastRaw.daily.sunrise?.[i] ?? `${dateIso}T06:00`),
          sunset: String(forecastRaw.daily.sunset?.[i] ?? `${dateIso}T18:00`),
          uvIndexMax: Number(forecastRaw.daily.uv_index_max?.[i] ?? 0),
        };
      });

    const history: HistoryDay[] = dailyTimes
      .slice(Math.max(0, todayIdx - 7), todayIdx)
      .map((dateIso, idx) => {
        const i = Math.max(0, todayIdx - 7) + idx;
        const hCode = Number(forecastRaw.daily.weather_code?.[i] ?? 0);
        const f = formatDayObj(dateIso);
        return {
          dateIso,
          dayLabel: `${f.dayName} ${dateIso.slice(8, 10)}`,
          tempMaxC: Number(forecastRaw.daily.temperature_2m_max?.[i] ?? 0),
          tempMinC: Number(forecastRaw.daily.temperature_2m_min?.[i] ?? 0),
          precipitationMm: Number(forecastRaw.daily.precipitation_sum?.[i] ?? 0),
          windSpeedMaxKmh: Number(forecastRaw.daily.wind_speed_10m_max?.[i] ?? 0),
          weatherCode: hCode,
          condition: mapWmoCode(hCode, true).condition,
        };
      });

    const currentUv = Number(forecastRaw.hourly?.uv_index?.[startIdx] ?? (isDay ? daily[0]?.uvIndexMax ?? 0 : 0));
    const current = {
      temperatureC: Number(c.temperature_2m ?? 0),
      feelsLikeC: Number(c.apparent_temperature ?? c.temperature_2m ?? 0),
      humidity: Number(c.relative_humidity_2m ?? 0),
      windSpeedKmh: Number(c.wind_speed_10m ?? 0),
      windDirectionDeg: Number(c.wind_direction_10m ?? 0),
      pressureHpa: Number(c.pressure_msl ?? c.surface_pressure ?? 1013),
      visibilityKm: Number(((c.visibility ?? 10000) / 1000).toFixed(1)),
      uvIndex: Number(currentUv.toFixed(1)),
      precipitationMm: Number(c.precipitation ?? 0),
      rainProbability: hourly[0]?.rainProbability ?? 0,
      weatherCode: code,
      condition: mapped.condition,
      theme: mapped.theme,
      isDay,
      cloudCover: Number(c.cloud_cover ?? 0),
      sunrise: daily[0]?.sunrise ?? `${todayDate}T06:00`,
      sunset: daily[0]?.sunset ?? `${todayDate}T18:00`,
      localTimeIso: String(c.time ?? new Date().toISOString()),
      timezone: String(forecastRaw.timezone ?? location.timezone ?? 'UTC'),
    };

    let airQuality: AirQualityData;
    if (aqResult?.current && typeof aqResult.current.us_aqi === 'number') {
      const aqi = Math.round(aqResult.current.us_aqi);
      const graded = gradeAirQuality(aqi);
      airQuality = {
        available: true,
        isSample: false,
        aqi,
        level: graded.level,
        levelColor: graded.color,
        explanation: graded.explanation,
        pm25: Number(aqResult.current.pm2_5 ?? 0),
        pm10: Number(aqResult.current.pm10 ?? 0),
        co: Number(aqResult.current.carbon_monoxide ?? 0),
        no2: Number(aqResult.current.nitrogen_dioxide ?? 0),
        o3: Number(aqResult.current.ozone ?? 0),
        updatedAt: aqResult.current.time,
      };
    } else {
      airQuality = {
        available: false,
        isSample: false,
        aqi: 0,
        level: 'Unavailable',
        levelColor: '#94a3b8',
        explanation: 'Real-time air quality data is currently unavailable for this location.',
        pm25: 0,
        pm10: 0,
        co: 0,
        no2: 0,
        o3: 0,
      };
    }

    const bundle: WeatherBundle = {
      location: {
        ...location,
        timezone: current.timezone,
      },
      current,
      hourly,
      daily,
      history,
      airQuality,
      alerts: deriveAlerts(current, hourly, daily),
      insights: buildInsights(current, hourly, daily, history, 'C'),
      recommendations: buildRecommendations(current, hourly, airQuality),
      isSampleData: false,
      dataSourceLabel: 'Live · Open-Meteo API',
      fetchedAt: new Date().toISOString(),
    };

    cache.set(cacheKey, { expires: Date.now() + CACHE_TTL_MS, data: bundle });
    return bundle;
  } catch {
    return createSampleWeatherBundle(location);
  }
}
