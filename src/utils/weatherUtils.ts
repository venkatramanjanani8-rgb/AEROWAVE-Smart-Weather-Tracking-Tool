import type {
  AirQualityData,
  CurrentWeather,
  DailyItem,
  HistoryDay,
  HourlyItem,
  TempUnit,
  WeatherAlert,
  WeatherInsight,
  WeatherTheme,
  WindUnit,
} from '../types/weather';

export function convertTemp(tempC: number, unit: TempUnit): number {
  if (unit === 'F') {
    return (tempC * 9) / 5 + 32;
  }
  return tempC;
}

export function formatTemp(tempC: number, unit: TempUnit, withUnit = true): string {
  const val = Math.round(convertTemp(tempC, unit));
  return withUnit ? `${val}°${unit}` : `${val}°`;
}

export function convertWind(kmh: number, unit: WindUnit): number {
  if (unit === 'mph') return kmh * 0.621371;
  if (unit === 'm/s') return kmh / 3.6;
  return kmh;
}

export function formatWind(kmh: number, unit: WindUnit): string {
  const val = convertWind(kmh, unit);
  return `${unit === 'm/s' ? val.toFixed(1) : Math.round(val)} ${unit}`;
}

export function windDirectionLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8];
}

export function mapWmoCode(
  code: number,
  isDay: boolean
): { condition: string; theme: WeatherTheme; iconKey: string } {
  if (code === 0) {
    return {
      condition: isDay ? 'Clear sky' : 'Clear night',
      theme: isDay ? 'sunny' : 'night',
      iconKey: isDay ? 'sun' : 'moon',
    };
  }
  if (code === 1) {
    return {
      condition: isDay ? 'Mostly clear' : 'Mostly clear night',
      theme: isDay ? 'sunny' : 'night',
      iconKey: isDay ? 'sun-cloud' : 'moon-cloud',
    };
  }
  if (code === 2) {
    return {
      condition: 'Partly cloudy',
      theme: isDay ? 'cloudy' : 'night',
      iconKey: isDay ? 'sun-cloud' : 'moon-cloud',
    };
  }
  if (code === 3) {
    return {
      condition: 'Overcast',
      theme: isDay ? 'cloudy' : 'night',
      iconKey: 'cloud',
    };
  }
  if (code === 45 || code === 48) {
    return {
      condition: code === 48 ? 'Rime fog' : 'Atmospheric fog',
      theme: 'cloudy',
      iconKey: 'fog',
    };
  }
  if (code >= 51 && code <= 57) {
    return {
      condition: code >= 56 ? 'Freezing drizzle' : 'Light drizzle',
      theme: 'rain',
      iconKey: 'drizzle',
    };
  }
  if (code >= 61 && code <= 67) {
    return {
      condition:
        code === 65 ? 'Heavy rain' : code >= 66 ? 'Freezing rain' : 'Rain showers',
      theme: 'rain',
      iconKey: 'rain',
    };
  }
  if (code >= 71 && code <= 77) {
    return {
      condition: code === 75 ? 'Heavy snow' : code === 77 ? 'Snow grains' : 'Snowfall',
      theme: 'snow',
      iconKey: 'snow',
    };
  }
  if (code >= 80 && code <= 82) {
    return {
      condition: code === 82 ? 'Torrential showers' : 'Passing rain showers',
      theme: 'rain',
      iconKey: 'rain',
    };
  }
  if (code === 85 || code === 86) {
    return {
      condition: 'Snow showers',
      theme: 'snow',
      iconKey: 'snow',
    };
  }
  if (code >= 95 && code <= 99) {
    return {
      condition: code === 95 ? 'Thunderstorm' : 'Thunderstorm with hail',
      theme: 'thunderstorm',
      iconKey: 'storm',
    };
  }
  return {
    condition: 'Variable sky',
    theme: isDay ? 'cloudy' : 'night',
    iconKey: 'cloud',
  };
}

