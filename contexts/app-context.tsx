import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useSegments } from 'expo-router';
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

import { getDaysBetween, isDayComplete, todayKey } from '@/lib/habit-utils';
import { scheduleHabitReminders } from '@/lib/notifications';
import { APP_STORAGE_KEY, HABITS_STORAGE_KEY } from '@/lib/storage-migration';
import { pullSettingsFromSupabase, pushSettingsToSupabase } from '@/lib/sync';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_REWARD_SETTINGS,
  type NotificationSettings,
  type RewardSettings,
} from '@/types/app-settings';
import type { Challenge } from '@/types/challenge';
import { ONBOARDING_CHALLENGE_DAYS } from '@/types/challenge';
import type { CreateHabitInput, Habit } from '@/types/habit';

import { useAuth } from './auth-context';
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
  resetAll: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const { user } = useAuth();
  const { habits, setHabits } = useHabits();
  const [storage, setStorage] = useState<AppStorage>(DEFAULT_STORAGE);
  const [loading, setLoading] = useState(true);
  const settingsSyncRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevUserIdRef = useRef<string | null>(null);

  // Load user-specific data when user changes (sign-in, sign-up, sign-out)
  useEffect(() => {
    if (!user) {
      setStorage(DEFAULT_STORAGE);
      setHabits([]);
      setLoading(false);
      prevUserIdRef.current = null;
      return;
    }

    // If same user already loaded, don't reload
    if (prevUserIdRef.current === user.id) return;
    prevUserIdRef.current = user.id;

    setLoading(true);
    (async () => {
      try {
        const perUserKey = `${APP_STORAGE_KEY}/${user.id}`;
        const perUserHabitsKey = `${HABITS_STORAGE_KEY}/${user.id}`;

        // 1. Try per-user local cache
        let raw = await AsyncStorage.getItem(perUserKey);

        // 2. Fallback: check old global key and migrate
        if (!raw) {
          const globalRaw = await AsyncStorage.getItem(APP_STORAGE_KEY);
          if (globalRaw) {
            raw = globalRaw;
            // Migrate to per-user key
            await AsyncStorage.setItem(perUserKey, globalRaw);
          }
        }

        // 3. If local data found, use it
        if (raw) {
          const parsed = { ...DEFAULT_STORAGE, ...JSON.parse(raw) } as AppStorage;
          setStorage(parsed);
        } else {
          // 4. No local data — pull from Supabase
          const remote = await pullSettingsFromSupabase(user.id);
          if (remote && remote.hasOnboarded) {
            const remoteStorage = { ...DEFAULT_STORAGE, ...remote, showChallengeCompleteModal: false };
            setStorage(remoteStorage);
            // Cache locally for next time
            await AsyncStorage.setItem(perUserKey, JSON.stringify(remoteStorage));
          } else {
            // Brand new user — show onboarding
            setStorage(DEFAULT_STORAGE);
          }
        }

        // Load habits: per-user key → old global key → Supabase
        let habitsRaw = await AsyncStorage.getItem(perUserHabitsKey);
        if (!habitsRaw) {
          const globalHabits = await AsyncStorage.getItem(HABITS_STORAGE_KEY);
          if (globalHabits) {
            habitsRaw = globalHabits;
            await AsyncStorage.setItem(perUserHabitsKey, globalHabits);
          }
        }

        if (habitsRaw) {
          const parsed = JSON.parse(habitsRaw);
          setHabits(Array.isArray(parsed) ? parsed : []);
        } else {
          // No local habits — will be pulled from Supabase by habits-context
          setHabits([]);
        }
      } catch {
        setStorage(DEFAULT_STORAGE);
        setHabits([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, setHabits]);

  // Persist to per-user local cache + Supabase
  useEffect(() => {
    if (loading || !user) return;
    AsyncStorage.setItem(`${APP_STORAGE_KEY}/${user.id}`, JSON.stringify(storage)).catch(() => {});
    if (settingsSyncRef.current) clearTimeout(settingsSyncRef.current);
    settingsSyncRef.current = setTimeout(() => {
      pushSettingsToSupabase(storage, user.id).catch(() => {});
    }, 2000);
  }, [storage, loading, user]);

  // Persist habits to per-user local cache
  useEffect(() => {
    if (loading || !user) return;
    AsyncStorage.setItem(`${HABITS_STORAGE_KEY}/${user.id}`, JSON.stringify(habits)).catch(() => {});
  }, [habits, loading, user]);

  const persist = useCallback((patch: Partial<AppStorage>) => {
    setStorage((prev) => ({ ...prev, ...patch }));
  }, []);

  const checkChallengeStatus = useCallback(() => {
    const { challenge } = storage;
    if (!challenge || challenge.status !== 'active') return;

    const today = todayKey();
    const daysSinceStart = getDaysBetween(challenge.startDate, today) + 1;

    // Only evaluate completion after the full duration has elapsed
    if (daysSinceStart <= challenge.durationDays) return;

    const challengeHabits = habits.filter((h) => challenge.habitIds.includes(h.id));
    if (challengeHabits.length === 0) return;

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

    if (allDaysMet) {
      persist({
        challenge: { ...challenge, status: 'completed' },
        showChallengeCompleteModal: true,
      });
    } else {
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
    if (loading || !user) return;
    const inOnboarding = segments[0] === 'onboarding';
    const inAuth = segments[0] === 'auth';
    if (inAuth) return;
    if (!storage.hasOnboarded && !inOnboarding) {
      router.replace('/onboarding');
    } else if (storage.hasOnboarded && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [loading, storage.hasOnboarded, segments, router, user]);

  const challengeDay = useMemo(() => {
    if (!storage.challenge || storage.challenge.status !== 'active') return 0;
    return Math.min(
      getDaysBetween(storage.challenge.startDate, todayKey()) + 1,
      storage.challenge.durationDays,
    );
  }, [storage.challenge]);

  const challengeProgress = useMemo(() => {
    if (!storage.challenge) return { completed: 0, total: 0 };
    let challengeHabits = habits.filter((h) => storage.challenge!.habitIds.includes(h.id));
    // If habit IDs don't match (e.g. habits were recreated), use all habits
    if (challengeHabits.length === 0 && habits.length > 0) {
      challengeHabits = habits;
    }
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

  const resetAll = useCallback(async () => {
    const keysToRemove = [
      APP_STORAGE_KEY,
      HABITS_STORAGE_KEY,
      '@habit-tracker/v2/migrated-challenge',
    ];
    if (user) {
      keysToRemove.push(`${APP_STORAGE_KEY}/${user.id}`);
      keysToRemove.push(`${HABITS_STORAGE_KEY}/${user.id}`);
    }
    await AsyncStorage.multiRemove(keysToRemove);
    setHabits([]);
    setStorage(DEFAULT_STORAGE);
  }, [setHabits, user]);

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
      resetAll,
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
      resetAll,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
