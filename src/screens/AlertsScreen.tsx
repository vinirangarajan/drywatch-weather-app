import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { AlertHistoryItem } from '../types/weather';

interface AlertsScreenProps {
  history: AlertHistoryItem[];
  onSendTestNotification: () => void;
  onClearHistory: () => void;
}

export function AlertsScreen({
  history,
  onSendTestNotification,
  onClearHistory,
}: AlertsScreenProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Weather Alerts</Text>
        {history.length > 0 && (
          <Pressable onPress={onClearHistory}>
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        )}
      </View>

      <Pressable style={styles.testBtn} onPress={onSendTestNotification}>
        <Ionicons name="notifications-outline" size={18} color="#FFFFFF" />
        <Text style={styles.testBtnText}>Send Test Alert Notification</Text>
      </Pressable>

      {history.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="shield-checkmark-outline" size={40} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No alerts triggered yet</Text>
          <Text style={styles.emptySub}>
            When you tap "I Hung Clothes Outside", DryWatch checks OpenWeatherMap in the
            background and alerts you here if rain, strong wind, or high humidity threatens
            your clothes.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {history.map((item) => {
            const isDanger = item.level === 'danger';
            return (
              <View
                key={item.id}
                style={[
                  styles.alertCard,
                  {
                    backgroundColor: isDanger ? COLORS.dangerBg : COLORS.cautionBg,
                    borderColor: isDanger ? COLORS.dangerBorder : COLORS.cautionBorder,
                  },
                ]}
              >
                <View style={styles.alertTop}>
                  <Ionicons
                    name={isDanger ? 'warning' : 'alert-circle'}
                    size={18}
                    color={isDanger ? COLORS.dangerText : COLORS.cautionText}
                  />
                  <Text
                    style={[
                      styles.alertTitle,
                      { color: isDanger ? COLORS.dangerText : COLORS.cautionText },
                    ]}
                  >
                    {item.title}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.alertMsg,
                    { color: isDanger ? COLORS.dangerText : COLORS.cautionText },
                  ]}
                >
                  {item.message}
                </Text>
                <Text style={styles.alertTime}>
                  {new Date(item.timestamp).toLocaleString()}
                </Text>
              </View>
            );
          })}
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
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  clearText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
  },
  testBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  list: { gap: 10 },
  alertCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    gap: 4,
  },
  alertTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  alertTitle: { fontSize: 15, fontWeight: '700', flex: 1 },
  alertMsg: { fontSize: 13, lineHeight: 18 },
  alertTime: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
});

