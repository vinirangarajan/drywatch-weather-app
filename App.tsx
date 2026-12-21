import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from './src/theme';
import {
  AlertHistoryItem,
  AlertThresholds,
  DEFAULT_SESSION,
  DEFAULT_THRESHOLDS,
  DryingSession,
  FabricType,
  LocationInfo,
  WeatherBundle,
} from './src/types/weather';
import { DryingAnalyzer } from './src/services/dryingEngine';
import { weatherService } from './src/services/weatherApi';
import { dryingSessionManager } from './src/services/dryingManager';
import {
  appendAlertHistory,
  clearAlertHistory,
  getAlertHistory,
  getStoredLocation,
  getStoredThresholds,
  setStoredLocation,
  setStoredSession,
  setStoredThresholds,
} from './src/services/storage';
import { initNotifications, sendWeatherAlertNotification } from './src/services/notifications';
import { HomeScreen } from './src/screens/HomeScreen';
import { AlertsScreen } from './src/screens/AlertsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type TabKey = 'home' | 'alerts' | 'settings';

export default function App() {
  const [tab, setTab] = useState<TabKey>('home');
  const [location, setLocation] = useState<LocationInfo | null>(null);
  const [thresholds, setThresholds] = useState<AlertThresholds>(DEFAULT_THRESHOLDS);
  const [session, setSession] = useState<DryingSession>(DEFAULT_SESSION);
  const [history, setHistory] = useState<AlertHistoryItem[]>([]);
  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadWeather = useCallback(async (loc: LocationInfo | null) => {
    if (!loc) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const live = await weatherService.getWeather(loc);
      setBundle(live);

      const currentSession = await dryingSessionManager.load();
      if (currentSession.isActive) {
        const currentThresh = await getStoredThresholds();
        const risk = new DryingAnalyzer(
          currentThresh,
          currentSession.fabricType
        ).assessRisk(live.current, live.forecast);

        const signature = `${risk.level}:${risk.reasons[0] ?? risk.headline}`;
        const recentlyAlertedSame =
          currentSession.lastAlertSignature === signature &&
          currentSession.lastAlertAt !== null &&
          Date.now() - currentSession.lastAlertAt < 30 * 60 * 1000;

        if (risk.shouldNotify && !recentlyAlertedSame) {
          await sendWeatherAlertNotification(
            risk.level,
            risk.headline,
            risk.subtext,
            currentThresh.alertMode
          );
          const nextHist = await appendAlertHistory({
            id: `${Date.now()}`,
            timestamp: Date.now(),
            level: risk.level,
            title: risk.headline,
            message: risk.subtext,
          });
          setHistory(nextHist);
          const updatedSession = {
            ...currentSession,
            lastAlertAt: Date.now(),
            lastAlertSignature: signature,
          };
          setSession(updatedSession);
          await setStoredSession(updatedSession);
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message ?? 'Failed to fetch weather.');
    } finally {
      setLoading(false);
    }
  }, []);

  const detectGpsLocation = useCallback(async (): Promise<LocationInfo | null> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return null;
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const newLoc: LocationInfo = {
      name: 'Current Location',
      lat: pos.coords.latitude,
      lon: pos.coords.longitude,
    };
    setLocation(newLoc);
    await setStoredLocation(newLoc);
    return newLoc;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await initNotifications();
      const [savedLoc, savedThresh, savedSess, savedHist] = await Promise.all([
        getStoredLocation(),
        getStoredThresholds(),
        dryingSessionManager.load(),
        getAlertHistory(),
      ]);

      if (!mounted) return;
      setThresholds(savedThresh);
      setSession(savedSess);
      setHistory(savedHist);

      let activeLoc = savedLoc;
      if (!activeLoc) {
        activeLoc = await detectGpsLocation();
      } else {
        setLocation(activeLoc);
      }

      if (mounted) {
        await loadWeather(activeLoc);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [detectGpsLocation, loadWeather]);

  const analyzer = useMemo(
    () => new DryingAnalyzer(thresholds, session.fabricType),
    [thresholds, session.fabricType]
  );

  const assessment = useMemo(() => {
    if (!bundle) return null;
    return analyzer.assessRisk(bundle.current, bundle.forecast);
  }, [analyzer, bundle]);

  const estimate = useMemo(() => {
    if (!bundle) return null;
    return analyzer.estimateTime(bundle.current);
  }, [analyzer, bundle]);

  const handleUseGps = async () => {
    setErrorMsg(null);
    const gpsLoc = await detectGpsLocation();
    if (!gpsLoc) {
      setErrorMsg('Location permission denied. You can search for your city in Settings.');
      return;
    }
    await loadWeather(gpsLoc);
  };

  const handleSelectFabric = async (fabricType: FabricType) => {
    const next = await dryingSessionManager.changeFabric(session, fabricType);
    setSession(next);
  };

  const handleToggleSession = async () => {
    if (session.isActive) {
      const stopped = await dryingSessionManager.stopSession(session.fabricType);
      setSession(stopped);
      return;
    }

    const { session: started, newHistory } = await dryingSessionManager.startSession({
      fabricType: session.fabricType,
      estimatedMinutes: estimate?.estimatedMinutes ?? 90,
      thresholds,
      assessment,
    });
    setSession(started);
    if (newHistory) setHistory(newHistory);
  };

  const handleSelectLocation = async (loc: LocationInfo) => {
    setLocation(loc);
    await setStoredLocation(loc);
    await loadWeather(loc);
    setTab('home');
  };

  const handleUpdateThresholds = async (next: AlertThresholds) => {
    setThresholds(next);
    await setStoredThresholds(next);
  };

  const handleSendTestNotification = async () => {
    await initNotifications();
    await sendWeatherAlertNotification(
      'danger',
      'Rain expected soon — Bring clothes inside!',
      'This is a test notification from DryWatch to confirm delivery.',
      thresholds.alertMode
    );
    const nextHist = await appendAlertHistory({
      id: `${Date.now()}`,
      timestamp: Date.now(),
      level: 'danger',
      title:
        thresholds.alertMode === 'alarm' ? 'Test Weather Alarm' : 'Test Weather Alert',
      message: `Verified ${thresholds.alertMode} delivery on this device.`,
    });
    setHistory(nextHist);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.body}>
          {tab === 'home' && (
            <HomeScreen
              bundle={bundle}
              assessment={assessment}
              estimate={estimate}
              session={session}
              loading={loading}
              errorMsg={errorMsg}
              hasLocation={Boolean(location)}
              alertMode={thresholds.alertMode}
              onRefresh={() => void loadWeather(location)}
              onSelectFabric={(f) => void handleSelectFabric(f)}
              onSelectAlertMode={(mode) =>
                void handleUpdateThresholds({ ...thresholds, alertMode: mode })
              }
              onToggleSession={() => void handleToggleSession()}
              onUseGps={() => void handleUseGps()}
              onOpenSettings={() => setTab('settings')}
            />
          )}

          {tab === 'alerts' && (
            <AlertsScreen
              history={history}
              onSendTestNotification={() => void handleSendTestNotification()}
              onClearHistory={() => {
                void clearAlertHistory();
                setHistory([]);
              }}
            />
          )}

          {tab === 'settings' && (
            <SettingsScreen
              location={location}
              thresholds={thresholds}
              onSelectLocation={handleSelectLocation}
              onUseGps={handleUseGps}
              onUpdateThresholds={handleUpdateThresholds}
            />
          )}
        </View>

        {/* Bottom Tab Bar */}
        <View style={styles.tabBar}>
          <Pressable style={styles.tabItem} onPress={() => setTab('home')}>
            <Ionicons
              name={tab === 'home' ? 'shirt' : 'shirt-outline'}
              size={22}
              color={tab === 'home' ? COLORS.primary : COLORS.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                tab === 'home' && { color: COLORS.primary, fontWeight: '700' },
              ]}
            >
              Drying
            </Text>
          </Pressable>

          <Pressable style={styles.tabItem} onPress={() => setTab('alerts')}>
            <Ionicons
              name={tab === 'alerts' ? 'notifications' : 'notifications-outline'}
              size={22}
              color={tab === 'alerts' ? COLORS.primary : COLORS.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                tab === 'alerts' && { color: COLORS.primary, fontWeight: '700' },
              ]}
            >
              Alerts{history.length > 0 ? ` (${history.length})` : ''}
            </Text>
          </Pressable>

          <Pressable style={styles.tabItem} onPress={() => setTab('settings')}>
            <Ionicons
              name={tab === 'settings' ? 'settings' : 'settings-outline'}
              size={22}
              color={tab === 'settings' ? COLORS.primary : COLORS.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                tab === 'settings' && { color: COLORS.primary, fontWeight: '700' },
              ]}
            >
              Settings
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
});
