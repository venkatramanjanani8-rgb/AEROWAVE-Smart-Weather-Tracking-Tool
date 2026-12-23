package com.codtech.aerowave.service;

import com.codtech.aerowave.model.WeatherModels.AirQualityData;
import com.codtech.aerowave.model.WeatherModels.CurrentWeather;
import com.codtech.aerowave.model.WeatherModels.DailyForecastItem;
import com.codtech.aerowave.model.WeatherModels.HistoryDay;
import com.codtech.aerowave.model.WeatherModels.HourlyForecastItem;
import com.codtech.aerowave.model.WeatherModels.WeatherAlert;
import com.codtech.aerowave.model.WeatherModels.WeatherInsight;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Generates condition-derived alerts, smart weather insights, and clothing/travel recommendations.
 */
@Service
public class WeatherInsightsService {

    public List<WeatherAlert> deriveAlerts(
            CurrentWeather current,
            List<HourlyForecastItem> hourly,
            List<DailyForecastItem> daily) {
        List<WeatherAlert> alerts = new ArrayList<>();
        List<HourlyForecastItem> next12 = hourly.subList(0, Math.min(12, hourly.size()));

        double maxRainProb = current.rainProbability();
        double maxWind = current.windSpeedKmh();
        boolean hasStorm = current.weatherCode() >= 95;

        for (HourlyForecastItem h : next12) {
            if (h.rainProbability() > maxRainProb) maxRainProb = h.rainProbability();
            if (h.windSpeedKmh() > maxWind) maxWind = h.windSpeedKmh();
            if (h.weatherCode() >= 95) hasStorm = true;
        }

        boolean hasSnow = (current.weatherCode() >= 71 && current.weatherCode() <= 77)
                || current.weatherCode() == 85 || current.weatherCode() == 86;
        double todayMax = daily.isEmpty() ? current.temperatureC() : daily.get(0).tempMaxC();
        double todayMin = daily.isEmpty() ? current.temperatureC() : daily.get(0).tempMinC();

        if (hasStorm) {
            alerts.add(new WeatherAlert(
                    "storm-advisory", "severe", "Thunderstorm activity detected", "Storm",
                    "Forecast data indicates convective storm conditions within the next 12 hours.",
                    "Move indoors, avoid open ridges or tall trees, and unplug sensitive gear.",
                    "derived"));
        }
        if (maxRainProb >= 70 || current.precipitationMm() >= 4.0) {
            alerts.add(new WeatherAlert(
                    "heavy-rain", current.precipitationMm() >= 8.0 ? "warning" : "advisory",
                    "Elevated rainfall probability", "Rain",
                    "Rain chance reaches " + Math.round(maxRainProb) + "% over the upcoming 12-hour window.",
                    "Carry waterproof gear and allow extra travel time for slick roads.",
                    "derived"));
        }
        if (maxWind >= 40.0) {
            alerts.add(new WeatherAlert(
                    "strong-wind", maxWind >= 60.0 ? "warning" : "advisory",
                    "Strong surface winds expected", "Wind",
                    "Wind speeds peak near " + Math.round(maxWind) + " km/h during the forecast period.",
                    "Secure loose outdoor items and anticipate crosswinds when driving.",
                    "derived"));
        }
        if (todayMax >= 35.0) {
            alerts.add(new WeatherAlert(
                    "extreme-heat", todayMax >= 39.0 ? "severe" : "warning",
                    "High heat advisory", "Temperature",
                    "Daytime highs approach " + Math.round(todayMax) + "°C, raising heat-stress risk.",
                    "Hydrate frequently and schedule strenuous tasks outside midday hours.",
                    "derived"));
        } else if (todayMin <= 0.0) {
            alerts.add(new WeatherAlert(
                    "freeze-advisory", "advisory", "Sub-freezing temperatures", "Temperature",
                    "Overnight lows dip to " + Math.round(todayMin) + "°C; frost or black ice is possible.",
                    "Dress in insulated layers and protect exposed pipes and plants.",
                    "derived"));
        }
        if (hasSnow) {
            alerts.add(new WeatherAlert(
                    "snow-advisory", "advisory", "Active snowfall conditions", "Snow",
                    "Snow codes are active in the current atmospheric readout.",
                    "Reduce driving speed and check surface conditions before departure.",
                    "derived"));
        }
        return alerts;
    }

