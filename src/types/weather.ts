export type FabricType = 'everyday' | 'delicates' | 'whites' | 'heavy';

export interface FabricOption {
  id: FabricType;
  label: string;
  description: string;
  dryingMultiplier: number;
  windSensitivity: number; // multiplier on wind threshold (< 1 means more sensitive)
}

export const FABRIC_OPTIONS: FabricOption[] = [
  {
    id: 'everyday',
    label: 'Everyday',
    description: 'T-shirts, shirts & casual cotton',
    dryingMultiplier: 1.0,
    windSensitivity: 1.0,
  },
  {
    id: 'delicates',
    label: 'Delicates',
    description: 'Silk, linen & light synthetics',
    dryingMultiplier: 0.65,
    windSensitivity: 0.75,
  },
  {
    id: 'whites',
    label: 'Whites & Brights',
    description: 'Sensitive to dust & harsh sun',
    dryingMultiplier: 1.05,
    windSensitivity: 0.9,
  },
  {
    id: 'heavy',
    label: 'Heavy / Denim',
    description: 'Jeans, towels & hoodies',
    dryingMultiplier: 1.65,
    windSensitivity: 1.15,
  },
];

export interface LocationInfo {
  name: string;
  country?: string;
  lat: number;
  lon: number;
}

export interface WeatherSnapshot {
  tempC: number;
  feelsLikeC: number;
  humidityPct: number;
  windKmh: number;
  windGustKmh?: number;
  cloudPct: number;
  weatherId: number;
  conditionTitle: string;
  conditionDescription: string;
  rain1hMm: number;
  snow1hMm?: number;
  isDaytime: boolean;
  fetchedAt: number;
}

export interface ForecastSlot {
  timestampMs: number;
  tempC: number;
  humidityPct: number;
  windKmh: number;
  rainProbPct: number;
  rain3hMm: number;
  snow3hMm?: number;
  weatherId: number;
  conditionTitle: string;
  conditionDescription: string;
}

export interface WeatherBundle {
  location: LocationInfo;
  current: WeatherSnapshot;
  forecast: ForecastSlot[];
  isDemo?: boolean;
}

export type DamageRiskLevel = 'safe' | 'caution' | 'danger';

export interface DamageAssessment {
  level: DamageRiskLevel;
  headline: string;
  subtext: string;
  reasons: string[];
  shouldNotify: boolean;
}

export interface DryingEstimate {
  estimatedMinutes: number;
  formattedTime: string;
  dryingRate: 'fast' | 'moderate' | 'slow' | 'stalled';
  summary: string;
}

export type ThemeMode = 'system' | 'light' | 'dark';
export type DryingPlacement = 'sun' | 'shade';

export type AlertMode = 'alert' | 'alarm';

export interface AlertThresholds {
  maxWindKmh: number;
  maxHumidityPct: number;
  minRainProbPct: number;
  notifyOnDryingComplete: boolean;
  alertMode: AlertMode;
}

export const DEFAULT_THRESHOLDS: AlertThresholds = {
  maxWindKmh: 30,
  maxHumidityPct: 82,
  minRainProbPct: 35,
  notifyOnDryingComplete: true,
  alertMode: 'alert',
};

export interface DryingSession {
  isActive: boolean;
  startedAt: number | null;
  estimatedDoneAt: number | null;
  fabricType: FabricType;
  placement: DryingPlacement;
  lastAlertAt: number | null;
  lastAlertSignature: string | null;
}

export const DEFAULT_SESSION: DryingSession = {
  isActive: false,
  startedAt: null,
  estimatedDoneAt: null,
  fabricType: 'everyday',
  placement: 'sun',
  lastAlertAt: null,
  lastAlertSignature: null,
};

export interface AlertHistoryItem {
  id: string;
  timestamp: number;
  level: DamageRiskLevel;
  title: string;
  message: string;
}

