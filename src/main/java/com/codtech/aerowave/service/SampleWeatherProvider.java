package com.codtech.aerowave.service;

import com.codtech.aerowave.model.WeatherModels.AirQualityData;
import com.codtech.aerowave.model.WeatherModels.CurrentWeather;
import com.codtech.aerowave.model.WeatherModels.DailyForecastItem;
import com.codtech.aerowave.model.WeatherModels.HistoryDay;
import com.codtech.aerowave.model.WeatherModels.HourlyForecastItem;
import com.codtech.aerowave.model.WeatherModels.LocationResult;
import com.codtech.aerowave.model.WeatherModels.WeatherResponse;
import com.codtech.aerowave.service.WeatherCodeMapper.AqiGrade;
import com.codtech.aerowave.service.WeatherCodeMapper.MappedWeather;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;

/**
 * Provides clearly labeled sample demonstration data when Open-Meteo is unreachable.
 */
@Component
public class SampleWeatherProvider {

    private final WeatherCodeMapper mapper;
    private final WeatherInsightsService insightsService;

    public SampleWeatherProvider(WeatherCodeMapper mapper, WeatherInsightsService insightsService) {
        this.mapper = mapper;
        this.insightsService = insightsService;
    }

    public List<LocationResult> defaultCities() {
        return List.of(
                new LocationResult("bengaluru-in", "Bengaluru", "India", "Karnataka", 12.9716, 77.5946, "Asia/Kolkata"),
                new LocationResult("london-gb", "London", "United Kingdom", "England", 51.5072, -0.1276, "Europe/London"),
                new LocationResult("tokyo-jp", "Tokyo", "Japan", "Tokyo", 35.6762, 139.6503, "Asia/Tokyo"),
                new LocationResult("newyork-us", "New York", "United States", "New York", 40.7128, -74.0060, "America/New_York"),
                new LocationResult("reykjavik-is", "Reykjavik", "Iceland", "Capital Region", 64.1466, -21.9426, "Atlantic/Reykjavik"),
                new LocationResult("singapore-sg", "Singapore", "Singapore", "Central Singapore", 1.3521, 103.8198, "Asia/Singapore"),
                new LocationResult("dubai-ae", "Dubai", "United Arab Emirates", "Dubai", 25.2048, 55.2708, "Asia/Dubai"),
                new LocationResult("sydney-au", "Sydney", "Australia", "New South Wales", -33.8688, 151.2093, "Australia/Sydney")
        );
    }

    public WeatherResponse buildSampleResponse(LocationResult location) {
        LocalDate today = LocalDate.now();
        String baseDate = today.toString();
        double tempC = location.name().equalsIgnoreCase("Reykjavik") ? -1.8
                : location.name().equalsIgnoreCase("London") ? 11.2
                : location.name().equalsIgnoreCase("Dubai") ? 31.8
                : 24.6;
        int code = location.name().equalsIgnoreCase("London") ? 61
                : location.name().equalsIgnoreCase("Reykjavik") ? 73
                : location.name().equalsIgnoreCase("Singapore") ? 95
                : location.name().equalsIgnoreCase("Dubai") ? 0 : 2;
        boolean isDay = !location.name().equalsIgnoreCase("Tokyo");
        MappedWeather mw = mapper.map(code, isDay);

        List<HourlyForecastItem> hourly = new ArrayList<>();
        for (int i = 0; i < 24; i++) {
            int hour = (14 + i) % 24;
            int h12 = hour % 12 == 0 ? 12 : hour % 12;
            String label = i == 0 ? "Now" : h12 + (hour >= 12 ? " PM" : " AM");
            boolean hDay = hour >= 6 && hour <= 18;
            MappedWeather hmw = mapper.map(code, hDay);
            hourly.add(new HourlyForecastItem(
                    baseDate + "T" + String.format("%02d:00", hour),
                    label,
                    Math.round((tempC + Math.sin(i * 0.45) * 3.8) * 10.0) / 10.0,
                    code,
                    hmw.condition(),
                    hDay,
                    code >= 51 ? 72 : 18,
                    14 + (i % 5) * 2,
                    code >= 51 ? 1.8 : 0.0
            ));
        }

        List<DailyForecastItem> daily = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            LocalDate d = today.plusDays(i);
            int dCode = i == 3 ? 61 : i == 2 ? 0 : code;
            String dayName = i == 0 ? "Today" : d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            String shortDate = d.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + d.getDayOfMonth();
            daily.add(new DailyForecastItem(
                    d.toString(), dayName, shortDate, dCode, mapper.map(dCode, true).condition(),
                    tempC + 3.2 + Math.sin(i) * 1.8, tempC - 4.5 + Math.cos(i) * 1.2,
                    dCode >= 51 ? 70 : 18, dCode >= 51 ? 5.2 : 0.0,
                    16 + (i % 4) * 3, d + "T06:20", d + "T18:18", dCode == 0 ? 8.1 : 4.5
            ));
        }

        List<HistoryDay> history = new ArrayList<>();
        for (int i = 7; i >= 1; i--) {
            LocalDate d = today.minusDays(i);
            String lbl = d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + d.getDayOfMonth();
            history.add(new HistoryDay(
                    d.toString(), lbl, tempC + 2.0 + Math.cos(i), tempC - 4.8,
                    i == 4 ? 3.6 : 0.2, 15.0 + (i % 3) * 3, i == 4 ? 61 : 2,
                    mapper.map(i == 4 ? 61 : 2, true).condition()
            ));
        }

        CurrentWeather current = new CurrentWeather(
                tempC, tempC - 0.5, 64, 15, 225, 1015, 12.0,
                isDay ? 5.2 : 0.0, code >= 51 ? 2.4 : 0.0, hourly.get(0).rainProbability(),
                code, mw.condition(), mw.theme(), isDay, code == 0 ? 12 : 48,
                baseDate + "T06:20", baseDate + "T18:18",
                baseDate + (isDay ? "T14:30" : "T22:15"),
                location.timezone() != null ? location.timezone() : "UTC"
        );

        int aqiVal = 54;
        AqiGrade grade = mapper.gradeAqi(aqiVal);
        AirQualityData aq = new AirQualityData(
                true, true, aqiVal, grade.level(), grade.color(), grade.explanation(),
                14.2, 26.8, 340, 19.4, 62.5, current.localTimeIso()
        );

        return new WeatherResponse(
                location, current, hourly, daily, history, aq,
                insightsService.deriveAlerts(current, hourly, daily),
                insightsService.buildInsights(current, hourly, daily, history),
                insightsService.buildRecommendations(current, hourly, aq),
                true,
                "Sample Data · API Unavailable",
                Instant.now().toString()
        );
    }
}