export function gradeAirQuality(aqi: number): {
  level: string;
  color: string;
  explanation: string;
} {
  if (aqi <= 50) {
    return {
      level: 'Good',
      color: '#34d399',
      explanation: 'Air quality is clean and poses minimal risk for outdoor activities.',
    };
  }
  if (aqi <= 100) {
    return {
      level: 'Moderate',
      color: '#facc15',
      explanation: 'Acceptable overall. Unusually sensitive individuals should monitor symptoms.',
    };
  }
  if (aqi <= 150) {
    return {
      level: 'Sensitive',
      color: '#fb923c',
      explanation: 'Sensitive groups may experience irritation; reduce prolonged outdoor exertion.',
    };
  }
  if (aqi <= 200) {
    return {
      level: 'Unhealthy',
      color: '#f87171',
      explanation: 'Everyone may begin to feel effects. Consider wearing a mask outdoors.',
    };
  }
  if (aqi <= 300) {
    return {
      level: 'Very Unhealthy',
      color: '#c084fc',
      explanation: 'Health alert: avoid strenuous outdoor exposure and keep windows closed.',
    };
  }
  return {
    level: 'Hazardous',
    color: '#fb7185',
    explanation: 'Serious health conditions possible. Remain indoors with filtered air.',
  };
}

export function getUvLabel(uv: number): string {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very high';
  return 'Extreme';
}

export function getVisibilityLabel(km: number): string {
  if (km >= 10) return 'Crystal clear';
  if (km >= 6) return 'Good visibility';
  if (km >= 3) return 'Hazy';
  return 'Reduced';
}

export function deriveAlerts(
  current: CurrentWeather,
  hourly: HourlyItem[],
  daily: DailyItem[]
): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];
  const next12 = hourly.slice(0, 12);
  const maxRainProb = Math.max(current.rainProbability, ...next12.map((h) => h.rainProbability), 0);
  const maxWind = Math.max(current.windSpeedKmh, ...next12.map((h) => h.windSpeedKmh), 0);
  const hasStorm =
    current.weatherCode >= 95 || next12.some((h) => h.weatherCode >= 95);
  const hasSnow =
    (current.weatherCode >= 71 && current.weatherCode <= 77) ||
    current.weatherCode === 85 ||
    current.weatherCode === 86;
  const todayMax = daily[0]?.tempMaxC ?? current.temperatureC;
  const todayMin = daily[0]?.tempMinC ?? current.temperatureC;

  if (hasStorm) {
    alerts.push({
      id: 'storm-advisory',
      severity: 'severe',
      title: 'Thunderstorm activity detected',
      category: 'Storm',
      description:
        'Forecast data indicates convective storm conditions within the next 12 hours.',
      recommendation: 'Move indoors, avoid open ridges or tall trees, and unplug sensitive gear.',
      source: 'derived',
    });
  }

  if (maxRainProb >= 70 || current.precipitationMm >= 4) {
    alerts.push({
      id: 'heavy-rain',
      severity: current.precipitationMm >= 8 ? 'warning' : 'advisory',
      title: 'Elevated rainfall probability',
      category: 'Rain',
      description: `Rain chance reaches ${Math.round(maxRainProb)}% over the upcoming 12-hour window.`,
      recommendation: 'Carry waterproof gear and allow extra travel time for slick roads.',
      source: 'derived',
    });
  }

  if (maxWind >= 40) {
    alerts.push({
      id: 'strong-wind',
      severity: maxWind >= 60 ? 'warning' : 'advisory',
      title: 'Strong surface winds expected',
      category: 'Wind',
      description: `Wind speeds peak near ${Math.round(maxWind)} km/h during the forecast period.`,
      recommendation: 'Secure loose outdoor items and anticipate crosswinds when driving.',
      source: 'derived',
    });
  }

  if (todayMax >= 35) {
    alerts.push({
      id: 'extreme-heat',
      severity: todayMax >= 39 ? 'severe' : 'warning',
      title: 'High heat advisory',
      category: 'Temperature',
      description: `Daytime highs approach ${Math.round(todayMax)}°C, raising heat-stress risk.`,
      recommendation: 'Hydrate frequently and schedule strenuous tasks outside midday hours.',
      source: 'derived',
    });
  } else if (todayMin <= 0) {
    alerts.push({
      id: 'freeze-advisory',
      severity: 'advisory',
      title: 'Sub-freezing temperatures',
      category: 'Temperature',
      description: `Overnight lows dip to ${Math.round(todayMin)}°C; frost or black ice is possible.`,
      recommendation: 'Dress in insulated layers and protect exposed pipes and plants.',
      source: 'derived',
    });
  }

  if (hasSnow) {
    alerts.push({
      id: 'snow-advisory',
      severity: 'advisory',
      title: 'Active snowfall conditions',
      category: 'Snow',
      description: 'Snow codes are active in the current atmospheric readout.',
      recommendation: 'Reduce driving speed and check surface conditions before departure.',
      source: 'derived',
    });
  }

  return alerts;
}

