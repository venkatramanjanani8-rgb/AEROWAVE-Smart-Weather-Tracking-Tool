package com.codtech.aerowave.service;

import com.codtech.aerowave.exception.LocationNotFoundException;
import com.codtech.aerowave.model.WeatherModels.AirQualityData;
import com.codtech.aerowave.model.WeatherModels.CurrentWeather;
import com.codtech.aerowave.model.WeatherModels.DailyForecastItem;
import com.codtech.aerowave.model.WeatherModels.HistoryDay;
import com.codtech.aerowave.model.WeatherModels.HourlyForecastItem;
import com.codtech.aerowave.model.WeatherModels.LocationResult;
import com.codtech.aerowave.model.WeatherModels.WeatherResponse;
import com.codtech.aerowave.service.WeatherCodeMapper.AqiGrade;
import com.codtech.aerowave.service.WeatherCodeMapper.MappedWeather;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Integrates with Open-Meteo Forecast, Geocoding, and Air Quality APIs with Caffeine caching
 * and graceful sample fallback when upstream endpoints are unavailable.
 */
@Service
public class OpenMeteoService {

    private static final Logger log = LoggerFactory.getLogger(OpenMeteoService.class);

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final WeatherCodeMapper mapper;
    private final WeatherInsightsService insightsService;
    private final SampleWeatherProvider sampleProvider;

    private final String forecastUrl;
    private final String geocodingUrl;
    private final String airQualityUrl;

