import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useApp } from '@/contexts/app-context';
import { requestNotificationPermissions } from '@/lib/notifications';
import { HABIT_EMOJIS, type CreateHabitInput, type HabitType } from '@/types/habit';

const STEPS = ['welcome', 'habits', 'challenge'] as const;
type Step = (typeof STEPS)[number];

export default function OnboardingScreen() {
  const { completeOnboarding } = useApp();
  const [step, setStep] = useState<Step>('welcome');
  const [habits, setHabits] = useState<CreateHabitInput[]>([
    { name: 'Drink water', emoji: '💧', type: 'once_daily' },
  ]);

  const addHabitSlot = () => {
    if (habits.length >= 2) return;
    setHabits((prev) => [
      ...prev,
      { name: '', emoji: HABIT_EMOJIS[habits.length % HABIT_EMOJIS.length], type: 'once_daily' },
    ]);
  };

  const updateHabit = (index: number, patch: Partial<CreateHabitInput>) => {
    setHabits((prev) => prev.map((h, i) => (i === index ? { ...h, ...patch } : h)));
  };

  const finish = async () => {
    const valid = habits.filter((h) => h.name.trim());
    if (valid.length === 0) return;
    completeOnboarding(valid);
    await requestNotificationPermissions();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ThemedView style={styles.container}>
        <View style={styles.steps}>
          {STEPS.map((s, i) => (
            <View
              key={s}
              style={[styles.dot, STEPS.indexOf(step) >= i && styles.dotActive]}
            />
          ))}
        </View>

        {step === 'welcome' && (
          <View style={styles.content}>
            <ThemedText style={styles.hero}>🌱</ThemedText>
            <ThemedText type="title">Build habits that stick</ThemedText>
            <ThemedText style={styles.desc}>
              Track daily wins, earn rewards when you log progress, and start with a 3-day
              challenge designed to kickstart your streak.
            </ThemedText>
            <Pressable style={styles.primaryBtn} onPress={() => setStep('habits')}>
              <ThemedText style={styles.primaryBtnText}>Get started</ThemedText>
            </Pressable>
          </View>
        )}

        {step === 'habits' && (
          <View style={styles.content}>
            <ThemedText type="subtitle">Pick 1–2 starter habits</ThemedText>
            {habits.map((habit, index) => (
              <View key={index} style={styles.habitForm}>
                <View style={styles.emojiRow}>
                  {HABIT_EMOJIS.slice(0, 5).map((e) => (
                    <Pressable key={e} onPress={() => updateHabit(index, { emoji: e })}>
                      <ThemedText style={[styles.emojiOpt, habit.emoji === e && styles.emojiSel]}>
                        {e}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Habit name"
                  placeholderTextColor="#888"
                  value={habit.name}
                  onChangeText={(t) => updateHabit(index, { name: t })}
                />
                <View style={styles.typeRow}>
                  {(['once_daily', 'volume'] as HabitType[]).map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => updateHabit(index, { type: t, targetPerDay: 3 })}
                      style={[styles.typeChip, habit.type === t && styles.typeChipOn]}>
                      <ThemedText style={styles.typeChipText}>
                        {t === 'once_daily' ? 'Once daily' : 'Volume'}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
            {habits.length < 2 && (
              <Pressable onPress={addHabitSlot}>
                <ThemedText type="link">+ Add another habit</ThemedText>
              </Pressable>
            )}
            <Pressable
              style={styles.primaryBtn}
              onPress={() => setStep('challenge')}
              disabled={!habits.some((h) => h.name.trim())}>
              <ThemedText style={styles.primaryBtnText}>Continue</ThemedText>
            </Pressable>
          </View>
        )}

        {step === 'challenge' && (
          <View style={styles.content}>
            <ThemedText style={styles.hero}>🎯</ThemedText>
            <ThemedText type="subtitle">Your 3-day challenge</ThemedText>
            <ThemedText style={styles.desc}>
              Complete your habits each day for 3 days. You will get a celebration, haptic
              feedback, and a chime when you log progress along the way.
            </ThemedText>
            <ThemedText style={styles.desc}>
              We will send gentle morning and evening reminders (you can change this in Settings).
            </ThemedText>
            <Pressable style={styles.primaryBtn} onPress={finish}>
              <ThemedText style={styles.primaryBtnText}>Start challenge</ThemedText>
            </Pressable>
          </View>
        )}
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, padding: 24 },
  steps: { flexDirection: 'row', gap: 8, marginBottom: 32 },
  dot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(128,128,128,0.25)',
  },
  dotActive: { backgroundColor: '#0a7ea4' },
  content: { flex: 1, gap: 16 },
  hero: { fontSize: 48, lineHeight: 56 },
  desc: { opacity: 0.7, lineHeight: 22 },
  primaryBtn: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 'auto',
  },
  primaryBtnText: { color: '#fff', fontWeight: '600', fontSize: 17 },
  habitForm: { gap: 10, marginBottom: 16 },
  emojiRow: { flexDirection: 'row', gap: 8 },
  emojiOpt: { fontSize: 28, opacity: 0.4 },
  emojiSel: { opacity: 1 },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.3)',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#111',
  },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.3)',
  },
  typeChipOn: { borderColor: '#0a7ea4', backgroundColor: 'rgba(10,126,164,0.1)' },
  typeChipText: { fontSize: 13 },
});
