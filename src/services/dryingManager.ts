import {
  AlertHistoryItem,
  AlertThresholds,
  DEFAULT_SESSION,
  DamageAssessment,
  DryingPlacement,
  DryingSession,
  FabricType,
} from '../types/weather';
import {
  appendAlertHistory,
  getStoredSession,
  setStoredSession,
} from './storage';
import {
  cancelDryingCompleteNotification,
  initNotifications,
  scheduleDryingCompleteNotification,
  sendWeatherAlertNotification,
} from './notifications';
import {
  registerWeatherBackgroundTask,
  unregisterWeatherBackgroundTask,
} from './backgroundMonitor';

/**
 * Coordinates drying session state, background monitoring, and notifications.
 */
export class DryingSessionManager {
  async load(): Promise<DryingSession> {
    return getStoredSession();
  }

  async changeFabric(current: DryingSession, fabricType: FabricType): Promise<DryingSession> {
    const next: DryingSession = { ...current, fabricType };
    await setStoredSession(next);
    return next;
  }

  async changePlacement(
    current: DryingSession,
    placement: DryingPlacement
  ): Promise<DryingSession> {
    const next: DryingSession = { ...current, placement };
    await setStoredSession(next);
    return next;
  }

  async startSession(params: {
    fabricType: FabricType;
    placement: DryingPlacement;
    estimatedMinutes: number;
    thresholds: AlertThresholds;
    assessment: DamageAssessment | null;
  }): Promise<{ session: DryingSession; newHistory: AlertHistoryItem[] | null }> {
    await initNotifications();
    const now = Date.now();
    const session: DryingSession = {
      isActive: true,
      startedAt: now,
      estimatedDoneAt:
        params.estimatedMinutes > 0 ? now + params.estimatedMinutes * 60000 : null,
      fabricType: params.fabricType,
      placement: params.placement,
      lastAlertAt: null,
      lastAlertSignature: null,
    };

    await setStoredSession(session);
    await registerWeatherBackgroundTask();

    if (params.thresholds.notifyOnDryingComplete && params.estimatedMinutes > 0) {
      await scheduleDryingCompleteNotification(params.estimatedMinutes);
    }

    let newHistory: AlertHistoryItem[] | null = null;
    if (params.assessment?.shouldNotify) {
      await sendWeatherAlertNotification(
        params.assessment.level,
        params.assessment.headline,
        params.assessment.subtext,
        params.thresholds.alertMode
      );
      newHistory = await appendAlertHistory({
        id: `${now}`,
        timestamp: now,
        level: params.assessment.level,
        title: params.assessment.headline,
        message: params.assessment.subtext,
      });
    }

    return { session, newHistory };
  }

  async stopSession(
    fabricType: FabricType,
    placement: DryingPlacement = 'sun'
  ): Promise<DryingSession> {
    const stopped: DryingSession = {
      ...DEFAULT_SESSION,
      fabricType,
      placement,
    };
    await setStoredSession(stopped);
    await cancelDryingCompleteNotification();
    await unregisterWeatherBackgroundTask();
    return stopped;
  }
}

export const dryingSessionManager = new DryingSessionManager();

