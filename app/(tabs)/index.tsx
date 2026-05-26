import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddHabitInput } from '@/components/add-habit-input';
import { ChallengeBanner } from '@/components/challenge-banner';
import { HabitCard } from '@/components/habit-card';
import { ProgressRing } from '@/components/progress-ring';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useApp } from '@/contexts/app-context';
import { useHabits } from '@/contexts/habits-context';
import { useReward } from '@/contexts/reward-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { notifyHabitComplete } from '@/lib/edge-functions';
import { getStreak, getTarget, getTodayCount, getTotalCompletions, isCompletedToday } from '@/lib/habit-utils';
import type { CreateHabitInput } from '@/types/habit';

function formatDate(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export default function TodayScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const {
    habits,
    loading,
    todayProgress,
    addHabit,
    toggleHabit,
    incrementVolume,
    decrementVolume,
    removeHabit,
  } = useHabits();
  const { checkChallengeStatus } = useApp();
  const { triggerReward } = useReward();

  const handleAdd = (input: CreateHabitInput) => {
    addHabit(input);
    triggerReward('create', 'Habit added!');
    checkChallengeStatus();
  };

  const handleToggle = (id: string) => {
    const habit = habits.find((h) => h.id === id);
    const wasDone = habit ? isCompletedToday(habit) : false;
    toggleHabit(id);
    if (!wasDone && habit) {
      const streak = getStreak(habit) + 1;
      const totalCompletions = getTotalCompletions(habit) + 1;
      triggerReward('log', streak > 1 ? `🔥 ${streak} day streak!` : 'Nice!');

      // Fire edge function in background
      notifyHabitComplete({
        habit_id: habit.id,
        habit_name: habit.name,
        emoji: habit.emoji,
        streak,
        total_completions: totalCompletions,
        completed_at: new Date().toISOString(),
      }).then((res) => {
        if (res?.achievement) {
          triggerReward('challenge_complete', res.achievement);
        }
      });
    }
    checkChallengeStatus();
  };

  const handleIncrement = (id: string) => {
    const habit = habits.find((h) => h.id === id);
    const count = habit ? getTodayCount(habit) : 0;
    const target = habit ? getTarget(habit) : 1;
    incrementVolume(id);
    const newCount = count + 1;
    triggerReward('log', newCount >= target ? 'Goal reached!' : '+1');

    // Fire edge function when volume target is reached
    if (habit && newCount >= target && count < target) {
      const streak = getStreak(habit) + 1;
      const totalCompletions = getTotalCompletions(habit) + 1;
      notifyHabitComplete({
        habit_id: habit.id,
        habit_name: habit.name,
        emoji: habit.emoji,
        streak,
        total_completions: totalCompletions,
        completed_at: new Date().toISOString(),
      }).then((res) => {
        if (res?.achievement) {
          triggerReward('challenge_complete', res.achievement);
        }
      });
    }
    checkChallengeStatus();
  };

  const handleDecrement = (id: string) => {
    decrementVolume(id);
    checkChallengeStatus();
  };

  if (loading) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" color="#0a7ea4" />
      </ThemedView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}>
        <View style={styles.headerRow}>
          <View>
            <ThemedText type="subtitle" style={styles.date}>
              {formatDate()}
            </ThemedText>
            <ThemedText type="title" style={styles.title}>
              Today&apos;s habits
            </ThemedText>
          </View>
          <Link href="/settings" asChild>
            <Pressable
              style={{
                ...styles.settingsBtn,
                backgroundColor: Colors[colorScheme].card,
                borderColor: Colors[colorScheme].border,
              }}
              accessibilityLabel="Settings">
              <IconSymbol name="gearshape.fill" size={22} color={tint} />
            </Pressable>
          </Link>
        </View>

        <ChallengeBanner />

        <ProgressRing progress={todayProgress} label="completed today" />

        {habits.length === 0 ? (
          <ThemedView style={styles.empty}>
            <ThemedText style={styles.emptyEmoji}>🌱</ThemedText>
            <ThemedText type="defaultSemiBold">No habits yet</ThemedText>
            <ThemedText style={styles.emptyHint}>Add your first habit below</ThemedText>
          </ThemedView>
        ) : (
          <View style={styles.habitList}>
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onToggle={() => handleToggle(habit.id)}
                onIncrement={() => handleIncrement(habit.id)}
                onDecrement={() => handleDecrement(habit.id)}
                onRemove={() => removeHabit(habit.id)}
              />
            ))}
          </View>
        )}

        <AddHabitInput onAdd={handleAdd} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollView: { flex: 1, width: '100%' },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 120,
    alignItems: 'stretch',
  },
  habitList: {
    alignSelf: 'stretch',
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  date: { opacity: 0.6, marginBottom: 10 },
  title: { marginBottom: 0 },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { marginTop: 24, marginBottom: 4 },
  empty: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 6,
    borderRadius: 16,
    marginBottom: 8,
    backgroundColor: 'rgba(10, 126, 164, 0.08)',
  },
  emptyEmoji: { fontSize: 40, lineHeight: 48 },
  emptyHint: { opacity: 0.55, fontSize: 14 },
});
