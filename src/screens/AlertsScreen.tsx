import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../theme';
import { AlertHistoryItem, AlertMode, DamageRiskLevel } from '../types/weather';

interface AlertsScreenProps {
  colors: ThemeColors;
  history: AlertHistoryItem[];
  isMonitoring: boolean;
  alertMode: AlertMode;
  locationName: string | null;
  onClearHistory: () => void;
}

type FilterOption = 'all' | DamageRiskLevel;

function formatRelativeTime(timestampMs: number): string {
  const diffMins = Math.max(0, Math.round((Date.now() - timestampMs) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const hours = Math.floor(diffMins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(timestampMs).toLocaleDateString();
}

export function AlertsScreen({
  colors,
  history,
  isMonitoring,
  alertMode,
  locationName,
  onClearHistory,
}: AlertsScreenProps) {
  const [filter, setFilter] = useState<FilterOption>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return history;
    return history.filter((item) => item.level === filter);
  }, [filter, history]);

  const dangerCount = useMemo(
    () => history.filter((h) => h.level === 'danger').length,
    [history]
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]}>Weather Alerts</Text>
        {history.length > 0 && (
          <Pressable
            onPress={onClearHistory}
            style={[styles.clearBtn, { backgroundColor: colors.surfaceMuted }]}
          >
            <Ionicons name="trash-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.clearText, { color: colors.textSecondary }]}>Clear</Text>
          </Pressable>
        )}
      </View>

      {/* Live Monitor Status Banner */}
      <View
        style={[
          styles.statusCard,
          {
            backgroundColor: isMonitoring ? colors.safeBg : colors.surface,
            borderColor: isMonitoring ? colors.safeBorder : colors.border,
          },
        ]}
      >
        <View style={styles.statusLeft}>
          <View
            style={[
              styles.statusIconWrap,
              {
                backgroundColor: isMonitoring ? colors.safeBorder : colors.surfaceMuted,
              },
            ]}
          >
            <Ionicons
              name={isMonitoring ? 'radio' : 'moon-outline'}
              size={18}
              color={isMonitoring ? '#FFFFFF' : colors.textMuted}
            />
          </View>
          <View style={styles.statusInfo}>
            <Text
              style={[
                styles.statusTitle,
                { color: isMonitoring ? colors.safeText : colors.text },
              ]}
            >
              {isMonitoring ? 'Background Sky Watch Active' : 'Sky Watch Paused'}
            </Text>
            <Text
              style={[
                styles.statusSub,
                { color: isMonitoring ? colors.safeText : colors.textMuted },
              ]}
            >
              {locationName ? `${locationName} • ` : ''}
              {alertMode === 'alarm' ? 'Loud Alarm Mode' : 'Standard Alert Mode'}
            </Text>
          </View>
        </View>
        {dangerCount > 0 && (
          <View style={[styles.countPill, { backgroundColor: colors.dangerBg }]}>
            <Text style={[styles.countPillText, { color: colors.dangerText }]}>
              {dangerCount} Urgent
            </Text>
          </View>
        )}
      </View>

      {/* Filter Chips */}
      {history.length > 0 && (
        <View style={styles.filterRow}>
          {(['all', 'danger', 'caution'] as FilterOption[]).map((opt) => {
            const active = filter === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => setFilter(opt)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primaryLight : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {opt === 'all' ? 'All' : opt === 'danger' ? 'Urgent' : 'Caution'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {filtered.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View
            style={[styles.emptyIconWrap, { backgroundColor: colors.primaryLight }]}
          >
            <Ionicons name="shield-checkmark-outline" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {history.length === 0 ? 'All clear — no alerts yet' : 'No matching alerts'}
          </Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            When you start a drying session on the Drying tab, DryWatch monitors rain,
            storms, snowfall, and heavy breeze in the background and logs every alert here.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((item) => {
            const isDanger = item.level === 'danger';
            const cardBg = isDanger ? colors.dangerBg : colors.cautionBg;
            const cardBorder = isDanger ? colors.dangerBorder : colors.cautionBorder;
            const textColor = isDanger ? colors.dangerText : colors.cautionText;

            return (
              <View
                key={item.id}
                style={[
                  styles.alertCard,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <View style={styles.alertTop}>
                  <Ionicons
                    name={isDanger ? 'warning' : 'alert-circle'}
                    size={18}
                    color={textColor}
                  />
                  <Text style={[styles.alertTitle, { color: textColor }]}>
                    {item.title}
                  </Text>
                  <View
                    style={[
                      styles.severityBadge,
                      { borderColor: cardBorder, backgroundColor: colors.surface },
                    ]}
                  >
                    <Text style={[styles.severityText, { color: textColor }]}>
                      {isDanger ? 'URGENT' : 'CAUTION'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.alertMsg, { color: textColor }]}>{item.message}</Text>

                <View style={styles.alertFooter}>
                  <Ionicons name="time-outline" size={12} color={colors.textMuted} />
                  <Text style={[styles.alertTime, { color: colors.textMuted }]}>
                    {formatRelativeTime(item.timestamp)} •{' '}
                    {new Date(item.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            );
          })}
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
  },
  title: { fontSize: 22, fontWeight: '800' },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearText: { fontSize: 13, fontWeight: '600' },
  statusCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  statusIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusInfo: { flex: 1, gap: 2 },
  statusTitle: { fontSize: 14, fontWeight: '700' },
  statusSub: { fontSize: 12 },
  countPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  countPillText: { fontSize: 11, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: { fontSize: 12, fontWeight: '700' },
  emptyCard: {
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  list: { gap: 10 },
  alertCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    gap: 6,
  },
  alertTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  alertTitle: { fontSize: 15, fontWeight: '700', flex: 1 },
  severityBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  severityText: { fontSize: 10, fontWeight: '800' },
  alertMsg: { fontSize: 13, lineHeight: 19 },
  alertFooter: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  alertTime: { fontSize: 11 },
});
