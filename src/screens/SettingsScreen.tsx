import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme';
import { AlertMode, AlertThresholds, LocationInfo, ThemeMode } from '../types/weather';
import { weatherService } from '../services/weatherApi';

interface SettingsScreenProps {
  colors: ThemeColors;
  themeMode: ThemeMode;
  location: LocationInfo | null;
  thresholds: AlertThresholds;
  onChangeTheme: (mode: ThemeMode) => Promise<void>;
  onSelectLocation: (loc: LocationInfo) => Promise<void>;
  onUseGps: () => Promise<void>;
  onUpdateThresholds: (next: AlertThresholds) => Promise<void>;
}

export function SettingsScreen({
  colors,
  themeMode,
  location,
  thresholds,
  onChangeTheme,
  onSelectLocation,
  onUseGps,
  onUpdateThresholds,
}: SettingsScreenProps) {
  const [cityQuery, setCityQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<LocationInfo[]>([]);

  const handleSearchCity = async () => {
    if (!cityQuery.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const found = await weatherService.findCities(cityQuery);
      setResults(found);
    } catch (err: any) {
      setSearchError(err?.message ?? 'Could not search city.');
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const adjustThreshold = (
    field: 'maxWindKmh' | 'maxHumidityPct' | 'minRainProbPct',
    delta: number,
    min: number,
    max: number
  ) => {
    const nextVal = Math.max(min, Math.min(max, thresholds[field] + delta));
    void onUpdateThresholds({ ...thresholds, [field]: nextVal });
  };

  const setAlertMode = (alertMode: AlertMode) => {
    void onUpdateThresholds({ ...thresholds, alertMode });
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

      {/* Appearance: System / Light / Dark */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>Appearance</Text>
        <View style={styles.themeRow}>
          {(
            [
              { id: 'system', label: 'System', icon: 'phone-portrait-outline' },
              { id: 'light', label: 'Light', icon: 'sunny-outline' },
              { id: 'dark', label: 'Dark', icon: 'moon-outline' },
            ] as const
          ).map((item) => {
            const selected = themeMode === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => void onChangeTheme(item.id)}
                style={[
                  styles.themeBtn,
                  {
                    backgroundColor: selected ? colors.primaryLight : colors.bg,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={16}
                  color={selected ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.themeBtnText,
                    { color: selected ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Location Selection */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>Drying Location</Text>
        <Text style={[styles.helpText, { color: colors.textSecondary }]}>
          Current:{' '}
          {location
            ? `${location.name}${location.country ? `, ${location.country}` : ''}`
            : 'Not set'}
        </Text>

        <Pressable
          style={[styles.secondaryBtn, { backgroundColor: colors.primaryLight }]}
          onPress={onUseGps}
        >
          <Ionicons name="navigate-outline" size={18} color={colors.primary} />
          <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>
            Use Current GPS Location
          </Text>
        </Pressable>

        <View style={styles.searchRow}>
          <TextInput
            style={[
              styles.input,
              {
                flex: 1,
                backgroundColor: colors.bg,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={cityQuery}
            onChangeText={setCityQuery}
            placeholder="Or search city (e.g. Mumbai)"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            onSubmitEditing={handleSearchCity}
          />
          <Pressable
            style={[styles.searchBtn, { backgroundColor: colors.primary }]}
            onPress={handleSearchCity}
          >
            {searching ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="search" size={18} color="#FFFFFF" />
            )}
          </Pressable>
        </View>

        {searchError && (
          <Text style={[styles.errorText, { color: colors.dangerText }]}>{searchError}</Text>
        )}

        {results.map((item) => (
          <Pressable
            key={`${item.lat}-${item.lon}`}
            style={[styles.resultRow, { borderTopColor: colors.border }]}
            onPress={() => {
              void onSelectLocation(item);
              setResults([]);
              setCityQuery('');
            }}
          >
            <Ionicons name="location-outline" size={16} color={colors.primary} />
            <Text style={[styles.resultText, { color: colors.text }]}>
              {item.name}
              {item.country ? `, ${item.country}` : ''}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Alert Style & Thresholds */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          Alert Style & Thresholds
        </Text>

        <View style={styles.modeBox}>
          <Text style={[styles.stepperLabel, { color: colors.text }]}>
            When Weather Threatens Clothes
          </Text>
          <View style={styles.modeRow}>
            <Pressable
              style={[
                styles.modeBtn,
                {
                  backgroundColor:
                    thresholds.alertMode === 'alert' ? colors.primaryLight : colors.bg,
                  borderColor:
                    thresholds.alertMode === 'alert' ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setAlertMode('alert')}
            >
              <Ionicons
                name="notifications-outline"
                size={16}
                color={
                  thresholds.alertMode === 'alert'
                    ? colors.primary
                    : colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.modeBtnText,
                  {
                    color:
                      thresholds.alertMode === 'alert'
                        ? colors.primary
                        : colors.textSecondary,
                  },
                ]}
              >
                Send Alert
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.modeBtn,
                {
                  backgroundColor:
                    thresholds.alertMode === 'alarm' ? colors.dangerBg : colors.bg,
                  borderColor:
                    thresholds.alertMode === 'alarm'
                      ? colors.dangerBorder
                      : colors.border,
                },
              ]}
              onPress={() => setAlertMode('alarm')}
            >
              <Ionicons
                name="alarm-outline"
                size={16}
                color={
                  thresholds.alertMode === 'alarm'
                    ? colors.dangerText
                    : colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.modeBtnText,
                  {
                    color:
                      thresholds.alertMode === 'alarm'
                        ? colors.dangerText
                        : colors.textSecondary,
                  },
                ]}
              >
                Trigger Alarm
              </Text>
            </Pressable>
          </View>
          <Text style={[styles.stepperSub, { color: colors.textMuted }]}>
            {thresholds.alertMode === 'alarm'
              ? 'Loud urgent alarm with heavy vibration when rain, storm, snow, or heavy breeze hits.'
              : 'Standard notification alert when weather threatens your drying clothes.'}
          </Text>
        </View>

        <View style={[styles.stepperRow, { borderTopColor: colors.border }]}>
          <View style={styles.stepperInfo}>
            <Text style={[styles.stepperLabel, { color: colors.text }]}>Max Safe Wind</Text>
            <Text style={[styles.stepperSub, { color: colors.textMuted }]}>
              Alert if wind reaches {thresholds.maxWindKmh} km/h
            </Text>
          </View>
          <View style={styles.stepperBtns}>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={() => adjustThreshold('maxWindKmh', -5, 10, 60)}
            >
              <Text style={[styles.stepBtnText, { color: colors.text }]}>-</Text>
            </Pressable>
            <Text style={[styles.stepValue, { color: colors.text }]}>
              {thresholds.maxWindKmh}
            </Text>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={() => adjustThreshold('maxWindKmh', 5, 10, 60)}
            >
              <Text style={[styles.stepBtnText, { color: colors.text }]}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.stepperRow, { borderTopColor: colors.border }]}>
          <View style={styles.stepperInfo}>
            <Text style={[styles.stepperLabel, { color: colors.text }]}>
              Max Safe Humidity
            </Text>
            <Text style={[styles.stepperSub, { color: colors.textMuted }]}>
              Caution if humidity reaches {thresholds.maxHumidityPct}%
            </Text>
          </View>
          <View style={styles.stepperBtns}>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={() => adjustThreshold('maxHumidityPct', -5, 60, 95)}
            >
              <Text style={[styles.stepBtnText, { color: colors.text }]}>-</Text>
            </Pressable>
            <Text style={[styles.stepValue, { color: colors.text }]}>
              {thresholds.maxHumidityPct}%
            </Text>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={() => adjustThreshold('maxHumidityPct', 5, 60, 95)}
            >
              <Text style={[styles.stepBtnText, { color: colors.text }]}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.stepperRow, { borderTopColor: colors.border }]}>
          <View style={styles.stepperInfo}>
            <Text style={[styles.stepperLabel, { color: colors.text }]}>
              Rain Probability Trigger
            </Text>
            <Text style={[styles.stepperSub, { color: colors.textMuted }]}>
              Caution if rain chance ≥ {thresholds.minRainProbPct}%
            </Text>
          </View>
          <View style={styles.stepperBtns}>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={() => adjustThreshold('minRainProbPct', -5, 15, 80)}
            >
              <Text style={[styles.stepBtnText, { color: colors.text }]}>-</Text>
            </Pressable>
            <Text style={[styles.stepValue, { color: colors.text }]}>
              {thresholds.minRainProbPct}%
            </Text>
            <Pressable
              style={[styles.stepBtn, { backgroundColor: colors.surfaceMuted }]}
              onPress={() => adjustThreshold('minRainProbPct', 5, 15, 80)}
            >
              <Text style={[styles.stepBtnText, { color: colors.text }]}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.switchRow, { borderTopColor: colors.border }]}>
          <View style={styles.stepperInfo}>
            <Text style={[styles.stepperLabel, { color: colors.text }]}>
              Drying Complete Reminder
            </Text>
            <Text style={[styles.stepperSub, { color: colors.textMuted }]}>
              Notify when estimated drying time ends
            </Text>
          </View>
          <Switch
            value={thresholds.notifyOnDryingComplete}
            onValueChange={(val) =>
              void onUpdateThresholds({ ...thresholds, notifyOnDryingComplete: val })
            }
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  title: { fontSize: 22, fontWeight: '800' },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  helpText: { fontSize: 13, lineHeight: 18 },
  themeRow: { flexDirection: 'row', gap: 8 },
  themeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  themeBtnText: { fontSize: 13, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 10,
  },
  secondaryBtnText: { fontWeight: '700', fontSize: 14 },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchBtn: {
    width: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: { fontSize: 13 },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  resultText: { fontSize: 14, fontWeight: '500' },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  stepperInfo: { flex: 1, gap: 2 },
  stepperLabel: { fontSize: 14, fontWeight: '600' },
  stepperSub: { fontSize: 12 },
  stepperBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 18, fontWeight: '700' },
  stepValue: { minWidth: 40, textAlign: 'center', fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  modeBox: { gap: 8 },
  modeRow: { flexDirection: 'row', gap: 10 },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  modeBtnText: { fontSize: 13, fontWeight: '700' },
});
