package com.codtech.aerowave.model;

import java.util.List;

/**
 * Strongly typed domain records for the AEROWAVE Spring Boot backend.
 */
public final class WeatherModels {

    private WeatherModels() {}

    public record LocationResult(
            String id,
            String name,
            String country,
            String admin1,
            double latitude,
            double longitude,
            String timezone
    ) {}

    public record CurrentWeather(
            double temperatureC,
            double feelsLikeC,
            double humidity,
            double windSpeedKmh,
            double windDirectionDeg,
            double pressureHpa,
            double visibilityKm,
            double uvIndex,
            double precipitationMm,
            double rainProbability,
            int weatherCode,
            String condition,
            String theme,
            boolean isDay,
            double cloudCover,
            String sunrise,
            String sunset,
            String localTimeIso,
            String timezone
    ) {}

    public record HourlyForecastItem(
            String timeIso,
            String label,
            double temperatureC,
            int weatherCode,
            String condition,
            boolean isDay,
            double rainProbability,
            double windSpeedKmh,
            double precipitationMm
    ) {}

    public record DailyForecastItem(
            String dateIso,
            String dayName,
            String shortDate,
            int weatherCode,
            String condition,
            double tempMaxC,
            double tempMinC,
            double rainProbability,
            double precipitationSumMm,
            double windSpeedMaxKmh,
            String sunrise,
            String sunset,
            double uvIndexMax
    ) {}

    public record HistoryDay(
            String dateIso,
            String dayLabel,
            double tempMaxC,
            double tempMinC,
            double precipitationMm,
            double windSpeedMaxKmh,
            int weatherCode,
            String condition
    ) {}

    public record AirQualityData(
            boolean available,
            boolean isSample,
            int aqi,
            String level,
            String levelColor,
            String explanation,
            double pm25,
            double pm10,
            double co,
            double no2,
            double o3,
            String updatedAt
    ) {}

    public record WeatherAlert(
            String id,
            String severity,
            String title,
            String category,
            String description,
            String recommendation,
            String source
    ) {}

    public record WeatherInsight(
            String id,
            String title,
            String detail,
            String tone
    ) {}

    public record WeatherResponse(
            LocationResult location,
            CurrentWeather current,
            List<HourlyForecastItem> hourly,
            List<DailyForecastItem> daily,
            List<HistoryDay> history,
            AirQualityData airQuality,
            List<WeatherAlert> alerts,
            List<WeatherInsight> insights,
            List<String> recommendations,
            boolean isSampleData,
            String dataSourceLabel,
            String fetchedAt
    ) {}

    public record ApiErrorResponse(
            int status,
            String code,
            String message,
            String timestamp
    ) {}
}