export function buildInsights(
  current: CurrentWeather,
  hourly: HourlyItem[],
  daily: DailyItem[],
  history: HistoryDay[],
  tempUnit: TempUnit
): WeatherInsight[] {
  const insights: WeatherInsight[] = [];
  const yesterday = history[history.length - 1];
  const tomorrow = daily[1];
  const next8 = hourly.slice(1, 9);

  if (yesterday) {
    const diff = current.temperatureC - yesterday.tempMaxC;
    if (Math.abs(diff) >= 1.5) {
      const displayDiff = Math.round(
        tempUnit === 'F' ? Math.abs(diff) * 1.8 : Math.abs(diff)
      );
      insights.push({
        id: 'vs-yesterday',
        title:
          diff > 0
            ? `Running warmer than yesterday (+${displayDiff}°${tempUnit})`
            : `Cooler than yesterday (-${displayDiff}°${tempUnit})`,
        detail:
          diff > 0
            ? 'Warm advection is lifting daytime temperatures above the previous peak.'
            : 'Fresher air has settled in compared with yesterday’s high.',
        tone: diff > 0 ? 'warm' : 'cool',
      });
    } else {
      insights.push({
        id: 'vs-yesterday-steady',
        title: 'Thermal profile matches yesterday',
        detail: 'Temperatures are tracking within a narrow band of the previous day.',
        tone: 'neutral',
      });
    }
  }

  const upcomingRainHour = next8.find((h) => h.rainProbability >= 55);
  if (upcomingRainHour) {
    insights.push({
      id: 'rain-window',
      title: `Rain likely around ${upcomingRainHour.label}`,
      detail: `Probability rises to ${Math.round(upcomingRainHour.rainProbability)}% with ${upcomingRainHour.precipitationMm.toFixed(1)} mm projected.`,
      tone: 'rain',
    });
  } else {
    insights.push({
      id: 'dry-window',
      title: 'Mostly dry for the next 8 hours',
      detail: 'Precipitation probability stays subdued through the immediate window.',
      tone: 'neutral',
    });
  }

  const maxNextWind = Math.max(...next8.map((h) => h.windSpeedKmh), current.windSpeedKmh);
  if (maxNextWind - current.windSpeedKmh >= 8) {
    insights.push({
      id: 'wind-trend',
      title: 'Wind speeds are building later today',
      detail: `Expect gusts to step up from ${Math.round(current.windSpeedKmh)} km/h toward ${Math.round(maxNextWind)} km/h.`,
      tone: 'wind',
    });
  }

  if (tomorrow) {
    const delta = tomorrow.tempMaxC - (daily[0]?.tempMaxC ?? current.temperatureC);
    if (Math.abs(delta) >= 2) {
      const d = Math.round(tempUnit === 'F' ? Math.abs(delta) * 1.8 : Math.abs(delta));
      insights.push({
        id: 'tomorrow-shift',
        title: delta < 0 ? `Tomorrow trends cooler (-${d}°${tempUnit})` : `Tomorrow warms up (+${d}°${tempUnit})`,
        detail: `Forecast condition for ${tomorrow.dayName}: ${tomorrow.condition}.`,
        tone: delta < 0 ? 'cool' : 'warm',
      });
    }
  }

  return insights.slice(0, 4);
}

