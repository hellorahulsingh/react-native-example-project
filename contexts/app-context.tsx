import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useSegments } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { getDaysBetween, isDayComplete, todayKey } from '@/lib/habit-utils';
import { scheduleHabitReminders } from '@/lib/notifications';
import { APP_STORAGE_KEY, HABITS_STORAGE_KEY } from '@/lib/storage-migration';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_REWARD_SETTINGS,
  type NotificationSettings,
  type RewardSettings,
} from '@/types/app-settings';
import type { Challenge } from '@/types/challenge';
import { ONBOARDING_CHALLENGE_DAYS } from '@/types/challenge';
import type { CreateHabitInput, Habit } from '@/types/habit';

import { useHabits } from './habits-context';

type AppStorage = {
  hasOnboarded: boolean;
  challenge: Challenge | null;
  notifications: NotificationSettings;
  rewards: RewardSettings;
  showChallengeCompleteModal: boolean;
};

const DEFAULT_STORAGE: AppStorage = {
  hasOnboarded: false,
  challenge: null,
  notifications: DEFAULT_NOTIFICATION_SETTINGS,
  rewards: DEFAULT_REWARD_SETTINGS,
  showChallengeCompleteModal: false,
};

type AppContextValue = {
  loading: boolean;
  hasOnboarded: boolean;
  challenge: Challenge | null;
  notifications: NotificationSettings;
  rewards: RewardSettings;
  showChallengeCompleteModal: boolean;
  challengeDay: number;
  challengeProgress: { completed: number; total: number };
  completeOnboarding: (habits: CreateHabitInput[]) => void;
  dismissChallengeModal: () => void;
  updateNotifications: (settings: Partial<NotificationSettings>) => void;
  updateRewards: (settings: Partial<RewardSettings>) => void;
  checkChallengeStatus: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const { habits, setHabits } = useHabits();
  const [storage, setStorage] = useState<AppStorage>(DEFAULT_STORAGE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(APP_STORAGE_KEY);
        if (raw) {
          setStorage({ ...DEFAULT_STORAGE, ...JSON.parse(raw) });
        } else {
          const habitsRaw = await AsyncStorage.getItem(HABITS_STORAGE_KEY);
          if (habitsRaw) {
            setStorage({ ...DEFAULT_STORAGE, hasOnboarded: true });
          }
        }
      } catch {
        // keep defaults
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (loading) return;
    AsyncStorage.setItem(APP_STORAGE_KEY, JSON.stringify(storage)).catch(() => {});
  }, [storage, loading]);

  const persist = useCallback((patch: Partial<AppStorage>) => {
    setStorage((prev) => ({ ...prev, ...patch }));
  }, []);

  const checkChallengeStatus = useCallback(() => {
    const { challenge } = storage;
    if (!challenge || challenge.status !== 'active') return;

    const today = todayKey();
    const daysSinceStart = getDaysBetween(challenge.startDate, today) + 1;

    if (daysSinceStart < challenge.durationDays) return;

    const challengeHabits = habits.filter((h) => challenge.habitIds.includes(h.id));
    let allDaysMet = true;

    for (let d = 0; d < challenge.durationDays; d += 1) {
      const date = new Date(challenge.startDate + 'T12:00:00');
      date.setDate(date.getDate() + d);
      const dateKey = date.toISOString().slice(0, 10);
      const dayOk = challengeHabits.every((h) => isDayComplete(h, dateKey));
      if (!dayOk) {
        allDaysMet = false;
        break;
      }
    }

    const newStatus = allDaysMet ? 'completed' : 'failed';
    if (newStatus === 'completed') {
      persist({
        challenge: { ...challenge, status: 'completed' },
        showChallengeCompleteModal: true,
      });
    } else if (daysSinceStart >= challenge.durationDays) {
      persist({ challenge: { ...challenge, status: 'failed' } });
    }
  }, [storage, habits, persist]);

  useEffect(() => {
    if (!loading && storage.hasOnboarded) {
      checkChallengeStatus();
    }
  }, [loading, storage.hasOnboarded, habits, checkChallengeStatus]);

  useEffect(() => {
    if (loading || !storage.hasOnboarded) return;
    scheduleHabitReminders(habits, storage.notifications).catch(() => {});
  }, [habits, storage.notifications, loading, storage.hasOnboarded]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') checkChallengeStatus();
    });
    return () => sub.remove();
  }, [checkChallengeStatus]);

  useEffect(() => {
    if (loading) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!storage.hasOnboarded && !inOnboarding) {
      router.replace('/onboarding');
    } else if (storage.hasOnboarded && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [loading, storage.hasOnboarded, segments, router]);

  const challengeDay = useMemo(() => {
    if (!storage.challenge || storage.challenge.status !== 'active') return 0;
    return Math.min(
      getDaysBetween(storage.challenge.startDate, todayKey()) + 1,
      storage.challenge.durationDays,
    );
  }, [storage.challenge]);

  const challengeProgress = useMemo(() => {
    if (!storage.challenge) return { completed: 0, total: 0 };
    const challengeHabits = habits.filter((h) => storage.challenge!.habitIds.includes(h.id));
    const completed = challengeHabits.filter((h) => isDayComplete(h, todayKey())).length;
    return { completed, total: challengeHabits.length };
  }, [storage.challenge, habits]);

  const completeOnboarding = useCallback(
    (inputs: CreateHabitInput[]) => {
      const created: Habit[] = inputs.map((input, index) => {
        const trimmed = input.name.trim();
        return {
          id: `${Date.now()}-${index}`,
          name: trimmed,
          emoji: input.emoji,
          type: input.type,
          targetPerDay: input.type === 'volume' ? (input.targetPerDay ?? 3) : undefined,
          dailyCounts: {},
          completedDates: [],
          createdAt: new Date().toISOString(),
        };
      });
      setHabits(created);
      const habitIds = created.map((h) => h.id);
      const challenge: Challenge = {
        id: 'onboarding_3day',
        startDate: todayKey(),
        durationDays: ONBOARDING_CHALLENGE_DAYS,
        habitIds,
        status: 'active',
      };
      persist({ hasOnboarded: true, challenge });
    },
    [setHabits, persist],
  );

  const dismissChallengeModal = useCallback(() => {
    persist({ showChallengeCompleteModal: false });
  }, [persist]);

  const updateNotifications = useCallback(
    (settings: Partial<NotificationSettings>) => {
      persist({ notifications: { ...storage.notifications, ...settings } });
    },
    [storage.notifications, persist],
  );

  const updateRewards = useCallback(
    (settings: Partial<RewardSettings>) => {
      persist({ rewards: { ...storage.rewards, ...settings } });
    },
    [storage.rewards, persist],
  );

  const value = useMemo(
    () => ({
      loading,
      hasOnboarded: storage.hasOnboarded,
      challenge: storage.challenge,
      notifications: storage.notifications,
      rewards: storage.rewards,
      showChallengeCompleteModal: storage.showChallengeCompleteModal,
      challengeDay,
      challengeProgress,
      completeOnboarding,
      dismissChallengeModal,
      updateNotifications,
      updateRewards,
      checkChallengeStatus,
    }),
    [
      loading,
      storage,
      challengeDay,
      challengeProgress,
      completeOnboarding,
      dismissChallengeModal,
      updateNotifications,
      updateRewards,
      checkChallengeStatus,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
