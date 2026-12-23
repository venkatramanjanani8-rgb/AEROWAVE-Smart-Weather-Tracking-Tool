package com.codtech.aerowave.service;

import org.springframework.stereotype.Component;

/**
 * Maps WMO weather interpretation codes from Open-Meteo to human labels and dynamic themes.
 */
@Component
public class WeatherCodeMapper {

    public record MappedWeather(String condition, String theme) {}

    public MappedWeather map(int code, boolean isDay) {
        return switch (code) {
            case 0 -> new MappedWeather(isDay ? "Clear sky" : "Clear night", isDay ? "sunny" : "night");
            case 1 -> new MappedWeather(isDay ? "Mostly clear" : "Mostly clear night", isDay ? "sunny" : "night");
            case 2 -> new MappedWeather("Partly cloudy", isDay ? "cloudy" : "night");
            case 3 -> new MappedWeather("Overcast", isDay ? "cloudy" : "night");
            case 45 -> new MappedWeather("Atmospheric fog", "cloudy");
            case 48 -> new MappedWeather("Rime fog", "cloudy");
            case 51, 53, 55 -> new MappedWeather("Light drizzle", "rain");
            case 56, 57 -> new MappedWeather("Freezing drizzle", "rain");
            case 61, 63 -> new MappedWeather("Rain showers", "rain");
            case 65 -> new MappedWeather("Heavy rain", "rain");
            case 66, 67 -> new MappedWeather("Freezing rain", "rain");
            case 71, 73 -> new MappedWeather("Snowfall", "snow");
            case 75 -> new MappedWeather("Heavy snow", "snow");
            case 77 -> new MappedWeather("Snow grains", "snow");
            case 80, 81 -> new MappedWeather("Passing rain showers", "rain");
            case 82 -> new MappedWeather("Torrential showers", "rain");
            case 85, 86 -> new MappedWeather("Snow showers", "snow");
            case 95 -> new MappedWeather("Thunderstorm", "thunderstorm");
            case 96, 99 -> new MappedWeather("Thunderstorm with hail", "thunderstorm");
            default -> new MappedWeather("Variable sky", isDay ? "cloudy" : "night");
        };
    }

    public record AqiGrade(String level, String color, String explanation) {}

    public AqiGrade gradeAqi(int aqi) {
        if (aqi <= 50) {
            return new AqiGrade("Good", "#34d399",
                    "Air quality is clean and poses minimal risk for outdoor activities.");
        }
        if (aqi <= 100) {
            return new AqiGrade("Moderate", "#facc15",
                    "Acceptable overall. Unusually sensitive individuals should monitor symptoms.");
        }
        if (aqi <= 150) {
            return new AqiGrade("Sensitive", "#fb923c",
                    "Sensitive groups may experience irritation; reduce prolonged outdoor exertion.");
        }
        if (aqi <= 200) {
            return new AqiGrade("Unhealthy", "#f87171",
                    "Everyone may begin to feel effects. Consider wearing a mask outdoors.");
        }
        if (aqi <= 300) {
            return new AqiGrade("Very Unhealthy", "#c084fc",
                    "Health alert: avoid strenuous outdoor exposure and keep windows closed.");
        }
        return new AqiGrade("Hazardous", "#fb7185",
                "Serious health conditions possible. Remain indoors with filtered air.");
    }
}