export function buildRecommendations(
  current: CurrentWeather,
  hourly: HourlyItem[],
  airQuality: AirQualityData
): string[] {
  const recs: string[] = [];
  const next12Rain = Math.max(
    current.rainProbability,
    ...hourly.slice(0, 12).map((h) => h.rainProbability),
    0
  );

  if (next12Rain >= 45 || current.precipitationMm > 0.3) {
    recs.push('Bring a compact umbrella or waterproof shell for passing showers.');
  }
  if (current.temperatureC >= 28) {
    recs.push('Opt for breathable, light clothing and carry water during peak afternoon sun.');
  } else if (current.temperatureC <= 10) {
    recs.push('Layer with a warm jacket and insulated outer shell for chilly airflow.');
  } else {
    recs.push('Comfortable mild range — a light pullover handles morning and evening shifts.');
  }
  if (current.uvIndex >= 6 && current.isDay) {
    recs.push('UV index is elevated; apply broad-spectrum SPF 30+ and wear sunglasses.');
  }
  if (current.windSpeedKmh >= 28) {
    recs.push('Expect brisk winds; a wind-resistant layer will improve outdoor comfort.');
  }
  if (airQuality.available && airQuality.aqi > 100) {
    recs.push('Air quality is reduced; consider indoor workouts and keeping windows shut.');
  }
  if (recs.length < 3) {
    recs.push('Conditions look balanced for outdoor walking, transit, or errands.');
  }
  return recs.slice(0, 4);
}

export function computeSunProgress(
  sunriseIso: string,
  sunsetIso: string,
  localTimeIso: string
): { percent: number; isDaytime: boolean; dayLengthLabel: string } {
  const parseMinutes = (iso: string): number => {
    const tPart = iso.includes('T') ? iso.split('T')[1] : iso;
    const [hStr, mStr] = tPart.split(':');
    return (Number(hStr) || 0) * 60 + (Number(mStr) || 0);
  };
  const sr = parseMinutes(sunriseIso);
  const ss = parseMinutes(sunsetIso);
  const now = parseMinutes(localTimeIso);
  const totalDay = Math.max(ss - sr, 1);
  const hrs = Math.floor(totalDay / 60);
  const mins = totalDay % 60;
  const pct = Math.max(0, Math.min(100, ((now - sr) / totalDay) * 100));
  return {
    percent: pct,
    isDaytime: now >= sr && now <= ss,
    dayLengthLabel: `${hrs}h ${mins}m`,
  };
}

export function formatClockLabel(iso: string): string {
  if (!iso) return '--:--';
  const timePart = iso.includes('T') ? iso.split('T')[1] : iso;
  const [hStr, mStr] = timePart.slice(0, 5).split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return timePart.slice(0, 5);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${mStr ?? '00'} ${suffix}`;
}

export function formatShareSummary(
  cityName: string,
  country: string,
  current: CurrentWeather,
  tempUnit: TempUnit,
  windUnit: WindUnit,
  isSample: boolean
): string {
  const tag = isSample ? ' (Sample Data)' : ' (Live Open-Meteo)';
  return [
    `AEROWAVE Weather Snapshot${tag}`,
    `${cityName}, ${country} — ${current.condition}`,
    `Temperature: ${formatTemp(current.temperatureC, tempUnit)} (Feels like ${formatTemp(current.feelsLikeC, tempUnit)})`,
    `Humidity: ${Math.round(current.humidity)}% · Wind: ${formatWind(current.windSpeedKmh, windUnit)} ${windDirectionLabel(current.windDirectionDeg)}`,
    `Pressure: ${Math.round(current.pressureHpa)} hPa · UV Index: ${current.uvIndex.toFixed(1)} · Rain Chance: ${Math.round(current.rainProbability)}%`,
  ].join('\n');
}
