import {
  ForecastSlot,
  LocationInfo,
  WeatherBundle,
  WeatherSnapshot,
} from '../types/weather';

const EMBEDDED_OWM_KEY = (
  process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY ?? 'b4045672455dcc1c7d40b5d97fbec623'
).trim();

export class WeatherApiError extends Error {
  readonly code: 'INVALID_API_KEY' | 'CITY_NOT_FOUND' | 'NETWORK_ERROR';

  constructor(
    code: 'INVALID_API_KEY' | 'CITY_NOT_FOUND' | 'NETWORK_ERROR',
    message: string
  ) {
    super(message);
    this.name = 'WeatherApiError';
    this.code = code;
  }
}

/**
 * Abstract base class defining the contract for weather providers (Abstraction & Inheritance).
 */
export abstract class BaseWeatherProvider {
  abstract fetchWeather(location: LocationInfo): Promise<WeatherBundle>;
  abstract searchCities(query: string): Promise<LocationInfo[]>;

  protected msToKmh(ms: number | undefined): number {
    return Math.round((ms ?? 0) * 3.6);
  }
}

/**
 * Concrete OpenWeatherMap provider encapsulating API key and HTTP mapping.
 */
export class OpenWeatherProvider extends BaseWeatherProvider {
  private readonly baseUrl = 'https://api.openweathermap.org';
  private readonly apiKey: string;

  constructor(apiKey: string = EMBEDDED_OWM_KEY) {
    super();
    this.apiKey = apiKey.trim();
  }

  async searchCities(query: string): Promise<LocationInfo[]> {
    const url = `${this.baseUrl}/geo/1.0/direct?q=${encodeURIComponent(
      query.trim()
    )}&limit=5&appid=${encodeURIComponent(this.apiKey)}`;

    const res = await fetch(url);
    if (res.status === 401) {
      throw new WeatherApiError('INVALID_API_KEY', 'Weather service authentication failed.');
    }
    if (!res.ok) {
      throw new WeatherApiError('NETWORK_ERROR', `City lookup failed (${res.status}).`);
    }

    const data = (await res.json()) as Array<{
      name: string;
      country?: string;
      state?: string;
      lat: number;
      lon: number;
    }>;

    if (!Array.isArray(data) || data.length === 0) {
      throw new WeatherApiError('CITY_NOT_FOUND', `No matching city found for "${query}".`);
    }

    return data.map((item) => ({
      name: item.state ? `${item.name}, ${item.state}` : item.name,
      country: item.country,
      lat: item.lat,
      lon: item.lon,
    }));
  }

  async fetchWeather(location: LocationInfo): Promise<WeatherBundle> {
    const currentUrl = `${this.baseUrl}/data/2.5/weather?lat=${location.lat}&lon=${
      location.lon
    }&units=metric&appid=${encodeURIComponent(this.apiKey)}`;
    const forecastUrl = `${this.baseUrl}/data/2.5/forecast?lat=${location.lat}&lon=${
      location.lon
    }&units=metric&cnt=8&appid=${encodeURIComponent(this.apiKey)}`;

    const [currentRes, forecastRes] = await Promise.all([
      fetch(currentUrl),
      fetch(forecastUrl),
    ]);

    if (currentRes.status === 401 || forecastRes.status === 401) {
      throw new WeatherApiError('INVALID_API_KEY', 'Weather service key is not active.');
    }
    if (!currentRes.ok || !forecastRes.ok) {
      throw new WeatherApiError('NETWORK_ERROR', 'Unable to fetch weather data right now.');
    }

    const cur = await currentRes.json();
    const fc = await forecastRes.json();

    const nowSec = Math.floor(Date.now() / 1000);
    const sunrise = cur.sys?.sunrise ?? 0;
    const sunset = cur.sys?.sunset ?? 0;
    const isDaytime = sunrise && sunset ? nowSec >= sunrise && nowSec <= sunset : true;

    const current: WeatherSnapshot = {
      tempC: Math.round((cur.main?.temp ?? 22) * 10) / 10,
      feelsLikeC: Math.round((cur.main?.feels_like ?? 22) * 10) / 10,
      humidityPct: cur.main?.humidity ?? 50,
      windKmh: this.msToKmh(cur.wind?.speed),
      windGustKmh: cur.wind?.gust ? this.msToKmh(cur.wind.gust) : undefined,
      cloudPct: cur.clouds?.all ?? 0,
      weatherId: cur.weather?.[0]?.id ?? 800,
      conditionTitle: cur.weather?.[0]?.main ?? 'Clear',
      conditionDescription: cur.weather?.[0]?.description ?? 'clear sky',
      rain1hMm: cur.rain?.['1h'] ?? 0,
      snow1hMm: cur.snow?.['1h'] ?? 0,
      isDaytime,
      fetchedAt: Date.now(),
    };

    const forecast: ForecastSlot[] = Array.isArray(fc.list)
      ? fc.list.map((slot: any) => ({
          timestampMs: (slot.dt ?? nowSec) * 1000,
          tempC: Math.round((slot.main?.temp ?? 22) * 10) / 10,
          humidityPct: slot.main?.humidity ?? 50,
          windKmh: this.msToKmh(slot.wind?.speed),
          rainProbPct: Math.round((slot.pop ?? 0) * 100),
          rain3hMm: slot.rain?.['3h'] ?? 0,
          snow3hMm: slot.snow?.['3h'] ?? 0,
          weatherId: slot.weather?.[0]?.id ?? 800,
          conditionTitle: slot.weather?.[0]?.main ?? 'Clear',
          conditionDescription: slot.weather?.[0]?.description ?? 'clear sky',
        }))
      : [];

    return {
      location: {
        ...location,
        name: cur.name || location.name,
        country: cur.sys?.country || location.country,
      },
      current,
      forecast,
      isDemo: false,
    };
  }
}

/**
 * Facade service using polymorphism over BaseWeatherProvider.
 */
export class WeatherService {
  private provider: BaseWeatherProvider;

  constructor(provider: BaseWeatherProvider = new OpenWeatherProvider()) {
    this.provider = provider;
  }

  getWeather(location: LocationInfo): Promise<WeatherBundle> {
    return this.provider.fetchWeather(location);
  }

  findCities(query: string): Promise<LocationInfo[]> {
    return this.provider.searchCities(query);
  }
}

export const weatherService = new WeatherService();
