package com.codtech.aerowave.controller;

import com.codtech.aerowave.model.WeatherModels.LocationResult;
import com.codtech.aerowave.model.WeatherModels.WeatherResponse;
import com.codtech.aerowave.service.OpenMeteoService;
import com.codtech.aerowave.service.SampleWeatherProvider;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class WeatherApiController {

    private final OpenMeteoService weatherService;
    private final SampleWeatherProvider sampleProvider;

    public WeatherApiController(OpenMeteoService weatherService, SampleWeatherProvider sampleProvider) {
        this.weatherService = weatherService;
        this.sampleProvider = sampleProvider;
    }

    @GetMapping("/search")
    public List<LocationResult> search(@RequestParam(defaultValue = "") String q) {
        return weatherService.searchLocations(q);
    }

    @GetMapping("/weather")
    public WeatherResponse weatherByCoords(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "Selected Location") String name,
            @RequestParam(defaultValue = "") String country) {
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
            throw new IllegalArgumentException("Coordinates are out of valid latitude/longitude bounds.");
        }
        return weatherService.getWeather(lat, lon, name, country);
    }

    @GetMapping("/weather/city")
    public WeatherResponse weatherByCity(@RequestParam String city) {
        if (city == null || city.trim().length() < 2) {
            throw new IllegalArgumentException("Please enter at least 2 characters for the city name.");
        }
        return weatherService.getWeatherByCityName(city);
    }

    @GetMapping("/presets")
    public List<LocationResult> presets() {
        return sampleProvider.defaultCities();
    }
}
