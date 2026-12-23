package com.codtech.aerowave.controller;

import com.codtech.aerowave.model.WeatherModels.WeatherResponse;
import com.codtech.aerowave.service.OpenMeteoService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
public class WeatherPageController {

    private final OpenMeteoService weatherService;
    private final String defaultName;
    private final String defaultCountry;
    private final double defaultLat;
    private final double defaultLon;

    public WeatherPageController(
            OpenMeteoService weatherService,
            @Value("${aerowave.default-city.name}") String defaultName,
            @Value("${aerowave.default-city.country}") String defaultCountry,
            @Value("${aerowave.default-city.latitude}") double defaultLat,
            @Value("${aerowave.default-city.longitude}") double defaultLon) {
        this.weatherService = weatherService;
        this.defaultName = defaultName;
        this.defaultCountry = defaultCountry;
        this.defaultLat = defaultLat;
        this.defaultLon = defaultLon;
    }

    @GetMapping({"/", "/forecast", "/map", "/air-quality", "/alerts", "/saved", "/settings"})
    public String home(
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String country,
            Model model) {
        double useLat = lat != null ? lat : defaultLat;
        double useLon = lon != null ? lon : defaultLon;
        String useName = name != null && !name.isBlank() ? name : defaultName;
        String useCountry = country != null && !country.isBlank() ? country : defaultCountry;

        WeatherResponse initial = weatherService.getWeather(useLat, useLon, useName, useCountry);
        model.addAttribute("weather", initial);
        model.addAttribute("activeTheme", initial.current().theme());
        return "index";
    }
}
