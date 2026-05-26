import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import {
  getStreak,
  getTotalCompletions,
  isCompletedToday,
  isDayComplete,
  todayKey,
} from '@/lib/habit-utils';
import { HABITS_STORAGE_KEY } from '@/lib/storage-migration';
import {
  deleteHabitFromSupabase,
  mergeHabits,
  pullHabitsFromSupabase,
  pushHabitsToSupabase,
} from '@/lib/sync';
import type { CreateHabitInput, Habit } from '@/types/habit';

import { useAuth } from './auth-context';

type HabitsContextValue = {
  habits: Habit[];
  loading: boolean;
  syncing: boolean;
  todayProgress: number;
  addHabit: (input: CreateHabitInput) => Habit;
  toggleHabit: (id: string) => void;
  incrementVolume: (id: string) => void;
  decrementVolume: (id: string) => void;
  removeHabit: (id: string) => void;
  setHabits: (habits: Habit[]) => void;
  syncNow: () => Promise<void>;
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
  const { user } = useAuth();
  const [habits, setHabitsState] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialSyncDone = useRef(false);

  // When no user, reset
  useEffect(() => {
    if (!user) {
      setHabitsState([]);
      setLoading(true);
      initialSyncDone.current = false;
    }
  }, [user]);

  // Background sync: push to Supabase after writes (debounced)
  const schedulePush = useCallback(() => {
    if (!user) return;
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      pushHabitsToSupabase(habits, user.id).catch(() => {});
    }, 2000);
  }, [habits, user]);

  useEffect(() => {
    if (loading || !user || !initialSyncDone.current) return;
    schedulePush();
  }, [habits, loading, user, schedulePush]);

  // Pull from Supabase after local data is loaded (setHabits sets loading=false)
  const pullAndMerge = useCallback(async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const remote = await pullHabitsFromSupabase(user.id);
      if (remote && remote.length > 0) {
        setHabitsState((local) => {
          const merged = mergeHabits(local, remote);
          // Cache merged result to per-user local key
          AsyncStorage.setItem(
            `${HABITS_STORAGE_KEY}/${user.id}`,
            JSON.stringify(merged),
          ).catch(() => {});
          return merged;
        });
      }
    } finally {
      setSyncing(false);
      initialSyncDone.current = true;
    }
  }, [user]);

  useEffect(() => {
    if (!loading && user && !initialSyncDone.current) {
      pullAndMerge();
    }
  }, [loading, user, pullAndMerge]);

  // Re-pull on app resume
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active' && user && initialSyncDone.current) {
        pullAndMerge();
      }
    });
    return () => sub.remove();
  }, [user, pullAndMerge]);

  const syncNow = useCallback(async () => {
    if (!user) return;
    setSyncing(true);
    try {
      await pushHabitsToSupabase(habits, user.id);
      const remote = await pullHabitsFromSupabase(user.id);
      if (remote) {
        setHabitsState(mergeHabits(habits, remote));
      }
    } finally {
      setSyncing(false);
    }
  }, [habits, user]);

  const todayProgress = useMemo(() => {
    if (habits.length === 0) return 0;
    const done = habits.filter((h) => isCompletedToday(h)).length;
    return Math.round((done / habits.length) * 100);
  }, [habits]);

  const setHabits = useCallback((next: Habit[]) => {
    setHabitsState(next);
    setLoading(false);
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

  const removeHabit = useCallback(
    (id: string) => {
      setHabitsState((prev) => prev.filter((h) => h.id !== id));
      if (user) {
        deleteHabitFromSupabase(id, user.id).catch(() => {});
      }
    },
    [user],
  );

  const value = useMemo(
    () => ({
      habits,
      loading,
      syncing,
      todayProgress,
      addHabit,
      toggleHabit,
      incrementVolume,
      decrementVolume,
      removeHabit,
      setHabits,
      syncNow,
    }),
    [
      habits,
      loading,
      syncing,
      todayProgress,
      addHabit,
      toggleHabit,
      incrementVolume,
      decrementVolume,
      removeHabit,
      setHabits,
      syncNow,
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
