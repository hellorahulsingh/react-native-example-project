import { getCountForDate, getTarget, isDayComplete } from '@/lib/habit-utils';
import type { Habit } from '@/types/habit';

export type HistoryEvent = {
  id: string;
  date: string;
  habitId: string;
  habitName: string;
  emoji: string;
  label: string;
  complete: boolean;
};

export function buildHistoryEvents(habits: Habit[], days = 30): HistoryEvent[] {
  const events: HistoryEvent[] = [];
  const cursor = new Date();

  for (let i = 0; i < days; i += 1) {
    const date = cursor.toISOString().slice(0, 10);
    const dayLabel = cursor.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    habits.forEach((habit) => {
      const count = getCountForDate(habit, date);
      const target = getTarget(habit);
      const complete = isDayComplete(habit, date);

      if (habit.type === 'volume') {
        if (count > 0 || complete) {
          events.push({
            id: `${habit.id}-${date}`,
            date,
            habitId: habit.id,
            habitName: habit.name,
            emoji: habit.emoji,
            label: `${dayLabel} — ${habit.name} (${count}/${target})`,
            complete,
          });
        }
      } else if (complete) {
        events.push({
          id: `${habit.id}-${date}`,
          date,
          habitId: habit.id,
          habitName: habit.name,
          emoji: habit.emoji,
          label: `${dayLabel} — ${habit.name} (done)`,
          complete: true,
        });
      }
    });

    cursor.setDate(cursor.getDate() - 1);
  }

  return events.sort((a, b) => b.date.localeCompare(a.date));
}

export function getAccountabilityMessage(habits: Habit[], days = 14): string {
  if (habits.length === 0) return 'Add habits to start building consistency.';

  let completed = 0;
  let total = 0;
  const cursor = new Date();

  for (let i = 0; i < days; i += 1) {
    const date = cursor.toISOString().slice(0, 10);
    habits.forEach((habit) => {
      total += 1;
      if (isDayComplete(habit, date)) completed += 1;
    });
    cursor.setDate(cursor.getDate() - 1);
  }

  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return `You showed up ${completed} of ${total} times in the last ${days} days (${pct}% consistency).`;
}

export function getChartData(habits: Habit[], days = 7): { date: string; label: string; rate: number }[] {
  const result: { date: string; label: string; rate: number }[] = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const date = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString(undefined, { weekday: 'narrow' });

    if (habits.length === 0) {
      result.push({ date, label, rate: 0 });
      continue;
    }

    const done = habits.filter((h) => isDayComplete(h, date)).length;
    result.push({ date, label, rate: Math.round((done / habits.length) * 100) });
  }

  return result;
}