    public List<WeatherInsight> buildInsights(
            CurrentWeather current,
            List<HourlyForecastItem> hourly,
            List<DailyForecastItem> daily,
            List<HistoryDay> history) {
        List<WeatherInsight> insights = new ArrayList<>();

        if (!history.isEmpty()) {
            HistoryDay yesterday = history.get(history.size() - 1);
            double diff = current.temperatureC() - yesterday.tempMaxC();
            if (Math.abs(diff) >= 1.5) {
                long d = Math.round(Math.abs(diff));
                insights.add(new WeatherInsight(
                        "vs-yesterday",
                        diff > 0 ? "Today is warmer than yesterday (+" + d + "°C)"
                                : "Today is cooler than yesterday (-" + d + "°C)",
                        diff > 0 ? "Warm airflow is lifting daytime readings above the previous peak."
                                : "Fresher air has settled in compared with yesterday's peak.",
                        diff > 0 ? "warm" : "cool"));
            } else {
                insights.add(new WeatherInsight(
                        "vs-yesterday-steady",
                        "Thermal profile matches yesterday",
                        "Temperatures are tracking within a narrow band of the previous day.",
                        "neutral"));
            }
        }

        List<HourlyForecastItem> next8 = hourly.size() > 1
                ? hourly.subList(1, Math.min(9, hourly.size()))
                : List.of();
        HourlyForecastItem rainHour = next8.stream()
                .filter(h -> h.rainProbability() >= 55)
                .findFirst()
                .orElse(null);

        if (rainHour != null) {
            insights.add(new WeatherInsight(
                    "rain-expected",
                    "Rain is expected around " + rainHour.label(),
                    "Probability reaches " + Math.round(rainHour.rainProbability()) + "% with "
                            + String.format("%.1f mm projected.", rainHour.precipitationMm()),
                    "rain"));
        } else {
            insights.add(new WeatherInsight(
                    "dry-window",
                    "Mostly dry for the next 8 hours",
                    "Precipitation probability stays subdued through the immediate window.",
                    "neutral"));
        }

        double maxWind = next8.stream().mapToDouble(HourlyForecastItem::windSpeedKmh).max().orElse(current.windSpeedKmh());
        if (maxWind - current.windSpeedKmh() >= 8.0) {
            insights.add(new WeatherInsight(
                    "wind-increasing",
                    "Wind speeds are increasing later today",
                    "Expect breezes to pick up toward " + Math.round(maxWind) + " km/h.",
                    "wind"));
        }

        if (daily.size() > 1) {
            double delta = daily.get(1).tempMaxC() - daily.get(0).tempMaxC();
            if (Math.abs(delta) >= 2.0) {
                long d = Math.round(Math.abs(delta));
                insights.add(new WeatherInsight(
                        "tomorrow-shift",
                        delta < 0 ? "Tomorrow will be cooler (-" + d + "°C)"
                                : "Tomorrow will be warmer (+" + d + "°C)",
                        "Forecast condition: " + daily.get(1).condition() + ".",
                        delta < 0 ? "cool" : "warm"));
            }
        }

        return insights;
    }

    public List<String> buildRecommendations(
            CurrentWeather current,
            List<HourlyForecastItem> hourly,
            AirQualityData aq) {
        List<String> recs = new ArrayList<>();
        double maxRain = current.rainProbability();
        for (int i = 0; i < Math.min(12, hourly.size()); i++) {
            maxRain = Math.max(maxRain, hourly.get(i).rainProbability());
        }
        if (maxRain >= 45 || current.precipitationMm() > 0.3) {
            recs.add("Carry a compact umbrella or waterproof shell for passing showers.");
        }
        if (current.temperatureC() >= 28) {
            recs.add("Wear lighter breathable clothing and stay hydrated during peak afternoon hours.");
        } else if (current.temperatureC() <= 10) {
            recs.add("Layer up with an insulated jacket for cool surface conditions.");
        } else {
            recs.add("Mild conditions — a light pullover handles morning and evening transitions.");
        }
        if (current.uvIndex() >= 6 && current.isDay()) {
            recs.add("UV index is elevated; apply SPF 30+ sunscreen and wear sunglasses.");
        }
        if (current.windSpeedKmh() >= 28) {
            recs.add("Expect brisk winds; choose a wind-resistant outer layer.");
        }
        if (aq.available() && aq.aqi() > 100) {
            recs.add("Air quality is reduced; consider indoor exercise and keeping windows closed.");
        }
        if (recs.size() < 3) {
            recs.add("Balanced conditions for walking, commuting, or outdoor activities.");
        }
        return recs;
    }
}