    public OpenMeteoService(
            RestTemplate restTemplate,
            ObjectMapper objectMapper,
            WeatherCodeMapper mapper,
            WeatherInsightsService insightsService,
            SampleWeatherProvider sampleProvider,
            @Value("${aerowave.api.forecast-url}") String forecastUrl,
            @Value("${aerowave.api.geocoding-url}") String geocodingUrl,
            @Value("${aerowave.api.air-quality-url}") String airQualityUrl) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.mapper = mapper;
        this.insightsService = insightsService;
        this.sampleProvider = sampleProvider;
        this.forecastUrl = forecastUrl;
        this.geocodingUrl = geocodingUrl;
        this.airQualityUrl = airQualityUrl;
    }

    @Cacheable(value = "geocoding", key = "#query.trim().toLowerCase()")
    public List<LocationResult> searchLocations(String query) {
        String trimmed = query == null ? "" : query.trim();
        if (trimmed.length() < 2) {
            return sampleProvider.defaultCities();
        }
        try {
            String uri = UriComponentsBuilder.fromHttpUrl(geocodingUrl)
                    .queryParam("name", trimmed)
                    .queryParam("count", 8)
                    .queryParam("language", "en")
                    .queryParam("format", "json")
                    .toUriString();
            String json = restTemplate.getForObject(uri, String.class);
            JsonNode root = objectMapper.readTree(json);
            JsonNode results = root.path("results");
            if (!results.isArray() || results.isEmpty()) {
                return List.of();
            }
            List<LocationResult> list = new ArrayList<>();
            for (JsonNode n : results) {
                list.add(new LocationResult(
                        "om-" + n.path("id").asText(),
                        n.path("name").asText("Unknown"),
                        n.path("country").asText("Unknown"),
                        n.path("admin1").asText(""),
                        n.path("latitude").asDouble(),
                        n.path("longitude").asDouble(),
                        n.path("timezone").asText("auto")
                ));
            }
            return list;
        } catch (Exception ex) {
            log.warn("Geocoding API failed for query '{}': {}", trimmed, ex.getMessage());
            String lower = trimmed.toLowerCase(Locale.ENGLISH);
            return sampleProvider.defaultCities().stream()
                    .filter(c -> c.name().toLowerCase(Locale.ENGLISH).contains(lower)
                            || c.country().toLowerCase(Locale.ENGLISH).contains(lower))
                    .toList();
        }
    }

    @Cacheable(value = "weather", key = "#lat + ',' + #lon")
    public WeatherResponse getWeather(double lat, double lon, String name, String country) {
        LocationResult loc = new LocationResult(
                String.format(Locale.ENGLISH, "%.2f,%.2f", lat, lon),
                name != null && !name.isBlank() ? name : "Selected Location",
                country != null && !country.isBlank() ? country : "",
                "",
                lat,
                lon,
                "auto"
        );
        try {
            String fUri = UriComponentsBuilder.fromHttpUrl(forecastUrl)
                    .queryParam("latitude", lat)
                    .queryParam("longitude", lon)
                    .queryParam("current", "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,pressure_msl,wind_speed_10m,wind_direction_10m,visibility")
                    .queryParam("hourly", "temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,is_day,uv_index")
                    .queryParam("daily", "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max")
                    .queryParam("past_days", 7)
                    .queryParam("forecast_days", 7)
                    .queryParam("timezone", "auto")
                    .toUriString();

            JsonNode fRoot = objectMapper.readTree(restTemplate.getForObject(fUri, String.class));
            JsonNode c = fRoot.path("current");
            boolean isDay = c.path("is_day").asInt(1) == 1;
            int code = c.path("weather_code").asInt(0);
            MappedWeather mapped = mapper.map(code, isDay);
            String currentTime = c.path("time").asText();
            String hourPrefix = currentTime.length() >= 13 ? currentTime.substring(0, 13) : currentTime;

            JsonNode hTimes = fRoot.path("hourly").path("time");
            int startIdx = 0;
            for (int i = 0; i < hTimes.size(); i++) {
                if (hTimes.get(i).asText().startsWith(hourPrefix)) {
                    startIdx = i;
                    break;
                }
            }

            List<HourlyForecastItem> hourly = new ArrayList<>();
            for (int off = 0; off < 24 && (startIdx + off) < hTimes.size(); off++) {
                int i = startIdx + off;
                String tIso = hTimes.get(i).asText();
                int hCode = fRoot.path("hourly").path("weather_code").path(i).asInt(code);
                boolean hDay = fRoot.path("hourly").path("is_day").path(i).asInt(1) == 1;
                hourly.add(new HourlyForecastItem(
                        tIso,
                        off == 0 ? "Now" : formatHour(tIso),
                        fRoot.path("hourly").path("temperature_2m").path(i).asDouble(),
                        hCode,
                        mapper.map(hCode, hDay).condition(),
                        hDay,
                        fRoot.path("hourly").path("precipitation_probability").path(i).asDouble(),
                        fRoot.path("hourly").path("wind_speed_10m").path(i).asDouble(),
                        fRoot.path("hourly").path("precipitation").path(i).asDouble()
                ));
            }

            String todayStr = currentTime.length() >= 10 ? currentTime.substring(0, 10) : LocalDate.now().toString();
            JsonNode dTimes = fRoot.path("daily").path("time");
            int todayIdx = 0;
            for (int i = 0; i < dTimes.size(); i++) {
                if (dTimes.get(i).asText().compareTo(todayStr) >= 0) {
                    todayIdx = i;
                    break;
                }
            }

            List<DailyForecastItem> daily = new ArrayList<>();
            for (int off = 0; off < 7 && (todayIdx + off) < dTimes.size(); off++) {
                int i = todayIdx + off;
                String dIso = dTimes.get(i).asText();
                LocalDate ld = LocalDate.parse(dIso);
                int dCode = fRoot.path("daily").path("weather_code").path(i).asInt(0);
                daily.add(new DailyForecastItem(
                        dIso,
                        off == 0 ? "Today" : ld.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                        ld.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + ld.getDayOfMonth(),
                        dCode,
                        mapper.map(dCode, true).condition(),
                        fRoot.path("daily").path("temperature_2m_max").path(i).asDouble(),
                        fRoot.path("daily").path("temperature_2m_min").path(i).asDouble(),
                        fRoot.path("daily").path("precipitation_probability_max").path(i).asDouble(),
                        fRoot.path("daily").path("precipitation_sum").path(i).asDouble(),
                        fRoot.path("daily").path("wind_speed_10m_max").path(i).asDouble(),
                        fRoot.path("daily").path("sunrise").path(i).asText(),
                        fRoot.path("daily").path("sunset").path(i).asText(),
                        fRoot.path("daily").path("uv_index_max").path(i).asDouble()
                ));
            }

            List<HistoryDay> history = new ArrayList<>();
            for (int i = Math.max(0, todayIdx - 7); i < todayIdx && i < dTimes.size(); i++) {
                String dIso = dTimes.get(i).asText();
                LocalDate ld = LocalDate.parse(dIso);
                int hCode = fRoot.path("daily").path("weather_code").path(i).asInt(0);
                history.add(new HistoryDay(
                        dIso,
                        ld.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + ld.getDayOfMonth(),
                        fRoot.path("daily").path("temperature_2m_max").path(i).asDouble(),
                        fRoot.path("daily").path("temperature_2m_min").path(i).asDouble(),
                        fRoot.path("daily").path("precipitation_sum").path(i).asDouble(),
                        fRoot.path("daily").path("wind_speed_10m_max").path(i).asDouble(),
                        hCode,
                        mapper.map(hCode, true).condition()
                ));
            }

            double uv = fRoot.path("hourly").path("uv_index").path(startIdx).asDouble(0.0);
            CurrentWeather current = new CurrentWeather(
                    c.path("temperature_2m").asDouble(),
                    c.path("apparent_temperature").asDouble(),
                    c.path("relative_humidity_2m").asDouble(),
                    c.path("wind_speed_10m").asDouble(),
                    c.path("wind_direction_10m").asDouble(),
                    c.path("pressure_msl").asDouble(c.path("surface_pressure").asDouble(1013)),
                    Math.round((c.path("visibility").asDouble(10000) / 1000.0) * 10.0) / 10.0,
                    Math.round(uv * 10.0) / 10.0,
                    c.path("precipitation").asDouble(),
                    hourly.isEmpty() ? 0 : hourly.get(0).rainProbability(),
                    code,
                    mapped.condition(),
                    mapped.theme(),
                    isDay,
                    c.path("cloud_cover").asDouble(),
                    daily.isEmpty() ? todayStr + "T06:00" : daily.get(0).sunrise(),
                    daily.isEmpty() ? todayStr + "T18:00" : daily.get(0).sunset(),
                    currentTime,
                    fRoot.path("timezone").asText("UTC")
            );

            AirQualityData aq = fetchAirQuality(lat, lon);
            return new WeatherResponse(
                    new LocationResult(loc.id(), loc.name(), loc.country(), "", lat, lon, current.timezone()),
                    current,
                    hourly,
                    daily,
                    history,
                    aq,
                    insightsService.deriveAlerts(current, hourly, daily),
                    insightsService.buildInsights(current, hourly, daily, history),
                    insightsService.buildRecommendations(current, hourly, aq),
                    false,
                    "Live · Open-Meteo API",
                    Instant.now().toString()
            );
        } catch (Exception ex) {
            log.warn("Open-Meteo weather request failed for ({}, {}): {}", lat, lon, ex.getMessage());
            return sampleProvider.buildSampleResponse(loc);
        }
    }

    public WeatherResponse getWeatherByCityName(String city) {
        List<LocationResult> hits = searchLocations(city);
        if (hits.isEmpty()) {
            throw new LocationNotFoundException("No matching location found for '" + city + "'.");
        }
        LocationResult first = hits.get(0);
        return getWeather(first.latitude(), first.longitude(), first.name(), first.country());
    }

    private AirQualityData fetchAirQuality(double lat, double lon) {
        try {
            String aqUri = UriComponentsBuilder.fromHttpUrl(airQualityUrl)
                    .queryParam("latitude", lat)
                    .queryParam("longitude", lon)
                    .queryParam("current", "us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone")
                    .queryParam("timezone", "auto")
                    .toUriString();
            JsonNode root = objectMapper.readTree(restTemplate.getForObject(aqUri, String.class));
            JsonNode c = root.path("current");
            if (c.path("us_aqi").isMissingNode() || c.path("us_aqi").isNull()) {
                return unavailableAirQuality();
            }
            int aqi = (int) Math.round(c.path("us_aqi").asDouble());
            AqiGrade g = mapper.gradeAqi(aqi);
            return new AirQualityData(
                    true, false, aqi, g.level(), g.color(), g.explanation(),
                    c.path("pm2_5").asDouble(),
                    c.path("pm10").asDouble(),
                    c.path("carbon_monoxide").asDouble(),
                    c.path("nitrogen_dioxide").asDouble(),
                    c.path("ozone").asDouble(),
                    c.path("time").asText()
            );
        } catch (Exception ex) {
            log.warn("Air quality API unavailable: {}", ex.getMessage());
            return unavailableAirQuality();
        }
    }

    private AirQualityData unavailableAirQuality() {
        return new AirQualityData(false, false, 0, "Unavailable", "#94a3b8",
                "Real-time air quality data is currently unavailable for this location.",
                0, 0, 0, 0, 0, "");
    }

    private String formatHour(String iso) {
        int tIdx = iso.indexOf('T');
        if (tIdx < 0 || iso.length() < tIdx + 3) return iso;
        int hour = Integer.parseInt(iso.substring(tIdx + 1, tIdx + 3));
        int h12 = hour % 12 == 0 ? 12 : hour % 12;
        return h12 + (hour >= 12 ? " PM" : " AM");
    }
}
