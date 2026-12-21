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
import { COLORS } from '../theme';
import { AlertMode, AlertThresholds, LocationInfo } from '../types/weather';
import { weatherService } from '../services/weatherApi';

interface SettingsScreenProps {
  location: LocationInfo | null;
  thresholds: AlertThresholds;
  onSelectLocation: (loc: LocationInfo) => Promise<void>;
  onUseGps: () => Promise<void>;
  onUpdateThresholds: (next: AlertThresholds) => Promise<void>;
}

export function SettingsScreen({
  location,
  thresholds,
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Settings</Text>

      {/* Location Selection */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Drying Location</Text>
        <Text style={styles.helpText}>
          Current:{' '}
          {location
            ? `${location.name}${location.country ? `, ${location.country}` : ''}`
            : 'Not set'}
        </Text>

        <Pressable style={styles.secondaryBtn} onPress={onUseGps}>
          <Ionicons name="navigate-outline" size={18} color={COLORS.primary} />
          <Text style={styles.secondaryBtnText}>Use Current GPS Location</Text>
        </Pressable>

        <View style={styles.searchRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            value={cityQuery}
            onChangeText={setCityQuery}
            placeholder="Or search city (e.g. Mumbai)"
            placeholderTextColor={COLORS.textMuted}
            returnKeyType="search"
            onSubmitEditing={handleSearchCity}
          />
          <Pressable style={styles.searchBtn} onPress={handleSearchCity}>
            {searching ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="search" size={18} color="#FFFFFF" />
            )}
          </Pressable>
        </View>

        {searchError && <Text style={styles.errorText}>{searchError}</Text>}

        {results.map((item) => (
          <Pressable
            key={`${item.lat}-${item.lon}`}
            style={styles.resultRow}
            onPress={() => {
              void onSelectLocation(item);
              setResults([]);
              setCityQuery('');
            }}
          >
            <Ionicons name="location-outline" size={16} color={COLORS.primary} />
            <Text style={styles.resultText}>
              {item.name}
              {item.country ? `, ${item.country}` : ''}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Damage Alert Thresholds */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Alert Style & Thresholds</Text>

        <View style={styles.modeBox}>
          <Text style={styles.stepperLabel}>When Weather Threatens Clothes</Text>
          <View style={styles.modeRow}>
            <Pressable
              style={[
                styles.modeBtn,
                thresholds.alertMode === 'alert' && styles.modeBtnSelected,
              ]}
              onPress={() => setAlertMode('alert')}
            >
              <Ionicons
                name="notifications-outline"
                size={16}
                color={
                  thresholds.alertMode === 'alert' ? COLORS.primary : COLORS.textSecondary
                }
              />
              <Text
                style={[
                  styles.modeBtnText,
                  thresholds.alertMode === 'alert' && styles.modeBtnTextSelected,
                ]}
              >
                Send Alert
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.modeBtn,
                thresholds.alertMode === 'alarm' && styles.modeBtnAlarmSelected,
              ]}
              onPress={() => setAlertMode('alarm')}
            >
              <Ionicons
                name="alarm-outline"
                size={16}
                color={
                  thresholds.alertMode === 'alarm'
                    ? COLORS.dangerText
                    : COLORS.textSecondary
                }
              />
              <Text
                style={[
                  styles.modeBtnText,
                  thresholds.alertMode === 'alarm' && styles.modeBtnAlarmTextSelected,
                ]}
              >
                Trigger Alarm
              </Text>
            </Pressable>
          </View>
          <Text style={styles.stepperSub}>
            {thresholds.alertMode === 'alarm'
              ? 'Loud urgent alarm with heavy vibration when rain, storm, snow, or heavy breeze hits.'
              : 'Standard notification alert when weather threatens your drying clothes.'}
          </Text>
        </View>

        <View style={styles.stepperRow}>
          <View style={styles.stepperInfo}>
            <Text style={styles.stepperLabel}>Max Safe Wind</Text>
            <Text style={styles.stepperSub}>
              Alert if wind reaches {thresholds.maxWindKmh} km/h
            </Text>
          </View>
          <View style={styles.stepperBtns}>
            <Pressable
              style={styles.stepBtn}
              onPress={() => adjustThreshold('maxWindKmh', -5, 10, 60)}
            >
              <Text style={styles.stepBtnText}>-</Text>
            </Pressable>
            <Text style={styles.stepValue}>{thresholds.maxWindKmh}</Text>
            <Pressable
              style={styles.stepBtn}
              onPress={() => adjustThreshold('maxWindKmh', 5, 10, 60)}
            >
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.stepperRow}>
          <View style={styles.stepperInfo}>
            <Text style={styles.stepperLabel}>Max Safe Humidity</Text>
            <Text style={styles.stepperSub}>
              Caution if humidity reaches {thresholds.maxHumidityPct}%
            </Text>
          </View>
          <View style={styles.stepperBtns}>
            <Pressable
              style={styles.stepBtn}
              onPress={() => adjustThreshold('maxHumidityPct', -5, 60, 95)}
            >
              <Text style={styles.stepBtnText}>-</Text>
            </Pressable>
            <Text style={styles.stepValue}>{thresholds.maxHumidityPct}%</Text>
            <Pressable
              style={styles.stepBtn}
              onPress={() => adjustThreshold('maxHumidityPct', 5, 60, 95)}
            >
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.stepperRow}>
          <View style={styles.stepperInfo}>
            <Text style={styles.stepperLabel}>Rain Probability Trigger</Text>
            <Text style={styles.stepperSub}>
              Caution if rain chance ≥ {thresholds.minRainProbPct}%
            </Text>
          </View>
          <View style={styles.stepperBtns}>
            <Pressable
              style={styles.stepBtn}
              onPress={() => adjustThreshold('minRainProbPct', -5, 15, 80)}
            >
              <Text style={styles.stepBtnText}>-</Text>
            </Pressable>
            <Text style={styles.stepValue}>{thresholds.minRainProbPct}%</Text>
            <Pressable
              style={styles.stepBtn}
              onPress={() => adjustThreshold('minRainProbPct', 5, 15, 80)}
            >
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.switchRow}>
          <View style={styles.stepperInfo}>
            <Text style={styles.stepperLabel}>Drying Complete Reminder</Text>
            <Text style={styles.stepperSub}>Notify when estimated drying time ends</Text>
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
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  helpText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 11,
    borderRadius: 10,
  },
  secondaryBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchBtn: {
    backgroundColor: COLORS.primary,
    width: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: { fontSize: 13, color: COLORS.dangerText },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  resultText: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  stepperInfo: { flex: 1, gap: 2 },
  stepperLabel: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  stepperSub: { fontSize: 12, color: COLORS.textMuted },
  stepperBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  stepValue: { minWidth: 40, textAlign: 'center', fontWeight: '700', color: COLORS.text },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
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
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeBtnSelected: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  modeBtnAlarmSelected: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  modeBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  modeBtnTextSelected: { color: COLORS.primary, fontWeight: '700' },
  modeBtnAlarmTextSelected: { color: COLORS.dangerText, fontWeight: '700' },
});
