import notifee, {
  AndroidImportance,
  AndroidVisibility,
  AndroidCategory,
  EventType,
  type Event,
} from '@notifee/react-native';
import { Platform, Vibration, NativeModules } from 'react-native';

const { AlarmSoundModule } = NativeModules;
import {
  NOTIFEE_CHANNEL_TRACKING,
  NOTIFEE_ALARM_CHANNEL_DEFAULT,
  NOTIFEE_ALARM_CHANNEL_LOUD,
  NOTIFEE_ALARM_CHANNEL_VIBRATE,
  type AlarmSoundOption,
} from '../constants';
import LocationService from './LocationService';

const VIBRATION_PATTERN = [0, 1000, 500];

class AlarmService {
  private trackingNotifId: string | null = null;
  private alarmFired = false;

  // ─── Channels ────────────────────────────────────────────────────────────────

  async setupChannels(): Promise<void> {
    if (Platform.OS !== 'android') return;

    await notifee.createChannel({
      id: NOTIFEE_CHANNEL_TRACKING,
      name: 'Durak Takibi',
      importance: AndroidImportance.DEFAULT,
      vibration: false,
    });

    await notifee.createChannel({
      id: NOTIFEE_ALARM_CHANNEL_DEFAULT,
      name: 'Durak Alarmı',
      importance: AndroidImportance.HIGH,
      vibration: true,
      // no sound field → uses device default notification sound
      visibility: AndroidVisibility.PUBLIC,
      bypassDnd: true,
    });

    await notifee.createChannel({
      id: NOTIFEE_ALARM_CHANNEL_LOUD,
      name: 'Durak Alarmı (Yüksek)',
      importance: AndroidImportance.HIGH,
      vibration: true,
      visibility: AndroidVisibility.PUBLIC,
      bypassDnd: true,
    });

    await notifee.createChannel({
      id: NOTIFEE_ALARM_CHANNEL_VIBRATE,
      name: 'Durak Alarmı (Titreşim)',
      importance: AndroidImportance.HIGH,
      vibration: true,
      sound: '', // empty string disables sound, vibration only
      visibility: AndroidVisibility.PUBLIC,
      bypassDnd: true,
    });
  }

  // ─── Tracking notification ───────────────────────────────────────────────────

  async startForegroundTracking(stopName: string, distanceM: number): Promise<void> {
    const body = distanceM < 9000 ? `${Math.round(distanceM)} m uzakta` : 'Konum bekleniyor...';
    if (this.trackingNotifId) {
      await this.updateTrackingNotification(stopName, distanceM);
      return;
    }
    this.trackingNotifId = await notifee.displayNotification({
      title: `🚌 ${stopName} için alarm aktif`,
      body,
      android: {
        channelId: NOTIFEE_CHANNEL_TRACKING,
        importance: AndroidImportance.DEFAULT,
        ongoing: true,
        smallIcon: 'ic_launcher',
        pressAction: { id: 'open', launchActivity: 'default' },
        actions: [{ title: 'İptal', pressAction: { id: 'cancel' } }],
      },
    });
  }

  async updateTrackingNotification(stopName: string, distanceM: number): Promise<void> {
    if (!this.trackingNotifId) return;
    try {
      await notifee.updateNotification({
        id: this.trackingNotifId,
        title: `🚌 ${stopName}`,
        body: `${Math.round(distanceM)} m uzakta`,
        android: {
          channelId: NOTIFEE_CHANNEL_TRACKING,
          importance: AndroidImportance.DEFAULT,
          ongoing: true,
          smallIcon: 'ic_launcher',
          pressAction: { id: 'open', launchActivity: 'default' },
          actions: [{ title: 'İptal', pressAction: { id: 'cancel' } }],
        },
      });
    } catch { /* non-fatal */ }
  }

  async stopForegroundTracking(): Promise<void> {
    try {
      if (this.trackingNotifId) {
        await notifee.cancelNotification(this.trackingNotifId);
        this.trackingNotifId = null;
      }
    } catch { /* non-fatal */ }
  }

  // ─── Alarm ───────────────────────────────────────────────────────────────────

  async triggerAlarm(stopName: string, sound: AlarmSoundOption = 'default'): Promise<void> {
    if (this.alarmFired) return;
    this.alarmFired = true;

    await LocationService.stopTracking();
    await this.stopForegroundTracking();

    Vibration.vibrate(VIBRATION_PATTERN, true);
    if (sound !== 'vibrate' && Platform.OS === 'android') {
      try { AlarmSoundModule?.play(); } catch { /* non-fatal */ }
    }

    const channelId = sound === 'vibrate'
      ? NOTIFEE_ALARM_CHANNEL_VIBRATE
      : sound === 'loud'
        ? NOTIFEE_ALARM_CHANNEL_LOUD
        : NOTIFEE_ALARM_CHANNEL_DEFAULT;

    try {
      await notifee.displayNotification({
        title: '⏰ Durağına yaklaştın!',
        body: `${stopName} durağına yaklaştın — hemen in!`,
        android: {
          channelId,
          importance: AndroidImportance.HIGH,
          category: AndroidCategory.ALARM,
          visibility: AndroidVisibility.PUBLIC,
          fullScreenAction: { id: 'open', launchActivity: 'default' },
          smallIcon: 'ic_launcher',
          ongoing: true,
          autoCancel: false,
          pressAction: { id: 'open', launchActivity: 'default' },
          actions: [{ title: '🛑 Durdur', pressAction: { id: 'stop_alarm' } }],
        },
        ios: {
          critical: true,
          criticalVolume: 1.0,
          sound: 'default',
          foregroundPresentationOptions: { alert: true, sound: true, banner: true },
        },
      });
    } catch (err) {
      console.warn('[AlarmService] triggerAlarm failed:', err);
    }
  }

  async stopAlarm(): Promise<void> {
    this.alarmFired = false;
    Vibration.cancel();
    if (Platform.OS === 'android') {
      try { AlarmSoundModule?.stop(); } catch { /* non-fatal */ }
    }
    try {
      await notifee.cancelAllNotifications();
      await notifee.cancelDisplayedNotifications();
    } catch { /* non-fatal */ }
    this.trackingNotifId = null;
  }

  async cancelAll(): Promise<void> {
    await this.stopAlarm();
  }

  // ─── Event wiring ─────────────────────────────────────────────────────────────

  onForegroundEvent(handler: (type: EventType, detail: Event['detail']) => void) {
    return notifee.onForegroundEvent(({ type, detail }) => handler(type, detail));
  }

  registerBackgroundHandler(): void {
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      if (type === EventType.DISMISSED) {
        await this.stopAlarm();
      }
      if (type === EventType.ACTION_PRESS) {
        if (detail.pressAction?.id === 'stop_alarm') await this.stopAlarm();
        if (detail.pressAction?.id === 'cancel') {
          await LocationService.stopTracking();
          await this.stopForegroundTracking();
        }
      }
    });
  }
}

export default new AlarmService();
