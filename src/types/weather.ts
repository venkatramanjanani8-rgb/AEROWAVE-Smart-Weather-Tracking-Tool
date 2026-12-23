export type WeatherTheme =
  | 'sunny'
  | 'rain'
  | 'cloudy'
  | 'thunderstorm'
  | 'snow'
  | 'night';

export type TempUnit = 'C' | 'F';
export type WindUnit = 'km/h' | 'mph' | 'm/s';

export type NavSection =
  | 'overview'
  | 'forecast'
  | 'map'
  | 'air-quality'
  | 'alerts'
  | 'saved'
  | 'settings';

export interface LocationItem {
  id: string;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface CurrentWeather {
  temperatureC: number;
  feelsLikeC: number;
  humidity: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  pressureHpa: number;
  visibilityKm: number;
  uvIndex: number;
  precipitationMm: number;
  rainProbability: number;
  weatherCode: number;
  condition: string;
  theme: WeatherTheme;
  isDay: boolean;
  cloudCover: number;
  sunrise: string;
  sunset: string;
  localTimeIso: string;
  timezone: string;
}

export interface HourlyItem {
  timeIso: string;
  label: string;
  temperatureC: number;
  weatherCode: number;
  condition: string;
  isDay: boolean;
  rainProbability: number;
  windSpeedKmh: number;
  precipitationMm: number;
}

export interface DailyItem {
  dateIso: string;
  dayName: string;
  shortDate: string;
  weatherCode: number;
  condition: string;
  tempMaxC: number;
  tempMinC: number;
  rainProbability: number;
  precipitationSumMm: number;
  windSpeedMaxKmh: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
}

export interface HistoryDay {
  dateIso: string;
  dayLabel: string;
  tempMaxC: number;
  tempMinC: number;
  precipitationMm: number;
  windSpeedMaxKmh: number;
  weatherCode: number;
  condition: string;
}

export interface AirQualityData {
  available: boolean;
  isSample: boolean;
  aqi: number;
  level: string;
  levelColor: string;
  explanation: string;
  pm25: number;
  pm10: number;
  co: number;
  no2: number;
  o3: number;
  updatedAt?: string;
}

export interface WeatherAlert {
  id: string;
  severity: 'info' | 'advisory' | 'warning' | 'severe';
  title: string;
  category: string;
  description: string;
  recommendation: string;
  source: 'derived' | 'official';
}

export interface WeatherInsight {
  id: string;
  title: string;
  detail: string;
  tone: 'neutral' | 'warm' | 'cool' | 'rain' | 'wind';
}

export interface WeatherBundle {
  location: LocationItem;
  current: CurrentWeather;
  hourly: HourlyItem[];
  daily: DailyItem[];
  history: HistoryDay[];
  airQuality: AirQualityData;
  alerts: WeatherAlert[];
  insights: WeatherInsight[];
  recommendations: string[];
  isSampleData: boolean;
  dataSourceLabel: string;
  fetchedAt: string;
}

export interface UserSettings {
  tempUnit: TempUnit;
  windUnit: WindUnit;
  autoWeatherTheme: boolean;
  manualTheme: WeatherTheme;
  defaultCityId: string;
  animationsEnabled: boolean;
  reducedMotion: boolean;
  inAppAlerts: {
    heavyRain: boolean;
    extremeHeat: boolean;
    highWind: boolean;
    thunderstorm: boolean;
    poorAqi: boolean;
  };
}
