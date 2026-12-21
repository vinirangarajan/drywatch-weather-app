import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { resolveThemeColors } from './src/theme';
import {
  AlertHistoryItem,
  AlertThresholds,
  DEFAULT_SESSION,
  DEFAULT_THRESHOLDS,
  DryingPlacement,
  DryingSession,
  FabricType,
  LocationInfo,
  ThemeMode,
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
  getStoredThemeMode,
  getStoredThresholds,
  setStoredLocation,
  setStoredSession,
  setStoredThemeMode,
  setStoredThresholds,
} from './src/services/storage';
import { initNotifications, sendWeatherAlertNotification } from './src/services/notifications';
import { HomeScreen } from './src/screens/HomeScreen';
import { AlertsScreen } from './src/screens/AlertsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type TabKey = 'home' | 'alerts' | 'settings';

export default function App() {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const colors = useMemo(
    () => resolveThemeColors(themeMode, systemScheme),
    [themeMode, systemScheme]
  );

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
      const [savedLoc, savedThresh, savedSess, savedHist, savedTheme] =
        await Promise.all([
          getStoredLocation(),
          getStoredThresholds(),
          dryingSessionManager.load(),
          getAlertHistory(),
          getStoredThemeMode(),
        ]);

      if (!mounted) return;
      setThresholds(savedThresh);
      setSession(savedSess);
      setHistory(savedHist);
      setThemeMode(savedTheme);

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
    return analyzer.estimateTime(bundle.current, session.placement);
  }, [analyzer, bundle, session.placement]);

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

  const handleSelectPlacement = async (placement: DryingPlacement) => {
    const next = await dryingSessionManager.changePlacement(session, placement);
    setSession(next);
  };

  const handleChangeTheme = async (mode: ThemeMode) => {
    setThemeMode(mode);
    await setStoredThemeMode(mode);
  };

  const handleCycleTheme = () => {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    void handleChangeTheme(next);
  };

  const handleToggleSession = async () => {
    if (session.isActive) {
      const stopped = await dryingSessionManager.stopSession(
        session.fabricType,
        session.placement
      );
      setSession(stopped);
      return;
    }

    const { session: started, newHistory } = await dryingSessionManager.startSession({
      fabricType: session.fabricType,
      placement: session.placement,
      estimatedMinutes: estimate?.estimatedMinutes ?? 180,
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

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={[styles.root, { backgroundColor: colors.bg }]}
        edges={['top', 'bottom']}
      >
        <StatusBar style={colors.isDark ? 'light' : 'dark'} />
        <View style={styles.body}>
          {tab === 'home' && (
            <HomeScreen
              colors={colors}
              themeMode={themeMode}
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
              onSelectPlacement={(p) => void handleSelectPlacement(p)}
              onSelectAlertMode={(mode) =>
                void handleUpdateThresholds({ ...thresholds, alertMode: mode })
              }
              onCycleTheme={handleCycleTheme}
              onToggleSession={() => void handleToggleSession()}
              onUseGps={() => void handleUseGps()}
              onOpenSettings={() => setTab('settings')}
            />
          )}

          {tab === 'alerts' && (
            <AlertsScreen
              colors={colors}
              history={history}
              isMonitoring={session.isActive}
              alertMode={thresholds.alertMode}
              locationName={bundle?.location.name ?? location?.name ?? null}
              onClearHistory={() => {
                void clearAlertHistory();
                setHistory([]);
              }}
            />
          )}

          {tab === 'settings' && (
            <SettingsScreen
              colors={colors}
              themeMode={themeMode}
              location={location}
              thresholds={thresholds}
              onChangeTheme={handleChangeTheme}
              onSelectLocation={handleSelectLocation}
              onUseGps={handleUseGps}
              onUpdateThresholds={handleUpdateThresholds}
            />
          )}
        </View>

        {/* Bottom Tab Bar */}
        <View
          style={[
            styles.tabBar,
            { backgroundColor: colors.surface, borderTopColor: colors.border },
          ]}
        >
          <Pressable style={styles.tabItem} onPress={() => setTab('home')}>
            <Ionicons
              name={tab === 'home' ? 'shirt' : 'shirt-outline'}
              size={22}
              color={tab === 'home' ? colors.primary : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color: tab === 'home' ? colors.primary : colors.textMuted,
                  fontWeight: tab === 'home' ? '700' : '600',
                },
              ]}
            >
              Drying
            </Text>
          </Pressable>

          <Pressable style={styles.tabItem} onPress={() => setTab('alerts')}>
            <Ionicons
              name={tab === 'alerts' ? 'notifications' : 'notifications-outline'}
              size={22}
              color={tab === 'alerts' ? colors.primary : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color: tab === 'alerts' ? colors.primary : colors.textMuted,
                  fontWeight: tab === 'alerts' ? '700' : '600',
                },
              ]}
            >
              Alerts{history.length > 0 ? ` (${history.length})` : ''}
            </Text>
          </Pressable>

          <Pressable style={styles.tabItem} onPress={() => setTab('settings')}>
            <Ionicons
              name={tab === 'settings' ? 'settings' : 'settings-outline'}
              size={22}
              color={tab === 'settings' ? colors.primary : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color: tab === 'settings' ? colors.primary : colors.textMuted,
                  fontWeight: tab === 'settings' ? '700' : '600',
                },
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
  root: { flex: 1 },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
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
  },
});
