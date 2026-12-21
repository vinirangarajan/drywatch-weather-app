import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { DryingAnalyzer } from './dryingEngine';
import { sendWeatherAlertNotification } from './notifications';
import {
  appendAlertHistory,
  getStoredLocation,
  getStoredSession,
  getStoredThresholds,
  setStoredSession,
} from './storage';
import { weatherService } from './weatherApi';

export const WEATHER_CHECK_TASK = 'drywatch-weather-check';
const ALERT_COOLDOWN_MS = 30 * 60 * 1000;

TaskManager.defineTask(WEATHER_CHECK_TASK, async () => {
  try {
    const session = await getStoredSession();
    if (!session.isActive) {
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    const [location, thresholds] = await Promise.all([
      getStoredLocation(),
      getStoredThresholds(),
    ]);

    if (!location) {
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    const bundle = await weatherService.getWeather(location);
    const analyzer = new DryingAnalyzer(thresholds, session.fabricType);
    const assessment = analyzer.assessRisk(bundle.current, bundle.forecast);

    if (assessment.shouldNotify) {
      const signature = `${assessment.level}:${assessment.reasons[0] ?? assessment.headline}`;
      const recentlyAlertedSame =
        session.lastAlertSignature === signature &&
        session.lastAlertAt !== null &&
        Date.now() - session.lastAlertAt < ALERT_COOLDOWN_MS;

      if (!recentlyAlertedSame) {
        await sendWeatherAlertNotification(
          assessment.level,
          assessment.headline,
          assessment.subtext,
          thresholds.alertMode
        );
        await appendAlertHistory({
          id: `${Date.now()}`,
          timestamp: Date.now(),
          level: assessment.level,
          title: assessment.headline,
          message: assessment.subtext,
        });
        await setStoredSession({
          ...session,
          lastAlertAt: Date.now(),
          lastAlertSignature: signature,
        });
      }
    }

    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (error) {
    console.warn('DryWatch background check failed:', error);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerWeatherBackgroundTask(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(WEATHER_CHECK_TASK);
    if (!isRegistered) {
      await BackgroundTask.registerTaskAsync(WEATHER_CHECK_TASK, {
        minimumInterval: 15 * 60,
      });
    }
  } catch (error) {
    console.warn('Could not register background weather task:', error);
  }
}

export async function unregisterWeatherBackgroundTask(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(WEATHER_CHECK_TASK);
    if (isRegistered) {
      await BackgroundTask.unregisterTaskAsync(WEATHER_CHECK_TASK);
    }
  } catch (error) {
    console.warn('Could not unregister background weather task:', error);
  }
}
