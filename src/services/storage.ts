import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AlertHistoryItem,
  AlertThresholds,
  DEFAULT_SESSION,
  DEFAULT_THRESHOLDS,
  DryingSession,
  LocationInfo,
} from '../types/weather';

const KEYS = {
  API_KEY: '@drywatch/owm_api_key',
  LOCATION: '@drywatch/location',
  THRESHOLDS: '@drywatch/thresholds',
  SESSION: '@drywatch/drying_session',
  HISTORY: '@drywatch/alert_history',
  DONE_NOTIF_ID: '@drywatch/done_notif_id',
};

export async function getStoredApiKey(): Promise<string> {
  const saved = await AsyncStorage.getItem(KEYS.API_KEY);
  if (saved && saved.trim()) return saved.trim();
  return (process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY ?? '').trim();
}

export async function setStoredApiKey(key: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.API_KEY, key.trim());
}

export async function getStoredLocation(): Promise<LocationInfo | null> {
  const raw = await AsyncStorage.getItem(KEYS.LOCATION);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LocationInfo;
  } catch {
    return null;
  }
}

export async function setStoredLocation(location: LocationInfo): Promise<void> {
  await AsyncStorage.setItem(KEYS.LOCATION, JSON.stringify(location));
}

export async function getStoredThresholds(): Promise<AlertThresholds> {
  const raw = await AsyncStorage.getItem(KEYS.THRESHOLDS);
  if (!raw) return DEFAULT_THRESHOLDS;
  try {
    return { ...DEFAULT_THRESHOLDS, ...(JSON.parse(raw) as Partial<AlertThresholds>) };
  } catch {
    return DEFAULT_THRESHOLDS;
  }
}

export async function setStoredThresholds(thresholds: AlertThresholds): Promise<void> {
  await AsyncStorage.setItem(KEYS.THRESHOLDS, JSON.stringify(thresholds));
}

export async function getStoredSession(): Promise<DryingSession> {
  const raw = await AsyncStorage.getItem(KEYS.SESSION);
  if (!raw) return DEFAULT_SESSION;
  try {
    return { ...DEFAULT_SESSION, ...(JSON.parse(raw) as Partial<DryingSession>) };
  } catch {
    return DEFAULT_SESSION;
  }
}

export async function setStoredSession(session: DryingSession): Promise<void> {
  await AsyncStorage.setItem(KEYS.SESSION, JSON.stringify(session));
}

export async function getAlertHistory(): Promise<AlertHistoryItem[]> {
  const raw = await AsyncStorage.getItem(KEYS.HISTORY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as AlertHistoryItem[];
  } catch {
    return [];
  }
}

export async function appendAlertHistory(item: AlertHistoryItem): Promise<AlertHistoryItem[]> {
  const existing = await getAlertHistory();
  const next = [item, ...existing].slice(0, 20);
  await AsyncStorage.setItem(KEYS.HISTORY, JSON.stringify(next));
  return next;
}

export async function clearAlertHistory(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.HISTORY);
}

export async function getDoneNotificationId(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.DONE_NOTIF_ID);
}

export async function setDoneNotificationId(id: string | null): Promise<void> {
  if (!id) {
    await AsyncStorage.removeItem(KEYS.DONE_NOTIF_ID);
  } else {
    await AsyncStorage.setItem(KEYS.DONE_NOTIF_ID, id);
  }
}

