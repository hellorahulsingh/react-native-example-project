import type { Habit, HabitType } from '@/types/habit';

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getCountForDate(habit: Habit, date: string): number {
  if (habit.type === 'volume') {
    return habit.dailyCounts[date] ?? 0;
  }
  return habit.completedDates.includes(date) ? 1 : 0;
}

export function isDayComplete(habit: Habit, date: string): boolean {
  if (habit.type === 'volume') {
    const target = habit.targetPerDay ?? 1;
    return (habit.dailyCounts[date] ?? 0) >= target;
  }
  return habit.completedDates.includes(date);
}

export function isCompletedOnDate(habit: Habit, date: string): boolean {
  return isDayComplete(habit, date);
}

export function isCompletedToday(habit: Habit): boolean {
  return isDayComplete(habit, todayKey());
}

export function getTodayCount(habit: Habit): number {
  return getCountForDate(habit, todayKey());
}

export function getTarget(habit: Habit): number {
  if (habit.type === 'volume') return habit.targetPerDay ?? 1;
  return 1;
}

export function getStreak(habit: Habit): number {
  const cursor = new Date();
  let streak = 0;

  if (!isDayComplete(habit, todayKey())) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (isDayComplete(habit, cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function getWeekCompletion(habits: Habit[]): number {
  if (habits.length === 0) return 0;

  let completed = 0;
  let total = 0;
  const cursor = new Date();

  for (let i = 0; i < 7; i += 1) {
    const key = cursor.toISOString().slice(0, 10);
    habits.forEach((habit) => {
      total += 1;
      if (isDayComplete(habit, key)) completed += 1;
    });
    cursor.setDate(cursor.getDate() - 1);
  }

  return Math.round((completed / total) * 100);
}

export function getTotalCompletions(habit: Habit): number {
  if (habit.type === 'volume') {
    return Object.values(habit.dailyCounts).reduce((sum, n) => sum + n, 0);
  }
  return habit.completedDates.length;
}

export function getDaysBetween(startDate: string, endDate: string): number {
  const start = new Date(startDate + 'T12:00:00');
  const end = new Date(endDate + 'T12:00:00');
  const diff = end.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export function formatHabitTypeLabel(type: HabitType): string {
  return type === 'volume' ? 'Volume' : 'Once daily';
}
