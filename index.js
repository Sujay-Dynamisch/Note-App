/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import './global.css';
import notifee, { EventType } from '@notifee/react-native';

// ── Notifee background handler (runs when app is killed / background) ───────
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.ACTION_PRESS && detail.pressAction?.id === 'snooze') {
    const reminderId = detail.notification?.id;
    const snoozeMs = Number(detail.notification?.data?.snoozeMinutes ?? 10) * 60_000;
    if (reminderId) {
      const { TriggerType, AndroidCategory, AndroidImportance } = await import('@notifee/react-native');
      await notifee.createTriggerNotification(
        {
          id: `${reminderId}_snooze`,
          title: detail.notification?.title ?? '🔔 Reminder',
          body: detail.notification?.body ?? '',
          android: {
            channelId: 'jotjoy_reminders',
            pressAction: { id: 'default' },
            category: AndroidCategory.ALARM,
            importance: AndroidImportance.HIGH,
          },
        },
        {
          type: TriggerType.TIMESTAMP,
          timestamp: Date.now() + snoozeMs,
        },
      );
    }
    await notifee.cancelNotification(detail.notification?.id ?? '');
  }
  if (type === EventType.DISMISSED) {
    // Nothing needed on dismiss
  }
});

AppRegistry.registerComponent(appName, () => App);
