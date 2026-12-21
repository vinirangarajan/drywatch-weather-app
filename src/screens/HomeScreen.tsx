import React, { useMemo, useState } from 'react';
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
import { ThemeColors } from '../theme';
import {
  AlertMode,
  DamageAssessment,
  DryingEstimate,
  DryingPlacement,
  DryingSession,
  FABRIC_OPTIONS,
  FabricType,
  ForecastSlot,
  ThemeMode,
  WeatherBundle,
} from '../types/weather';
import { formatDuration } from '../services/dryingEngine';

interface HomeScreenProps {
  colors: ThemeColors;
  themeMode: ThemeMode;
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
  onSelectPlacement: (placement: DryingPlacement) => void;
  onSelectAlertMode: (mode: AlertMode) => void;
  onCycleTheme: () => void;
  onToggleSession: () => void;
  onUseGps: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  colors,
  themeMode,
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
  onSelectPlacement,
  onSelectAlertMode,
  onCycleTheme,
  onToggleSession,
  onUseGps,
  onOpenSettings,
}: HomeScreenProps) {
  const [selectedSlot, setSelectedSlot] = useState<ForecastSlot | null>(null);

  const riskStyle =
    assessment?.level === 'danger'
      ? {
          bg: colors.dangerBg,
          border: colors.dangerBorder,
          text: colors.dangerText,
          icon: 'warning' as const,
        }
      : assessment?.level === 'caution'
      ? {
          bg: colors.cautionBg,
          border: colors.cautionBorder,
          text: colors.cautionText,
          icon: 'alert-circle' as const,
        }
      : {
          bg: colors.safeBg,
          border: colors.safeBorder,
          text: colors.safeText,
          icon: 'checkmark-circle' as const,
        };

  const selectedFabricInfo = useMemo(
    () => FABRIC_OPTIONS.find((f) => f.id === session.fabricType) ?? FABRIC_OPTIONS[0],
    [session.fabricType]
  );

  const progressInfo = useMemo(() => {
    if (!session.isActive || !session.startedAt || !session.estimatedDoneAt) return null;
    const total = Math.max(1, session.estimatedDoneAt - session.startedAt);
    const elapsed = Math.max(0, Date.now() - session.startedAt);
    const pct = Math.min(100, Math.round((elapsed / total) * 100));
    const remainingMins = Math.max(
      0,
      Math.round((session.estimatedDoneAt - Date.now()) / 60000)
    );
    const doneTimeStr = new Date(session.estimatedDoneAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    return { pct, remainingMins, doneTimeStr };
  }, [session.isActive, session.startedAt, session.estimatedDoneAt]);

  const dryingScore = useMemo(() => {
    if (!bundle) return null;
    if (assessment?.level === 'danger') return 20;
    const tempScore = Math.min(40, Math.max(10, (bundle.current.tempC / 32) * 40));
    const humScore = Math.min(
      40,
      Math.max(5, ((100 - bundle.current.humidityPct) / 65) * 40)
    );
    const windScore = Math.min(20, Math.max(5, (bundle.current.windKmh / 20) * 20));
    return Math.min(99, Math.round(tempScore + humScore + windScore));
  }, [assessment?.level, bundle]);

  const themeIcon =
    themeMode === 'dark'
      ? 'moon'
      : themeMode === 'light'
      ? 'sunny'
      : 'contrast-outline';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {/* Top Location + Quick Theme + Settings Bar */}
      <View style={styles.headerRow}>
        <Pressable
          style={[
            styles.locationPill,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={onUseGps}
        >
          <Ionicons name="location" size={16} color={colors.primary} />
          <Text style={[styles.locationText, { color: colors.text }]} numberOfLines={1}>
            {bundle?.location.name ?? 'Tap to detect GPS location'}
            {bundle?.location.country ? `, ${bundle.location.country}` : ''}
          </Text>
          <Ionicons name="refresh-circle-outline" size={18} color={colors.textMuted} />
        </Pressable>

        <Pressable
          style={[
            styles.iconBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={onCycleTheme}
          accessibilityLabel="Switch theme"
        >
          <Ionicons name={themeIcon} size={20} color={colors.primary} />
        </Pressable>

        <Pressable
          style={[
            styles.iconBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={onOpenSettings}
          accessibilityLabel="Open settings"
        >
          <Ionicons name="options-outline" size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Prompt if no location set yet */}
      {!hasLocation && !loading && (
        <View
          style={[
            styles.setupCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="navigate-circle-outline" size={34} color={colors.primary} />
          <Text style={[styles.setupTitle, { color: colors.text }]}>
            Set your drying location
          </Text>
          <Text style={[styles.setupSub, { color: colors.textSecondary }]}>
            Allow GPS or search your city so DryWatch can monitor local rain, storm, snow,
            and heavy breeze.
          </Text>
          <View style={styles.setupActions}>
            <Pressable
              style={[styles.setupBtnPrimary, { backgroundColor: colors.primary }]}
              onPress={onUseGps}
            >
              <Text style={styles.setupBtnPrimaryText}>Use GPS</Text>
            </Pressable>
            <Pressable
              style={[
                styles.setupBtnSecondary,
                { backgroundColor: colors.primaryLight },
              ]}
              onPress={onOpenSettings}
            >
              <Text style={[styles.setupBtnSecondaryText, { color: colors.primary }]}>
                Search City
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {errorMsg && (
        <View
          style={[
            styles.errorBox,
            { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={18} color={colors.dangerText} />
          <Text style={[styles.errorText, { color: colors.dangerText }]}>{errorMsg}</Text>
        </View>
      )}

      {loading && !bundle ? (
        <View style={[styles.loadingCard, { backgroundColor: colors.surface }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Checking local weather...
          </Text>
        </View>
      ) : null}

      {/* Weather Damage Risk Banner + Drying Score */}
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
            {dryingScore !== null && (
              <View
                style={[
                  styles.scorePill,
                  { backgroundColor: colors.surface, borderColor: riskStyle.border },
                ]}
              >
                <Text style={[styles.scoreText, { color: riskStyle.text }]}>
                  {dryingScore}% Score
                </Text>
              </View>
            )}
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

      {/* Interactive Laundry Drying Monitor Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Laundry Drying Monitor
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: session.isActive ? colors.safeBg : colors.surfaceMuted,
              },
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                {
                  color: session.isActive ? colors.safeText : colors.textMuted,
                },
              ]}
            >
              {session.isActive ? 'Monitoring Active' : 'Not Drying'}
            </Text>
          </View>
        </View>

        {/* Fabric Selector */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Fabric Type</Text>
        <View style={styles.fabricRow}>
          {FABRIC_OPTIONS.map((f) => {
            const selected = session.fabricType === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => onSelectFabric(f.id)}
                style={[
                  styles.fabricChip,
                  {
                    backgroundColor: selected
                      ? colors.primaryLight
                      : colors.surfaceMuted,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.fabricChipText,
                    { color: selected ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.fabricTip, { color: colors.textMuted }]}>
          {selectedFabricInfo.description}
        </Text>

        {/* Placement Selector: Sun vs Shade */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          Drying Spot
        </Text>
        <View style={styles.modeRow}>
          {(
            [
              { id: 'sun', label: 'Direct Sun', icon: 'sunny-outline' },
              { id: 'shade', label: 'Covered / Shade', icon: 'umbrella-outline' },
            ] as const
          ).map((spot) => {
            const selected = session.placement === spot.id;
            return (
              <Pressable
                key={spot.id}
                onPress={() => onSelectPlacement(spot.id)}
                style={[
                  styles.modePill,
                  {
                    backgroundColor: selected
                      ? colors.primaryLight
                      : colors.surfaceMuted,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={spot.icon}
                  size={15}
                  color={selected ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.modePillText,
                    { color: selected ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {spot.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Drying Estimate + Live Progress Bar */}
        {estimate && (
          <View
            style={[
              styles.estimateBox,
              { backgroundColor: colors.bg, borderColor: colors.border },
            ]}
          >
            <View style={styles.estimateTop}>
              <View>
                <Text style={[styles.estimateLabel, { color: colors.textMuted }]}>
                  Estimated Drying Time (Min 3h)
                </Text>
                <Text style={[styles.estimateValue, { color: colors.text }]}>
                  {estimate.formattedTime}
                </Text>
              </View>
              <View style={[styles.rateBadge, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.rateBadgeText, { color: colors.primary }]}>
                  {estimate.dryingRate.toUpperCase()}
                </Text>
              </View>
            </View>
            <Text style={[styles.estimateSummary, { color: colors.textSecondary }]}>
              {estimate.summary}
            </Text>

            {progressInfo && (
              <View style={[styles.progressWrap, { borderTopColor: colors.border }]}>
                <View style={styles.progressHeader}>
                  <Text style={[styles.timerText, { color: colors.primary }]}>
                    {progressInfo.remainingMins > 0
                      ? `${formatDuration(progressInfo.remainingMins)} left • Done ~${progressInfo.doneTimeStr}`
                      : 'Estimated drying time reached!'}
                  </Text>
                  <Text style={[styles.progressPct, { color: colors.textMuted }]}>
                    {progressInfo.pct}%
                  </Text>
                </View>
                <View
                  style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: colors.primary,
                        width: `${progressInfo.pct}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            )}
          </View>
        )}

        {/* Notification Style: Alert vs Alarm */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          When Rain, Storm, Snow or Heavy Breeze Hits
        </Text>
        <View style={styles.modeRow}>
          <Pressable
            style={[
              styles.modePill,
              {
                backgroundColor:
                  alertMode === 'alert' ? colors.primaryLight : colors.surfaceMuted,
                borderColor: alertMode === 'alert' ? colors.primary : colors.border,
              },
            ]}
            onPress={() => onSelectAlertMode('alert')}
          >
            <Ionicons
              name="notifications-outline"
              size={15}
              color={alertMode === 'alert' ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.modePillText,
                { color: alertMode === 'alert' ? colors.primary : colors.textSecondary },
              ]}
            >
              Send Alert
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.modePill,
              {
                backgroundColor:
                  alertMode === 'alarm' ? colors.dangerBg : colors.surfaceMuted,
                borderColor: alertMode === 'alarm' ? colors.dangerBorder : colors.border,
              },
            ]}
            onPress={() => onSelectAlertMode('alarm')}
          >
            <Ionicons
              name="alarm-outline"
              size={15}
              color={alertMode === 'alarm' ? colors.dangerText : colors.textSecondary}
            />
            <Text
              style={[
                styles.modePillText,
                {
                  color:
                    alertMode === 'alarm' ? colors.dangerText : colors.textSecondary,
                },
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
            { backgroundColor: session.isActive ? '#0F766E' : colors.primary },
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
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Current Conditions
          </Text>
          <Text style={[styles.conditionSubtitle, { color: colors.textSecondary }]}>
            {bundle.current.conditionTitle} — {bundle.current.conditionDescription}
          </Text>
          <View style={styles.metricsGrid}>
            <View style={[styles.metricItem, { backgroundColor: colors.bg }]}>
              <Ionicons name="thermometer-outline" size={20} color={colors.primary} />
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {Math.round(bundle.current.tempC)}°C
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Temp</Text>
            </View>
            <View style={[styles.metricItem, { backgroundColor: colors.bg }]}>
              <Ionicons name="water-outline" size={20} color={colors.primary} />
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {bundle.current.humidityPct}%
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                Humidity
              </Text>
            </View>
            <View style={[styles.metricItem, { backgroundColor: colors.bg }]}>
              <Ionicons name="flag-outline" size={20} color={colors.primary} />
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {bundle.current.windKmh} km/h
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Wind</Text>
            </View>
            <View style={[styles.metricItem, { backgroundColor: colors.bg }]}>
              <Ionicons name="cloudy-outline" size={20} color={colors.primary} />
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {bundle.current.cloudPct}%
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                Clouds
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Interactive Upcoming Forecast */}
      {bundle && bundle.forecast.length > 0 && (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              Next Hours Forecast
            </Text>
            <Text style={[styles.tapHint, { color: colors.textMuted }]}>
              Tap an hour for details
            </Text>
          </View>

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
              const isSelected = selectedSlot?.timestampMs === slot.timestampMs;

              return (
                <Pressable
                  key={slot.timestampMs}
                  onPress={() =>
                    setSelectedSlot(isSelected ? null : slot)
                  }
                  style={[
                    styles.forecastCard,
                    {
                      backgroundColor: highRain ? colors.dangerBg : colors.bg,
                      borderColor: isSelected
                        ? colors.primary
                        : highRain
                        ? colors.dangerBorder
                        : colors.border,
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.forecastTime, { color: colors.text }]}>
                    {timeStr}
                  </Text>
                  <Text style={[styles.forecastCond, { color: colors.textSecondary }]}>
                    {slot.conditionTitle}
                  </Text>
                  <Text style={[styles.forecastTemp, { color: colors.text }]}>
                    {Math.round(slot.tempC)}°C
                  </Text>
                  <Text
                    style={[
                      styles.forecastRain,
                      {
                        color: highRain ? colors.dangerText : colors.textSecondary,
                        fontWeight: highRain ? '700' : '400',
                      },
                    ]}
                  >
                    💧 {slot.rainProbPct}%
                  </Text>
                  <Text style={[styles.forecastWind, { color: colors.textMuted }]}>
                    💨 {slot.windKmh} km/h
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {selectedSlot && (
            <View
              style={[
                styles.slotDetailBox,
                { backgroundColor: colors.bg, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.slotDetailTitle, { color: colors.text }]}>
                {new Date(selectedSlot.timestampMs).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                — {selectedSlot.conditionDescription}
              </Text>
              <Text style={[styles.slotDetailText, { color: colors.textSecondary }]}>
                Temp: {Math.round(selectedSlot.tempC)}°C • Humidity:{' '}
                {selectedSlot.humidityPct}% • Wind: {selectedSlot.windKmh} km/h • Rain
                chance: {selectedSlot.rainProbPct}%
              </Text>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  locationPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  locationText: { flex: 1, fontSize: 14, fontWeight: '600' },
  iconBtn: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  setupCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
  },
  setupTitle: { fontSize: 16, fontWeight: '700' },
  setupSub: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  setupActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  setupBtnPrimary: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  setupBtnPrimaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  setupBtnSecondary: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  setupBtnSecondaryText: { fontWeight: '700', fontSize: 13 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { flex: 1, fontSize: 13 },
  loadingCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: { fontSize: 14 },
  riskCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    gap: 6,
  },
  riskHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  riskTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  scorePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  scoreText: { fontSize: 11, fontWeight: '800' },
  riskSub: { fontSize: 14, lineHeight: 20 },
  reasonList: { marginTop: 4, gap: 2 },
  reasonItem: { fontSize: 13, lineHeight: 18 },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  tapHint: { fontSize: 11, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusBadgeText: { fontSize: 12, fontWeight: '700' },
  sectionLabel: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  fabricRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fabricChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  fabricChipText: { fontSize: 13, fontWeight: '600' },
  fabricTip: { fontSize: 12, marginTop: -4 },
  estimateBox: {
    borderRadius: 12,
    padding: 14,
    gap: 6,
    borderWidth: 1,
  },
  estimateTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  estimateLabel: { fontSize: 12, fontWeight: '600' },
  estimateValue: { fontSize: 26, fontWeight: '800' },
  rateBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rateBadgeText: { fontSize: 11, fontWeight: '700' },
  estimateSummary: { fontSize: 13, lineHeight: 18 },
  progressWrap: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timerText: { fontSize: 12, fontWeight: '700', flex: 1 },
  progressPct: { fontSize: 12, fontWeight: '700' },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 2,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  conditionSubtitle: {
    fontSize: 13,
    textTransform: 'capitalize',
    marginTop: -4,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricItem: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  metricValue: { fontSize: 15, fontWeight: '700' },
  metricLabel: { fontSize: 11 },
  forecastScroll: { marginHorizontal: -4 },
  forecastCard: {
    width: 96,
    borderRadius: 12,
    padding: 10,
    marginHorizontal: 4,
    alignItems: 'center',
    gap: 4,
  },
  forecastTime: { fontSize: 12, fontWeight: '700' },
  forecastCond: { fontSize: 11 },
  forecastTemp: { fontSize: 16, fontWeight: '700' },
  forecastRain: { fontSize: 11 },
  forecastWind: { fontSize: 11 },
  slotDetailBox: {
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    gap: 3,
  },
  slotDetailTitle: { fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
  slotDetailText: { fontSize: 12, lineHeight: 17 },
  modeRow: { flexDirection: 'row', gap: 8 },
  modePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  modePillText: { fontSize: 13, fontWeight: '600' },
});
