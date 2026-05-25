import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Habit } from '@/types/habit';
import type { NotificationSettings } from '@/types/app-settings';
import { isCompletedToday } from '@/lib/habit-utils';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleHabitReminders(
  habits: Habit[],
  settings: NotificationSettings,
): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!settings.enabled || habits.length === 0) return;

  const granted = await requestNotificationPermissions();
  if (!granted) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('habits', {
      name: 'Habit reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const incomplete = habits.filter((h) => !isCompletedToday(h));
  const habitNames = incomplete.map((h) => h.name).slice(0, 2).join(', ');
  const sample = incomplete[0];

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Good morning',
      body: sample
        ? `Ready for ${sample.name}? ${sample.emoji}`
        : 'Check in on your habits today.',
      data: { screen: 'today' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: settings.morningHour,
      minute: settings.morningMinute,
    },
  });

  if (habitNames) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Evening check-in',
        body: `Don't forget: ${habitNames}`,
        data: { screen: 'today' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: settings.eveningHour,
        minute: settings.eveningMinute,
      },
    });
  }
}
