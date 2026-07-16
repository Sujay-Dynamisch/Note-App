import { create } from 'zustand';
import { Reminder } from '../models/Note';
import { NoteRepository } from '../repositories/NoteRepository';
import notifee, {
  TriggerType,
  TimestampTrigger,
  AndroidImportance,
  AndroidCategory,
  EventType,
} from '@notifee/react-native';
import { Platform } from 'react-native';

// ─── Notifee channel ────────────────────────────────────────────────────────
const CHANNEL_ID = 'jotjoy_reminders';

async function ensureChannel(sound: boolean, vibrate: boolean): Promise<string> {
  return await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Reminders',
    importance: AndroidImportance.HIGH,
    sound: sound ? 'default' : undefined,
    vibration: vibrate,
    vibrationPattern: vibrate ? [300, 500, 300, 500] : undefined,
  });
}

// ─── Background / foreground event handler ──────────────────────────────────
// Register once at app start (called from App.tsx or index.js)
export function registerNotifeeHandlers() {
  // Foreground events
  notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.ACTION_PRESS && detail.pressAction?.id === 'snooze') {
      const reminderId = detail.notification?.id;
      const snoozeMs = Number(detail.notification?.data?.snoozeMinutes ?? 10) * 60_000;
      if (reminderId) {
        scheduleSnooze(reminderId, snoozeMs, detail.notification?.title ?? '', detail.notification?.body ?? '');
      }
    }
  });
}

async function scheduleSnooze(id: string, delayMs: number, title: string, body: string) {
  const channelId = await ensureChannel(true, true);
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: Date.now() + delayMs,
  };
  await notifee.createTriggerNotification(
    {
      id: `${id}_snooze`,
      title,
      body,
      android: { channelId, pressAction: { id: 'default' }, category: AndroidCategory.ALARM },
    },
    trigger,
  );
}

// ─── Store ───────────────────────────────────────────────────────────────────
interface ReminderState {
  reminders: Reminder[];
  isLoading: boolean;
  loadReminders: () => Promise<void>;
  addReminder: (reminder: Omit<Reminder, 'id' | 'completed'>) => Promise<void>;
  toggleReminderComplete: (id: string) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
}

export const useReminderStore = create<ReminderState>((set, get) => ({
  reminders: [],
  isLoading: false,

  loadReminders: async () => {
    set({ isLoading: true });
    try {
      const reminders = await NoteRepository.getReminders();
      set({ reminders });
    } catch (error) {
      console.error('Failed to load reminders', error);
    } finally {
      set({ isLoading: false });
    }
  },

  addReminder: async (reminderData) => {
    const reminderId = Math.random().toString(36).substring(2, 11);
    const newReminder: Reminder = {
      ...reminderData,
      id: reminderId,
      completed: false,
      description: reminderData.description ?? '',
      deadline: reminderData.deadline ?? null,
      sound: reminderData.sound ?? true,
      vibrate: reminderData.vibrate ?? true,
      snoozeMinutes: reminderData.snoozeMinutes ?? 10,
    };

    try {
      // 1. Save to SQLite
      await NoteRepository.saveReminder(newReminder);
      await get().loadReminders();

      // 2. Schedule push notification with Notifee
      if (Platform.OS !== 'web') {
        const date = new Date(newReminder.time);
        if (date.getTime() > Date.now()) {
          await notifee.requestPermission();
          const channelId = await ensureChannel(newReminder.sound, newReminder.vibrate);

          // Build snooze action label
          const snoozeLabel = `Snooze ${newReminder.snoozeMinutes}m`;

          // Build deadline subtitle if set
          const deadlineStr = newReminder.deadline
            ? `\nDeadline: ${new Date(newReminder.deadline).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
            : '';

          const trigger: TimestampTrigger = {
            type: TriggerType.TIMESTAMP,
            timestamp: date.getTime(),
          };

          await notifee.createTriggerNotification(
            {
              id: reminderId,
              title: `🔔 ${newReminder.title}`,
              body: (newReminder.description || 'Note reminder') + deadlineStr,
              data: { snoozeMinutes: String(newReminder.snoozeMinutes) },
              android: {
                channelId,
                category: AndroidCategory.ALARM,
                pressAction: { id: 'default' },
                actions: [
                  {
                    title: snoozeLabel,
                    pressAction: { id: 'snooze' },
                  },
                ],
                importance: AndroidImportance.HIGH,
                fullScreenAction: { id: 'default' },
              },
            },
            trigger,
          );
        }
      }
    } catch (error) {
      console.error('Failed to add reminder', error);
      throw error;
    }
  },

  toggleReminderComplete: async (id) => {
    const reminder = get().reminders.find(r => r.id === id);
    if (!reminder) return;

    const updated = { ...reminder, completed: !reminder.completed };
    try {
      await NoteRepository.saveReminder(updated);
      await get().loadReminders();

      if (updated.completed) {
        await notifee.cancelNotification(id);
      }
    } catch (error) {
      console.error('Failed to update reminder completion', error);
    }
  },

  deleteReminder: async (id) => {
    try {
      await NoteRepository.deleteReminder(id);
      await get().loadReminders();
      await notifee.cancelNotification(id);
      await notifee.cancelNotification(`${id}_snooze`);
    } catch (error) {
      console.error('Failed to delete reminder', error);
    }
  },
}));
