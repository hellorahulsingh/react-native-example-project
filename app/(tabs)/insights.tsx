import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConsistencyChart } from '@/components/consistency-chart';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useHabitStats, useHabits } from '@/contexts/habits-context';
import { getAccountabilityMessage, buildHistoryEvents } from '@/lib/history-utils';
import { getWeekCompletion } from '@/lib/habit-utils';

type Section = 'overview' | 'chart' | 'history';

export default function InsightsScreen() {
  const { habits } = useHabits();
  const stats = useHabitStats();
  const [section, setSection] = useState<Section>('overview');
  const weekRate = getWeekCompletion(habits);
  const bestStreak = stats.reduce((max, s) => Math.max(max, s.streak), 0);
  const totalDone = stats.reduce((sum, s) => sum + s.totalCompletions, 0);
  const history = buildHistoryEvents(habits, 30);
  const accountability = getAccountabilityMessage(habits, 14);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ThemedText type="title" style={styles.title}>
          Insights
        </ThemedText>

        <View style={styles.segmentRow}>
          {(['overview', 'chart', 'history'] as Section[]).map((s) => (
            <Pressable
              key={s}
              onPress={() => setSection(s)}
              style={[styles.segment, section === s && styles.segmentActive]}>
              <ThemedText style={[styles.segmentText, section === s && styles.segmentTextActive]}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {section === 'overview' && (
          <>
            <ThemedView style={styles.accountability}>
              <ThemedText style={styles.accountabilityText}>{accountability}</ThemedText>
            </ThemedView>
            <View style={styles.summaryRow}>
              <SummaryCard label="This week" value={`${weekRate}%`} />
              <SummaryCard label="Best streak" value={`${bestStreak}d`} />
              <SummaryCard label="Total done" value={`${totalDone}`} />
            </View>
            <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
              Habit breakdown
            </ThemedText>
            {stats.length === 0 ? (
              <ThemedText style={styles.empty}>Complete habits on Today to see stats.</ThemedText>
            ) : (
              stats.map(({ habit, streak, doneToday, totalCompletions }) => (
                <ThemedView key={habit.id} style={styles.statCard}>
                  <ThemedText style={styles.statEmoji}>{habit.emoji}</ThemedText>
                  <View style={styles.statInfo}>
                    <ThemedText type="defaultSemiBold">{habit.name}</ThemedText>
                    <ThemedText style={styles.statMeta}>
                      {habit.type === 'volume' ? 'Volume' : 'Daily'} · 🔥 {streak} · {totalCompletions}{' '}
                      total
                    </ThemedText>
                  </View>
                  <ThemedText style={[styles.badge, doneToday && styles.badgeDone]}>
                    {doneToday ? 'Done' : '—'}
                  </ThemedText>
                </ThemedView>
              ))
            )}
          </>
        )}

        {section === 'chart' && <ConsistencyChart habits={habits} />}

        {section === 'history' && (
          <>
            <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
              Activity log
            </ThemedText>
            {history.length === 0 ? (
              <ThemedText style={styles.empty}>No history yet. Start logging habits!</ThemedText>
            ) : (
              history.slice(0, 40).map((event) => (
                <ThemedView key={event.id} style={styles.historyRow}>
                  <ThemedText style={styles.historyEmoji}>{event.emoji}</ThemedText>
                  <ThemedText style={styles.historyLabel} numberOfLines={2}>
                    {event.label}
                  </ThemedText>
                  <View style={styles.historyStatus}>
                    {event.complete ? (
                      <View style={styles.historyCheckBadge}>
                        <ThemedText style={styles.historyCheck}>✓</ThemedText>
                      </View>
                    ) : (
                      <ThemedText style={styles.historyPending}>…</ThemedText>
                    )}
                  </View>
                </ThemedView>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <ThemedView style={styles.summaryCard}>
      <ThemedText type="title" style={styles.summaryValue}>
        {value}
      </ThemedText>
      <ThemedText style={styles.summaryLabel}>{label}</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  title: { marginBottom: 16 },
  segmentRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.25)',
  },
  segmentActive: { backgroundColor: 'rgba(10, 126, 164, 0.15)', borderColor: '#0a7ea4' },
  segmentText: { fontSize: 13, opacity: 0.6 },
  segmentTextActive: { opacity: 1, fontWeight: '600' },
  accountability: {
    padding: 16,
    borderRadius: 14,
    marginBottom: 20,
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
  },
  accountabilityText: { lineHeight: 22, fontSize: 15 },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  summaryCard: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
  },
  summaryValue: { fontSize: 22, lineHeight: 28 },
  summaryLabel: { fontSize: 12, opacity: 0.6, marginTop: 2 },
  sectionTitle: { marginBottom: 12 },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.2)',
  },
  statEmoji: {
    fontSize: 26,
    lineHeight: 30,
    width: 36,
    textAlign: 'center',
    flexShrink: 0,
  },
  statInfo: { flex: 1, minWidth: 0, marginHorizontal: 10 },
  statMeta: { fontSize: 13, opacity: 0.55 },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.35,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    flexShrink: 0,
    minWidth: 44,
    textAlign: 'center',
  },
  badgeDone: {
    opacity: 1,
    color: '#16a34a',
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.2)',
  },
  historyEmoji: {
    fontSize: 22,
    lineHeight: 26,
    width: 32,
    textAlign: 'center',
    flexShrink: 0,
  },
  historyLabel: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    marginHorizontal: 10,
    lineHeight: 20,
  },
  historyStatus: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  historyCheckBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyCheck: {
    color: '#22c55e',
    fontWeight: '700',
    fontSize: 14,
  },
  historyPending: {
    opacity: 0.35,
    fontSize: 16,
  },
  empty: { opacity: 0.55, textAlign: 'center', marginTop: 20 },
});
