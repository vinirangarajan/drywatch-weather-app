import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessClothingDamageRisk,
  estimateDryingTime,
} from '../dryingEngine';
import { DEFAULT_THRESHOLDS } from '../../types/weather';
import type { ForecastSlot, WeatherSnapshot } from '../../types/weather';

const baseWeather: WeatherSnapshot = {
  tempC: 27,
  feelsLikeC: 28,
  humidityPct: 48,
  windKmh: 14,
  cloudPct: 15,
  weatherId: 800,
  conditionTitle: 'Clear',
  conditionDescription: 'clear sky',
  rain1hMm: 0,
  isDaytime: true,
  fetchedAt: Date.now(),
};

test('estimateDryingTime enforces at least 3h (180m) minimum and scales for heavy fabric', () => {
  const everyday = estimateDryingTime(baseWeather, 'everyday');
  const heavy = estimateDryingTime(baseWeather, 'heavy');
  assert.ok(everyday.estimatedMinutes >= 180);
  assert.ok(everyday.estimatedMinutes < heavy.estimatedMinutes);
});

test('estimateDryingTime stalls during active rain', () => {
  const rainy: WeatherSnapshot = {
    ...baseWeather,
    weatherId: 500,
    conditionTitle: 'Rain',
    conditionDescription: 'light rain',
    rain1hMm: 1.5,
  };
  const res = estimateDryingTime(rainy, 'everyday');
  assert.equal(res.dryingRate, 'stalled');
  assert.equal(res.estimatedMinutes, 0);
});

test('assessClothingDamageRisk flags danger when rain is forecast soon', () => {
  const forecast: ForecastSlot[] = [
    {
      timestampMs: Date.now() + 2 * 3600 * 1000,
      tempC: 22,
      humidityPct: 85,
      windKmh: 20,
      rainProbPct: 80,
      rain3hMm: 2.5,
      weatherId: 500,
      conditionTitle: 'Rain',
      conditionDescription: 'light rain',
    },
  ];

  const risk = assessClothingDamageRisk(
    baseWeather,
    forecast,
    DEFAULT_THRESHOLDS,
    'everyday'
  );
  assert.equal(risk.level, 'danger');
  assert.equal(risk.shouldNotify, true);
});

test('assessClothingDamageRisk flags strong wind earlier for delicates', () => {
  const windy: WeatherSnapshot = { ...baseWeather, windKmh: 24 };
  const everydayRisk = assessClothingDamageRisk(
    windy,
    [],
    DEFAULT_THRESHOLDS,
    'everyday'
  );
  const delicateRisk = assessClothingDamageRisk(
    windy,
    [],
    DEFAULT_THRESHOLDS,
    'delicates'
  );
  assert.equal(everydayRisk.level, 'safe');
  assert.equal(delicateRisk.level, 'danger');
});

test('assessClothingDamageRisk flags danger for active storm or snowfall', () => {
  const storm: WeatherSnapshot = {
    ...baseWeather,
    weatherId: 211,
    conditionTitle: 'Thunderstorm',
    conditionDescription: 'thunderstorm',
  };
  const snow: WeatherSnapshot = {
    ...baseWeather,
    tempC: 0,
    weatherId: 601,
    conditionTitle: 'Snow',
    conditionDescription: 'snow',
    snow1hMm: 1.2,
  };

  const stormRisk = assessClothingDamageRisk(storm, [], DEFAULT_THRESHOLDS, 'everyday');
  const snowRisk = assessClothingDamageRisk(snow, [], DEFAULT_THRESHOLDS, 'everyday');

  assert.equal(stormRisk.level, 'danger');
  assert.match(stormRisk.subtext, /Storm/);
  assert.equal(snowRisk.level, 'danger');
  assert.match(snowRisk.subtext, /Snowfall/);
});
