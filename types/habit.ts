export type HabitType = 'once_daily' | 'volume';

export type Habit = {
  id: string;
  name: string;
  emoji: string;
  type: HabitType;
  targetPerDay?: number;
  dailyCounts: Record<string, number>;
  completedDates: string[];
  createdAt: string;
};

export const HABIT_EMOJIS = ['💧', '🏃', '📚', '🧘', '😴', '🥗', '✍️', '🎯'];

export type CreateHabitInput = {
  name: string;
  emoji: string;
  type: HabitType;
  targetPerDay?: number;
};
