import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { getStreak, getTarget, getTodayCount, isCompletedToday } from '@/lib/habit-utils';
import type { Habit } from '@/types/habit';
import { useColorScheme } from '@/hooks/use-color-scheme';

const SCREEN_PADDING = 40;

type Props = {
  habit: Habit;
  onToggle: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onRemove: () => void;
};

export function HabitCard({ habit, onToggle, onIncrement, onDecrement, onRemove }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = screenWidth - SCREEN_PADDING;

  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const done = isCompletedToday(habit);
  const streak = getStreak(habit);
  const isVolume = habit.type === 'volume';
  const count = getTodayCount(habit);
  const target = getTarget(habit);

  const typeLabel = habit.type === 'volume' ? 'Volume' : 'Daily';
  const metaText = isVolume
    ? `${typeLabel} · ${count}/${target} today${streak > 0 ? ` · 🔥 ${streak}` : ''}`
    : `${typeLabel}${streak > 0 ? ` · 🔥 ${streak}` : ''}${done ? ' · Completed' : ''}`;

  return (
    <ThemedView
      style={[
        styles.card,
        { width: cardWidth, borderColor: colors.border },
        done && styles.cardDone,
      ]}>
      <View style={styles.mainRow}>
        <View style={styles.leftGroup}>
          <Pressable
            onPress={onToggle}
            style={({ pressed }) => [styles.checkSlot, pressed && styles.pressed]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done }}
            accessibilityLabel={`Toggle ${habit.name}`}>
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: done ? colors.success : colors.primary,
                  backgroundColor: done ? colors.success : 'transparent',
                },
              ]}>
              {done && <IconSymbol name="checkmark" size={14} color="#fff" />}
            </View>
          </Pressable>

          <ThemedText style={styles.emoji}>{habit.emoji}</ThemedText>

          {isVolume ? (
            <View style={styles.info}>
              <ThemedText type="defaultSemiBold" style={[styles.name, done && styles.nameDone]}>
                {habit.name}
              </ThemedText>
              <ThemedText style={styles.meta}>{metaText}</ThemedText>
            </View>
          ) : (
            <Pressable
              onPress={onToggle}
              style={({ pressed }) => [styles.info, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={habit.name}>
              <ThemedText type="defaultSemiBold" style={[styles.name, done && styles.nameDone]}>
                {habit.name}
              </ThemedText>
              <ThemedText style={styles.meta}>{metaText}</ThemedText>
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={onRemove}
          hitSlop={10}
          style={({ pressed }) => [styles.removeSlot, pressed && styles.pressed]}
          accessibilityLabel={`Remove ${habit.name}`}>
          <IconSymbol name="xmark" size={16} color="#ef4444" />
        </Pressable>
      </View>

      {isVolume && (
        <View style={[styles.volumeRow, { borderTopColor: colors.border }]}>
          <Pressable
            onPress={onDecrement}
            style={({ pressed }) => [
              styles.volBtn,
              { borderColor: colors.border },
              pressed && styles.pressed,
            ]}
            accessibilityLabel={`Decrease ${habit.name}`}>
            <ThemedText style={[styles.volBtnText, { color: colors.primary }]}>−</ThemedText>
          </Pressable>
          <View style={[styles.pill, done && styles.pillDone]}>
            <ThemedText type="defaultSemiBold" style={[styles.pillText, done && styles.pillTextDone]}>
              {count}/{target}
            </ThemedText>
          </View>
          <Pressable
            onPress={onIncrement}
            style={({ pressed }) => [
              styles.volBtn,
              styles.volBtnPlus,
              { backgroundColor: colors.primary },
              pressed && styles.pressed,
            ]}
            accessibilityLabel={`Increase ${habit.name}`}>
            <ThemedText style={styles.volBtnTextPlus}>+</ThemedText>
          </Pressable>
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'column',
    alignItems: 'stretch',
    padding: 14,
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
  },
  cardDone: {
    backgroundColor: 'rgba(34, 197, 94, 0.08)',
    borderColor: 'rgba(34, 197, 94, 0.35)',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  leftGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  checkSlot: {
    width: 32,
    alignItems: 'flex-start',
    justifyContent: 'center',
    flexShrink: 0,
    marginRight: 4,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 26,
    lineHeight: 30,
    width: 36,
    textAlign: 'center',
    flexShrink: 0,
  },
  info: {
    flex: 1,
    minWidth: 0,
    marginLeft: 10,
    marginRight: 8,
    justifyContent: 'center',
  },
  name: {
    fontSize: 16,
    lineHeight: 20,
  },
  nameDone: {
    opacity: 0.8,
  },
  meta: {
    fontSize: 13,
    opacity: 0.55,
    marginTop: 2,
    lineHeight: 18,
  },
  removeSlot: {
    width: 32,
    height: 32,
    alignItems: 'flex-end',
    justifyContent: 'center',
    flexShrink: 0,
    marginLeft: 'auto',
    alignSelf: 'stretch',
    paddingRight: 0,
  },
  pressed: {
    opacity: 0.65,
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  volBtn: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  volBtnPlus: {
    borderWidth: 0,
    marginRight: 0,
    marginLeft: 6,
  },
  volBtnText: {
    fontSize: 18,
    fontWeight: '600',
  },
  volBtnTextPlus: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  pill: {
    flex: 1.2,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(128,128,128,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  pillDone: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  pillText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pillTextDone: {
    color: '#16a34a',
  },
});
