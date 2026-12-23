import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertTemp,
  convertWind,
  windDirectionLabel,
  mapWmoCode,
  gradeAirQuality,
  deriveAlerts,
  computeSunProgress,
  formatTemp,
} from './weatherUtils';
import { createSampleWeatherBundle, PRESET_CITIES } from '../data/sampleWeather';

test('temperature conversion handles Celsius and Fahrenheit accurately', () => {
  assert.equal(convertTemp(0, 'C'), 0);
  assert.equal(convertTemp(0, 'F'), 32);
  assert.equal(convertTemp(100, 'F'), 212);
  assert.equal(formatTemp(25, 'C'), '25°C');
  assert.equal(formatTemp(25, 'F'), '77°F');
});

test('wind conversion and compass direction mapping', () => {
  assert.equal(Math.round(convertWind(100, 'mph')), 62);
  assert.equal(Number(convertWind(36, 'm/s').toFixed(1)), 10);
  assert.equal(windDirectionLabel(0), 'N');
  assert.equal(windDirectionLabel(90), 'E');
  assert.equal(windDirectionLabel(225), 'SW');
  assert.equal(windDirectionLabel(360), 'N');
});

test('WMO weather codes map to all 6 dynamic themes', () => {
  assert.equal(mapWmoCode(0, true).theme, 'sunny');
  assert.equal(mapWmoCode(0, false).theme, 'night');
  assert.equal(mapWmoCode(3, true).theme, 'cloudy');
  assert.equal(mapWmoCode(63, true).theme, 'rain');
  assert.equal(mapWmoCode(73, true).theme, 'snow');
  assert.equal(mapWmoCode(95, true).theme, 'thunderstorm');
});

test('air quality grading returns accurate tiers', () => {
  assert.equal(gradeAirQuality(25).level, 'Good');
  assert.equal(gradeAirQuality(75).level, 'Moderate');
  assert.equal(gradeAirQuality(125).level, 'Sensitive');
  assert.equal(gradeAirQuality(175).level, 'Unhealthy');
  assert.equal(gradeAirQuality(250).level, 'Very Unhealthy');
  assert.equal(gradeAirQuality(350).level, 'Hazardous');
});

test('deriveAlerts flags severe thunderstorm conditions', () => {
  const bundle = createSampleWeatherBundle(PRESET_CITIES[5]); // Singapore storm sample
  const alerts = deriveAlerts(bundle.current, bundle.hourly, bundle.daily);
  assert.ok(alerts.some((a) => a.category === 'Storm'));
});

test('sun progress computes percentage and daytime label cleanly', () => {
  const p = computeSunProgress('2026-12-23T06:00', '2026-12-23T18:00', '2026-12-23T12:00');
  assert.equal(p.percent, 50);
  assert.equal(p.isDaytime, true);
  assert.equal(p.dayLengthLabel, '12h 0m');
});
