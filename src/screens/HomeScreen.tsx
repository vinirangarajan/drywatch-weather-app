import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';
import {
  AlertMode,
  DamageAssessment,
  DryingEstimate,
  DryingSession,
  FABRIC_OPTIONS,
  FabricType,
  WeatherBundle,
} from '../types/weather';
import { formatDuration } from '../services/dryingEngine';

interface HomeScreenProps {
  bundle: WeatherBundle | null;
  assessment: DamageAssessment | null;
  estimate: DryingEstimate | null;
  session: DryingSession;
  loading: boolean;
  errorMsg: string | null;
  hasLocation: boolean;
  alertMode: AlertMode;
  onRefresh: () => void;
  onSelectFabric: (fabric: FabricType) => void;
  onSelectAlertMode: (mode: AlertMode) => void;
  onToggleSession: () => void;
  onUseGps: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  bundle,
  assessment,
  estimate,
  session,
  loading,
  errorMsg,
  hasLocation,
  alertMode,
  onRefresh,
  onSelectFabric,
  onSelectAlertMode,
  onToggleSession,
  onUseGps,
  onOpenSettings,
}: HomeScreenProps) {
  const riskStyle =
    assessment?.level === 'danger'
      ? {
          bg: COLORS.dangerBg,
          border: COLORS.dangerBorder,
          text: COLORS.dangerText,
          icon: 'warning' as const,
        }
      : assessment?.level === 'caution'
      ? {
          bg: COLORS.cautionBg,
          border: COLORS.cautionBorder,
          text: COLORS.cautionText,
          icon: 'alert-circle' as const,
        }
      : {
          bg: COLORS.safeBg,
          border: COLORS.safeBorder,
          text: COLORS.safeText,
          icon: 'checkmark-circle' as const,
        };

  const remainingMins =
    session.isActive && session.estimatedDoneAt
      ? Math.max(0, Math.round((session.estimatedDoneAt - Date.now()) / 60000))
      : null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} />}
    >
      {/* Top Location Bar */}
      <View style={styles.headerRow}>
        <Pressable style={styles.locationPill} onPress={onUseGps}>
          <Ionicons name="location" size={16} color={COLORS.primary} />
          <Text style={styles.locationText} numberOfLines={1}>
            {bundle?.location.name ?? 'Tap to detect GPS location'}
            {bundle?.location.country ? `, ${bundle.location.country}` : ''}
          </Text>
          <Ionicons name="refresh-circle-outline" size={18} color={COLORS.textMuted} />
        </Pressable>

        <Pressable style={styles.iconBtn} onPress={onOpenSettings}>
          <Ionicons name="options-outline" size={20} color={COLORS.text} />
        </Pressable>
      </View>

      {/* Prompt if no location set yet */}
      {!hasLocation && !loading && (
        <View style={styles.setupCard}>
          <Ionicons name="navigate-circle-outline" size={32} color={COLORS.primary} />
          <Text style={styles.setupTitle}>Set your drying location</Text>
          <Text style={styles.setupSub}>
            Allow GPS or search your city so DryWatch can monitor local rain, wind, and humidity.
          </Text>
          <View style={styles.setupActions}>
            <Pressable style={styles.setupBtnPrimary} onPress={onUseGps}>
              <Text style={styles.setupBtnPrimaryText}>Use GPS</Text>
            </Pressable>
            <Pressable style={styles.setupBtnSecondary} onPress={onOpenSettings}>
              <Text style={styles.setupBtnSecondaryText}>Search City</Text>
            </Pressable>
          </View>
        </View>
      )}

      {errorMsg && (
        <View style={styles.errorBox}>
          <Ionicons name="cloud-offline-outline" size={18} color={COLORS.dangerText} />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      )}

      {loading && !bundle ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Checking local weather...</Text>
        </View>
      ) : null}

      {/* Weather Damage Risk Banner */}
      {assessment && (
        <View
          style={[
            styles.riskCard,
            { backgroundColor: riskStyle.bg, borderColor: riskStyle.border },
          ]}
        >
          <View style={styles.riskHeader}>
            <Ionicons name={riskStyle.icon} size={24} color={riskStyle.text} />
            <Text style={[styles.riskTitle, { color: riskStyle.text }]}>
              {assessment.headline}
            </Text>
          </View>
          <Text style={[styles.riskSub, { color: riskStyle.text }]}>
            {assessment.subtext}
          </Text>
          {assessment.reasons.length > 1 && (
            <View style={styles.reasonList}>
              {assessment.reasons.slice(1).map((r, idx) => (
                <Text key={idx} style={[styles.reasonItem, { color: riskStyle.text }]}>
                  • {r}
                </Text>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Drying Session + Estimator Card */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Laundry Drying Monitor</Text>
          <View
            style={[
              styles.statusBadge,
              session.isActive ? styles.statusActive : styles.statusIdle,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                session.isActive ? styles.statusActiveText : styles.statusIdleText,
              ]}
            >
              {session.isActive ? 'Monitoring Active' : 'Not Drying'}
            </Text>
          </View>
        </View>

        {/* Fabric Selector */}
        <Text style={styles.sectionLabel}>Fabric Type</Text>
        <View style={styles.fabricRow}>
          {FABRIC_OPTIONS.map((f) => {
            const selected = session.fabricType === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => onSelectFabric(f.id)}
                style={[styles.fabricChip, selected && styles.fabricChipSelected]}
              >
                <Text
                  style={[
                    styles.fabricChipText,
                    selected && styles.fabricChipTextSelected,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Drying Estimate Box */}
        {estimate && (
          <View style={styles.estimateBox}>
            <View style={styles.estimateTop}>
              <View>
                <Text style={styles.estimateLabel}>Estimated Drying Time</Text>
                <Text style={styles.estimateValue}>{estimate.formattedTime}</Text>
              </View>
              <View style={styles.rateBadge}>
                <Text style={styles.rateBadgeText}>
                  {estimate.dryingRate.toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={styles.estimateSummary}>{estimate.summary}</Text>

            {session.isActive && remainingMins !== null && (
              <View style={styles.timerRow}>
                <Ionicons name="time-outline" size={16} color={COLORS.primary} />
                <Text style={styles.timerText}>
                  {remainingMins > 0
                    ? `Approx. ${formatDuration(remainingMins)} remaining`
                    : 'Estimated drying time reached — check your clothes!'}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Notification Style: Alert vs Alarm */}
        <Text style={styles.sectionLabel}>When Rain, Storm, Snow or Heavy Breeze Hits</Text>
        <View style={styles.modeRow}>
          <Pressable
            style={[
              styles.modePill,
              alertMode === 'alert' && styles.modePillSelected,
            ]}
            onPress={() => onSelectAlertMode('alert')}
          >
            <Ionicons
              name="notifications-outline"
              size={15}
              color={alertMode === 'alert' ? COLORS.primary : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.modePillText,
                alertMode === 'alert' && styles.modePillTextSelected,
              ]}
            >
              Send Alert
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.modePill,
              alertMode === 'alarm' && styles.modePillAlarmSelected,
            ]}
            onPress={() => onSelectAlertMode('alarm')}
          >
            <Ionicons
              name="alarm-outline"
              size={15}
              color={alertMode === 'alarm' ? COLORS.dangerText : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.modePillText,
                alertMode === 'alarm' && styles.modePillAlarmTextSelected,
              ]}
            >
              Trigger Alarm
            </Text>
          </Pressable>
        </View>

        {/* Primary Action Button */}
        <Pressable
          style={[
            styles.primaryBtn,
            session.isActive ? styles.stopBtn : styles.startBtn,
          ]}
          onPress={onToggleSession}
        >
          <Ionicons
            name={session.isActive ? 'checkmark-done' : 'shirt-outline'}
            size={20}
            color="#FFFFFF"
          />
          <Text style={styles.primaryBtnText}>
            {session.isActive
              ? 'I Took Clothes Inside (Stop Alerts)'
              : 'I Hung Clothes Outside (Start Alerts)'}
          </Text>
        </Pressable>
      </View>

      {/* Current Weather Metrics */}
      {bundle && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current Conditions</Text>
          <Text style={styles.conditionSubtitle}>
            {bundle.current.conditionTitle} — {bundle.current.conditionDescription}
          </Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Ionicons name="thermometer-outline" size={20} color={COLORS.primary} />
              <Text style={styles.metricValue}>{Math.round(bundle.current.tempC)}°C</Text>
              <Text style={styles.metricLabel}>Temp</Text>
            </View>
            <View style={styles.metricItem}>
              <Ionicons name="water-outline" size={20} color={COLORS.primary} />
              <Text style={styles.metricValue}>{bundle.current.humidityPct}%</Text>
              <Text style={styles.metricLabel}>Humidity</Text>
            </View>
            <View style={styles.metricItem}>
              <Ionicons name="flag-outline" size={20} color={COLORS.primary} />
              <Text style={styles.metricValue}>{bundle.current.windKmh} km/h</Text>
              <Text style={styles.metricLabel}>Wind</Text>
            </View>
            <View style={styles.metricItem}>
              <Ionicons name="cloudy-outline" size={20} color={COLORS.primary} />
              <Text style={styles.metricValue}>{bundle.current.cloudPct}%</Text>
              <Text style={styles.metricLabel}>Clouds</Text>
            </View>
          </View>
        </View>
      )}

      {/* Upcoming Forecast */}
      {bundle && bundle.forecast.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Next Hours Forecast</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.forecastScroll}
          >
            {bundle.forecast.slice(0, 6).map((slot) => {
              const timeStr = new Date(slot.timestampMs).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              const highRain = slot.rainProbPct >= 35 || slot.rain3hMm > 0;
              return (
                <View
                  key={slot.timestampMs}
                  style={[styles.forecastCard, highRain && styles.forecastCardWarn]}
                >
                  <Text style={styles.forecastTime}>{timeStr}</Text>
                  <Text style={styles.forecastCond}>{slot.conditionTitle}</Text>
                  <Text style={styles.forecastTemp}>{Math.round(slot.tempC)}°C</Text>
                  <Text
                    style={[
                      styles.forecastRain,
                      highRain && { color: COLORS.dangerText, fontWeight: '700' },
                    ]}
                  >
                    💧 {slot.rainProbPct}%
                  </Text>
                  <Text style={styles.forecastWind}>💨 {slot.windKmh} km/h</Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  locationPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  locationText: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.text },
  iconBtn: {
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  setupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  setupTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  setupSub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 18 },
  setupActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  setupBtnPrimary: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  setupBtnPrimaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  setupBtnSecondary: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  setupBtnSecondaryText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { flex: 1, fontSize: 13, color: COLORS.dangerText },
  loadingCard: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: { fontSize: 14, color: COLORS.textSecondary },
  riskCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    gap: 6,
  },
  riskHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  riskTitle: { fontSize: 17, fontWeight: '700', flex: 1 },
  riskSub: { fontSize: 14, lineHeight: 20 },
  reasonList: { marginTop: 4, gap: 2 },
  reasonItem: { fontSize: 13, lineHeight: 18 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusActive: { backgroundColor: COLORS.safeBg },
  statusIdle: { backgroundColor: COLORS.surfaceMuted },
  statusBadgeText: { fontSize: 12, fontWeight: '700' },
  statusActiveText: { color: COLORS.safeText },
  statusIdleText: { color: COLORS.textMuted },
  sectionLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  fabricRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fabricChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fabricChipSelected: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  fabricChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  fabricChipTextSelected: { color: COLORS.primary },
  estimateBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  estimateTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  estimateLabel: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
  estimateValue: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  rateBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rateBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  estimateSummary: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  timerText: { fontSize: 13, fontWeight: '600', color: COLORS.primary, flex: 1 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  startBtn: { backgroundColor: COLORS.primary },
  stopBtn: { backgroundColor: '#0F766E' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  conditionSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textTransform: 'capitalize',
    marginTop: -6,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricItem: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  metricValue: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  metricLabel: { fontSize: 11, color: COLORS.textMuted },
  forecastScroll: { marginHorizontal: -4 },
  forecastCard: {
    width: 96,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 10,
    marginHorizontal: 4,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  forecastCardWarn: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  forecastTime: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  forecastCond: { fontSize: 11, color: COLORS.textSecondary },
  forecastTemp: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  forecastRain: { fontSize: 11, color: COLORS.textSecondary },
  forecastWind: { fontSize: 11, color: COLORS.textMuted },
  modeRow: { flexDirection: 'row', gap: 8 },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modePillSelected: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  modePillAlarmSelected: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  modePillText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  modePillTextSelected: { color: COLORS.primary, fontWeight: '700' },
  modePillAlarmTextSelected: { color: COLORS.dangerText, fontWeight: '700' },
});
