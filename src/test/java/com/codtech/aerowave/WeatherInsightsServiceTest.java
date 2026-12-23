package com.codtech.aerowave;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.codtech.aerowave.model.WeatherModels.LocationResult;
import com.codtech.aerowave.model.WeatherModels.WeatherResponse;
import com.codtech.aerowave.service.SampleWeatherProvider;
import com.codtech.aerowave.service.WeatherCodeMapper;
import com.codtech.aerowave.service.WeatherInsightsService;
import org.junit.jupiter.api.Test;

class WeatherInsightsServiceTest {

    private final WeatherCodeMapper mapper = new WeatherCodeMapper();
    private final WeatherInsightsService insightsService = new WeatherInsightsService();
    private final SampleWeatherProvider sampleProvider = new SampleWeatherProvider(mapper, insightsService);

    @Test
    void mapsWmoCodesToDynamicThemes() {
        assertEquals("sunny", mapper.map(0, true).theme());
        assertEquals("night", mapper.map(0, false).theme());
        assertEquals("cloudy", mapper.map(3, true).theme());
        assertEquals("rain", mapper.map(63, true).theme());
        assertEquals("snow", mapper.map(73, true).theme());
        assertEquals("thunderstorm", mapper.map(95, true).theme());
    }

    @Test
    void gradesAirQualityTiersCorrectly() {
        assertEquals("Good", mapper.gradeAqi(28).level());
        assertEquals("Moderate", mapper.gradeAqi(72).level());
        assertEquals("Unhealthy", mapper.gradeAqi(180).level());
        assertEquals("Hazardous", mapper.gradeAqi(340).level());
    }

    @Test
    void generatesThunderstormAlertForStormSample() {
        LocationResult singapore = new LocationResult("sg", "Singapore", "Singapore", "", 1.35, 103.82, "Asia/Singapore");
        WeatherResponse response = sampleProvider.buildSampleResponse(singapore);
        assertTrue(response.alerts().stream().anyMatch(a -> "Storm".equals(a.category())));
        assertTrue(response.isSampleData());
    }
}
