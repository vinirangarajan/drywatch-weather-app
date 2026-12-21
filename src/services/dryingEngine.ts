import {
  AlertThresholds,
  DEFAULT_THRESHOLDS,
  DamageAssessment,
  DamageRiskLevel,
  DryingEstimate,
  DryingPlacement,
  FABRIC_OPTIONS,
  FabricOption,
  FabricType,
  ForecastSlot,
  WeatherSnapshot,
} from '../types/weather';

export function formatDuration(totalMinutes: number): string {
  const clamped = Math.max(15, Math.round(totalMinutes));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/**
 * Encapsulates laundry drying estimation and weather-damage risk rules.
 */
export class DryingAnalyzer {
  private readonly thresholds: AlertThresholds;
  private readonly fabricConfig: FabricOption;

  constructor(thresholds: AlertThresholds, fabric: FabricType) {
    this.thresholds = thresholds;
    this.fabricConfig = FABRIC_OPTIONS.find((f) => f.id === fabric) ?? FABRIC_OPTIONS[0];
  }

  private isThunderstormCode(id: number): boolean {
    return id >= 200 && id < 300;
  }

  private isSnowCode(id: number): boolean {
    return id >= 600 && id < 700;
  }

  private isPrecipitationCode(id: number): boolean {
    return id >= 200 && id < 700;
  }

  private isSevereAtmosphericCode(id: number): boolean {
    return [731, 751, 761, 762, 771, 781].includes(id);
  }

  estimateTime(
    weather: WeatherSnapshot,
    placement: DryingPlacement = 'sun'
  ): DryingEstimate {
    if (
      weather.rain1hMm > 0 ||
      (weather.snow1hMm ?? 0) > 0 ||
      this.isPrecipitationCode(weather.weatherId)
    ) {
      return {
        estimatedMinutes: 0,
        formattedTime: 'Paused',
        dryingRate: 'stalled',
        summary: 'Active precipitation — clothes will get wetter outdoors.',
      };
    }

    if (weather.humidityPct >= 92) {
      return {
        estimatedMinutes: 0,
        formattedTime: 'Stalled',
        dryingRate: 'stalled',
        summary: 'Air is nearly saturated with moisture; drying will stall.',
      };
    }

    // Realistic baseline: minimum 3 hours (180m) for outdoor drying
    const baseMinutes = 210;
    const tempDelta = weather.tempC - 24;
    const tempFactor = Math.max(0.75, Math.min(2.1, 1 - tempDelta * 0.025));
    const humidityFactor = Math.max(0.8, Math.min(2.2, (weather.humidityPct / 50) ** 1.15));
    const windFactor = Math.max(
      0.78,
      Math.min(1.25, 1.12 - Math.min(weather.windKmh, 35) * 0.011)
    );
    const sunBonus = weather.isDaytime ? 0.9 + (weather.cloudPct / 100) * 0.18 : 1.35;
    const placementFactor = placement === 'shade' ? 1.3 : 1.0;

    const rawMinutes =
      baseMinutes *
      tempFactor *
      humidityFactor *
      windFactor *
      sunBonus *
      placementFactor *
      this.fabricConfig.dryingMultiplier;
    const estimatedMinutes = Math.max(180, Math.min(720, Math.round(rawMinutes / 5) * 5));

    let dryingRate: DryingEstimate['dryingRate'] = 'moderate';
    if (estimatedMinutes <= 215) dryingRate = 'fast';
    else if (estimatedMinutes >= 330) dryingRate = 'slow';

    const parts: string[] = [];
    if (weather.tempC >= 26) parts.push('warm air');
    else if (weather.tempC <= 14) parts.push('cool air');

    if (weather.humidityPct <= 50) parts.push('low humidity');
    else if (weather.humidityPct >= 75) parts.push('high humidity');

    if (weather.windKmh >= 12) parts.push('steady breeze');
    else if (weather.windKmh < 5) parts.push('calm wind');

    if (placement === 'shade') parts.push('shaded area');

    const label = this.fabricConfig.label.toLowerCase();
    const summary =
      parts.length > 0
        ? `Driven by ${parts.join(', ')} for ${label}.`
        : `Balanced conditions for ${label}.`;

    return {
      estimatedMinutes,
      formattedTime: formatDuration(estimatedMinutes),
      dryingRate,
      summary,
    };
  }

  assessRisk(current: WeatherSnapshot, forecast: ForecastSlot[]): DamageAssessment {
    const dangerReasons: string[] = [];
    const cautionReasons: string[] = [];

    if (
      current.rain1hMm > 0 ||
      (current.snow1hMm ?? 0) > 0 ||
      this.isPrecipitationCode(current.weatherId)
    ) {
      const kind = this.isThunderstormCode(current.weatherId)
        ? 'Storm'
        : this.isSnowCode(current.weatherId) || (current.snow1hMm ?? 0) > 0
        ? 'Snowfall'
        : 'Rain';
      dangerReasons.push(
        `${kind} detected (${current.conditionDescription}) — clothes will get wet or damaged.`
      );
    }

    if (this.isSevereAtmosphericCode(current.weatherId)) {
      dangerReasons.push(
        `Harsh air condition (${current.conditionDescription}) can stain or damage fabric.`
      );
    }

    const nearForecast = forecast.slice(0, 2);
    for (const slot of nearForecast) {
      const hoursAhead = Math.max(1, Math.round((slot.timestampMs - Date.now()) / 3600000));
      if (
        slot.rain3hMm > 0 ||
        (slot.snow3hMm ?? 0) > 0 ||
        this.isPrecipitationCode(slot.weatherId)
      ) {
        const kind = this.isThunderstormCode(slot.weatherId)
          ? 'Storm'
          : this.isSnowCode(slot.weatherId) || (slot.snow3hMm ?? 0) > 0
          ? 'Snowfall'
          : 'Rain';
        dangerReasons.push(
          `${kind} expected in ~${hoursAhead}h (${slot.rainProbPct}% chance) — bring clothes inside.`
        );
        break;
      } else if (slot.rainProbPct >= this.thresholds.minRainProbPct) {
        cautionReasons.push(
          `Rain chance rises to ${slot.rainProbPct}% within ${hoursAhead}h.`
        );
        break;
      }
    }

    const effectiveMaxWind = Math.round(
      this.thresholds.maxWindKmh * this.fabricConfig.windSensitivity
    );
    const currentEffectiveWind = Math.max(current.windKmh, current.windGustKmh ?? 0);
    if (currentEffectiveWind >= effectiveMaxWind) {
      dangerReasons.push(
        `Strong wind (${Math.round(currentEffectiveWind)} km/h) may blow clothes off the line.`
      );
    } else if (nearForecast.some((s) => s.windKmh >= effectiveMaxWind)) {
      cautionReasons.push(`Wind expected to exceed ${effectiveMaxWind} km/h soon.`);
    }

    if (current.humidityPct >= this.thresholds.maxHumidityPct) {
      cautionReasons.push(
        `High humidity (${current.humidityPct}%) can keep clothes damp and cause odor.`
      );
    }

    if (current.tempC <= 1) {
      dangerReasons.push(
        `Freezing temperature (${Math.round(current.tempC)}°C) can stiffen wet fabric.`
      );
    }

    let level: DamageRiskLevel = 'safe';
    if (dangerReasons.length > 0) level = 'danger';
    else if (cautionReasons.length > 0) level = 'caution';

    const reasons = [...dangerReasons, ...cautionReasons];

    if (level === 'danger') {
      return {
        level,
        headline: 'Bring clothes inside now!',
        subtext: reasons[0],
        reasons,
        shouldNotify: true,
      };
    }

    if (level === 'caution') {
      return {
        level,
        headline: 'Keep an eye on your laundry',
        subtext: reasons[0],
        reasons,
        shouldNotify: true,
      };
    }

    return {
      level: 'safe',
      headline: 'Great weather for drying',
      subtext: 'No rain, harsh wind, or damaging humidity detected.',
      reasons: [],
      shouldNotify: false,
    };
  }
}

export function estimateDryingTime(
  weather: WeatherSnapshot,
  fabric: FabricType
): DryingEstimate {
  return new DryingAnalyzer(DEFAULT_THRESHOLDS, fabric).estimateTime(weather);
}

export function assessClothingDamageRisk(
  current: WeatherSnapshot,
  forecast: ForecastSlot[],
  thresholds: AlertThresholds,
  fabric: FabricType
): DamageAssessment {
  return new DryingAnalyzer(thresholds, fabric).assessRisk(current, forecast);
}
