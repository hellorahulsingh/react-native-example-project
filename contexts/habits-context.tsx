import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  getStreak,
  getTotalCompletions,
  isCompletedToday,
  isDayComplete,
  todayKey,
} from '@/lib/habit-utils';
import { HABITS_STORAGE_KEY, LEGACY_KEY, parseHabitsJson } from '@/lib/storage-migration';
import type { CreateHabitInput, Habit } from '@/types/habit';

type HabitsContextValue = {
  habits: Habit[];
  loading: boolean;
  todayProgress: number;
  addHabit: (input: CreateHabitInput) => Habit;
  toggleHabit: (id: string) => void;
  incrementVolume: (id: string) => void;
  decrementVolume: (id: string) => void;
  removeHabit: (id: string) => void;
  setHabits: (habits: Habit[]) => void;
};

const HabitsContext = createContext<HabitsContextValue | null>(null);

function syncCompletedDates(habit: Habit, date: string): string[] {
  const complete = isDayComplete(habit, date);
  const has = habit.completedDates.includes(date);
  if (complete && !has) return [...habit.completedDates, date];
  if (!complete && has) return habit.completedDates.filter((d) => d !== date);
  return habit.completedDates;
}

export function HabitsProvider({ children }: { children: ReactNode }) {
  const [habits, setHabitsState] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        let raw = await AsyncStorage.getItem(HABITS_STORAGE_KEY);
        if (!raw) {
          const legacy = await AsyncStorage.getItem(LEGACY_KEY);
          if (legacy) {
            raw = legacy;
            await AsyncStorage.setItem(HABITS_STORAGE_KEY, legacy);
          }
        }
        if (raw) {
          setHabitsState(parseHabitsJson(raw));
        }
      } catch {
        setHabitsState([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (loading) return;
    AsyncStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits)).catch(() => {});
  }, [habits, loading]);

  const todayProgress = useMemo(() => {
    if (habits.length === 0) return 0;
    const done = habits.filter((h) => isCompletedToday(h)).length;
    return Math.round((done / habits.length) * 100);
  }, [habits]);

  const setHabits = useCallback((next: Habit[]) => {
    setHabitsState(next);
  }, []);

  const addHabit = useCallback((input: CreateHabitInput) => {
    const trimmed = input.name.trim();
    const habit: Habit = {
      id: Date.now().toString(),
      name: trimmed,
      emoji: input.emoji,
      type: input.type,
      targetPerDay: input.type === 'volume' ? (input.targetPerDay ?? 3) : undefined,
      dailyCounts: {},
      completedDates: [],
      createdAt: new Date().toISOString(),
    };
    setHabitsState((prev) => [...prev, habit]);
    return habit;
  }, []);

  const toggleHabit = useCallback((id: string) => {
    const today = todayKey();
    setHabitsState((prev) =>
      prev.map((habit) => {
        if (habit.id !== id || habit.type !== 'once_daily') return habit;
        const done = habit.completedDates.includes(today);
        const dailyCounts = { ...habit.dailyCounts };
        if (done) {
          delete dailyCounts[today];
        } else {
          dailyCounts[today] = 1;
        }
        const updated: Habit = {
          ...habit,
          dailyCounts,
          completedDates: done
            ? habit.completedDates.filter((d) => d !== today)
            : [...habit.completedDates, today],
        };
        return updated;
      }),
    );
  }, []);

  const incrementVolume = useCallback((id: string) => {
    const today = todayKey();
    setHabitsState((prev) =>
      prev.map((habit) => {
        if (habit.id !== id || habit.type !== 'volume') return habit;
        const current = habit.dailyCounts[today] ?? 0;
        const target = habit.targetPerDay ?? 3;
        const next = Math.min(current + 1, target);
        const dailyCounts = { ...habit.dailyCounts, [today]: next };
        const updated: Habit = { ...habit, dailyCounts };
        return {
          ...updated,
          completedDates: syncCompletedDates(updated, today),
        };
      }),
    );
  }, []);

  const decrementVolume = useCallback((id: string) => {
    const today = todayKey();
    setHabitsState((prev) =>
      prev.map((habit) => {
        if (habit.id !== id || habit.type !== 'volume') return habit;
        const current = habit.dailyCounts[today] ?? 0;
        if (current <= 0) return habit;
        const next = current - 1;
        const dailyCounts = { ...habit.dailyCounts };
        if (next === 0) delete dailyCounts[today];
        else dailyCounts[today] = next;
        const updated: Habit = { ...habit, dailyCounts };
        return {
          ...updated,
          completedDates: syncCompletedDates(updated, today),
        };
      }),
    );
  }, []);

  const removeHabit = useCallback((id: string) => {
    setHabitsState((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      habits,
      loading,
      todayProgress,
      addHabit,
      toggleHabit,
      incrementVolume,
      decrementVolume,
      removeHabit,
      setHabits,
    }),
    [
      habits,
      loading,
      todayProgress,
      addHabit,
      toggleHabit,
      incrementVolume,
      decrementVolume,
      removeHabit,
      setHabits,
    ],
  );

  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}

export function useHabits() {
  const ctx = useContext(HabitsContext);
  if (!ctx) throw new Error('useHabits must be used within HabitsProvider');
  return ctx;
}

export function useHabitStats() {
  const { habits } = useHabits();
  return useMemo(
    () =>
      habits.map((habit) => ({
        habit,
        streak: getStreak(habit),
        doneToday: isCompletedToday(habit),
        totalCompletions: getTotalCompletions(habit),
      })),
    [habits],
  );
}
