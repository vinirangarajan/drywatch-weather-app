import { Platform, Vibration } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AlertMode, DamageRiskLevel } from '../types/weather';
import { getDoneNotificationId, setDoneNotificationId } from './storage';

export const ALERT_CHANNEL_ID = 'drywatch-alerts';
export const ALARM_CHANNEL_ID = 'drywatch-alarm';
export const DONE_CHANNEL_ID = 'drywatch-done';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function initNotifications(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ALERT_CHANNEL_ID, {
      name: 'Weather Damage Alerts',
      description: 'Standard alerts when rain, storm, snow, or strong wind threatens clothes',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: '#EF4444',
    });

    await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
      name: 'Weather Damage Alarms',
      description: 'Urgent loud alarm notifications for rain, storm, snow, or heavy breeze',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 800, 300, 800, 300, 800, 300, 800],
      lightColor: '#DC2626',
      bypassDnd: true,
    });

    await Notifications.setNotificationChannelAsync(DONE_CHANNEL_ID, {
      name: 'Drying Complete Reminders',
      description: 'Reminders when your laundry is estimated to be dry',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#10B981',
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function sendWeatherAlertNotification(
  level: DamageRiskLevel,
  title: string,
  body: string,
  mode: AlertMode = 'alert'
): Promise<void> {
  const isAlarm = mode === 'alarm';
  const prefix = isAlarm ? '🚨 ALARM: ' : level === 'danger' ? '⚠️ ' : '🌤️ ';
  const channelId = isAlarm ? ALARM_CHANNEL_ID : ALERT_CHANNEL_ID;

  if (isAlarm) {
    Vibration.vibrate([0, 700, 250, 700, 250, 700], false);
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${prefix}${title}`,
      body,
      sound: true,
      sticky: isAlarm,
      priority: isAlarm
        ? Notifications.AndroidNotificationPriority.MAX
        : Notifications.AndroidNotificationPriority.HIGH,
    },
    trigger: Platform.OS === 'android' ? { channelId } : null,
  });
}

export function stopAlarmVibration(): void {
  Vibration.cancel();
}

export async function scheduleDryingCompleteNotification(
  minutesFromNow: number
): Promise<void> {
  await cancelDryingCompleteNotification();
  if (minutesFromNow < 5) return;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '👕 Clothes should be dry!',
      body: 'Your estimated drying time is complete. Check your laundry and bring it in.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.round(minutesFromNow * 60),
      repeats: false,
      ...(Platform.OS === 'android' ? { channelId: DONE_CHANNEL_ID } : {}),
    },
  });

  await setDoneNotificationId(id);
}

export async function cancelDryingCompleteNotification(): Promise<void> {
  const existingId = await getDoneNotificationId();
  if (existingId) {
    try {
      await Notifications.cancelScheduledNotificationAsync(existingId);
    } catch {
      // Ignore if already fired or dismissed
    }
    await setDoneNotificationId(null);
  }
}
