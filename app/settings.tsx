import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { useApp } from '@/contexts/app-context';
import { useAuth } from '@/contexts/auth-context';
import { useHabits } from '@/contexts/habits-context';
import { scheduleHabitReminders } from '@/lib/notifications';

export default function SettingsScreen() {
  const { notifications, rewards, updateNotifications, updateRewards, resetAll } = useApp();
  const { user, signOut } = useAuth();
  const { habits } = useHabits();

  const onNotificationsToggle = async (enabled: boolean) => {
    updateNotifications({ enabled });
    await scheduleHabitReminders(habits, { ...notifications, enabled });
  };

  const adjustTime = (field: 'morning' | 'evening', delta: number) => {
    const key =
      field === 'morning'
        ? { hour: 'morningHour' as const, minute: 'morningMinute' as const }
        : { hour: 'eveningHour' as const, minute: 'eveningMinute' as const };
    let hour = notifications[key.hour];
    let minute = notifications[key.minute] + delta;
    if (minute >= 60) {
      minute = 0;
      hour = (hour + 1) % 24;
    }
    if (minute < 0) {
      minute = 45;
      hour = (hour + 23) % 24;
    }
    const next = { ...notifications, [key.hour]: hour, [key.minute]: minute };
    updateNotifications(next);
    scheduleHabitReminders(habits, next);
  };

  const formatTime = (h: number, m: number) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${m.toString().padStart(2, '0')} ${period}`;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <ThemedText type="defaultSemiBold" style={styles.section}>
          Notifications
        </ThemedText>
        <View style={styles.row}>
          <ThemedText style={styles.rowLabel}>Daily reminders</ThemedText>
          <Switch value={notifications.enabled} onValueChange={onNotificationsToggle} />
        </View>
        <View style={styles.row}>
          <ThemedText style={styles.rowLabel}>Morning reminder</ThemedText>
          <View style={styles.timeControls}>
            <Pressable onPress={() => adjustTime('morning', -15)} style={styles.timeBtn}>
              <ThemedText>−</ThemedText>
            </Pressable>
            <ThemedText type="defaultSemiBold" style={styles.timeValue}>
              {formatTime(notifications.morningHour, notifications.morningMinute)}
            </ThemedText>
            <Pressable onPress={() => adjustTime('morning', 15)} style={styles.timeBtn}>
              <ThemedText>+</ThemedText>
            </Pressable>
          </View>
        </View>
        <View style={styles.row}>
          <ThemedText style={styles.rowLabel}>Evening reminder</ThemedText>
          <View style={styles.timeControls}>
            <Pressable onPress={() => adjustTime('evening', -15)} style={styles.timeBtn}>
              <ThemedText>−</ThemedText>
            </Pressable>
            <ThemedText type="defaultSemiBold" style={styles.timeValue}>
              {formatTime(notifications.eveningHour, notifications.eveningMinute)}
            </ThemedText>
            <Pressable onPress={() => adjustTime('evening', 15)} style={styles.timeBtn}>
              <ThemedText>+</ThemedText>
            </Pressable>
          </View>
        </View>

        <ThemedText type="defaultSemiBold" style={[styles.section, styles.sectionTop]}>
          Feedback
        </ThemedText>
        <View style={styles.row}>
          <ThemedText style={styles.rowLabel}>Sound effects</ThemedText>
          <Switch
            value={rewards.soundEnabled}
            onValueChange={(v) => updateRewards({ soundEnabled: v })}
          />
        </View>
        <View style={styles.row}>
          <ThemedText style={styles.rowLabel}>Haptic feedback</ThemedText>
          <Switch
            value={rewards.hapticsEnabled}
            onValueChange={(v) => updateRewards({ hapticsEnabled: v })}
          />
        </View>

        <ThemedText type="defaultSemiBold" style={[styles.section, styles.sectionTop]}>
          Data
        </ThemedText>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            Alert.alert(
              'Reset All Data',
              'This will clear all habits, settings, and progress. You will see the onboarding screen again after reload.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Reset',
                  style: 'destructive',
                  onPress: () => resetAll(),
                },
              ],
            );
          }}>
          <View style={styles.resetBtn}>
            <Text style={styles.resetBtnText}>Reset All Data & Show Onboarding</Text>
          </View>
        </TouchableOpacity>
        <ThemedText style={styles.resetHint}>
          Clears habits, challenge, and settings. The onboarding flow will appear on next reload.
        </ThemedText>

        <ThemedText type="defaultSemiBold" style={[styles.section, styles.sectionTop]}>
          Account
        </ThemedText>
        {user && (
          <ThemedText style={styles.emailLabel}>{user.email}</ThemedText>
        )}
        <TouchableOpacity activeOpacity={0.85} onPress={signOut}>
          <View style={styles.signOutBtn}>
            <Text style={styles.signOutBtnText}>Sign Out</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 60 },
  section: { marginBottom: 8, marginTop: 8 },
  sectionTop: { marginTop: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.25)',
  },
  rowLabel: {
    flex: 1,
    marginRight: 12,
    fontSize: 16,
  },
  timeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  timeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  timeValue: {
    minWidth: 72,
    textAlign: 'center',
  },
  resetBtn: {
    marginTop: 12,
    backgroundColor: '#dc2626',
    borderColor: '#991b1b',
    borderWidth: 2,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  resetBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
  resetHint: {
    marginTop: 8,
    fontSize: 13,
    opacity: 0.55,
  },
  emailLabel: {
    fontSize: 14,
    opacity: 0.6,
    marginBottom: 12,
  },
  signOutBtn: {
    backgroundColor: '#334155',
    borderColor: '#1e293b',
    borderWidth: 2,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  signOutBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
});
