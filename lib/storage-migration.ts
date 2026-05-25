import type { Habit, HabitType } from '@/types/habit';

const LEGACY_KEY = '@habit-tracker/habits';
export const HABITS_STORAGE_KEY = '@habit-tracker/v2/habits';
export const APP_STORAGE_KEY = '@habit-tracker/v2/app';

type LegacyHabit = {
  id: string;
  name: string;
  emoji: string;
  completedDates: string[];
  createdAt: string;
  type?: HabitType;
  targetPerDay?: number;
  dailyCounts?: Record<string, number>;
};

export function migrateHabit(raw: LegacyHabit): Habit {
  const type: HabitType = raw.type ?? 'once_daily';
  const dailyCounts = raw.dailyCounts ?? {};

  if (type === 'once_daily' && Object.keys(dailyCounts).length === 0) {
    raw.completedDates.forEach((date) => {
      dailyCounts[date] = 1;
    });
  }

  return {
    id: raw.id,
    name: raw.name,
    emoji: raw.emoji,
    type,
    targetPerDay: type === 'volume' ? (raw.targetPerDay ?? 3) : undefined,
    dailyCounts,
    completedDates: [...raw.completedDates],
    createdAt: raw.createdAt,
  };
}

export function parseHabitsJson(raw: string): Habit[] {
  const parsed = JSON.parse(raw) as LegacyHabit[];
  return parsed.map(migrateHabit);
}

export { LEGACY_KEY };
