import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '@/lib/supabase';
import { HABITS_STORAGE_KEY, APP_STORAGE_KEY } from '@/lib/storage-migration';
import type { Habit } from '@/types/habit';

/**
 * Local-first sync strategy:
 * - Reads always hit AsyncStorage first (instant).
 * - Writes go to AsyncStorage immediately, then push to Supabase in background.
 * - On app launch / resume, pull latest from Supabase and merge.
 * - Conflict resolution: last-write-wins based on `updated_at`.
 */

// ─── Habit Sync ────────────────────────────────────────────────

function habitToRow(habit: Habit, userId: string) {
  return {
    id: habit.id,
    user_id: userId,
    name: habit.name,
    emoji: habit.emoji,
    type: habit.type,
    target_per_day: habit.targetPerDay ?? null,
    daily_counts: habit.dailyCounts,
    completed_dates: habit.completedDates,
    created_at: habit.createdAt,
    updated_at: new Date().toISOString(),
  };
}

function rowToHabit(row: any): Habit {
  return {
    id: row.id,
    name: row.name,
    emoji: row.emoji,
    type: row.type,
    targetPerDay: row.target_per_day ?? undefined,
    dailyCounts: row.daily_counts ?? {},
    completedDates: row.completed_dates ?? [],
    createdAt: row.created_at,
  };
}

export async function pushHabitsToSupabase(habits: Habit[], userId: string): Promise<void> {
  if (!userId) return;

  const rows = habits.map((h) => habitToRow(h, userId));

  const { error } = await supabase.from('habits').upsert(rows, { onConflict: 'id' });

  if (error) {
    console.warn('[sync] pushHabits error:', error.message);
  }
}

export async function deleteHabitFromSupabase(habitId: string, userId: string): Promise<void> {
  if (!userId) return;
  const { error } = await supabase.from('habits').delete().eq('id', habitId).eq('user_id', userId);
  if (error) {
    console.warn('[sync] deleteHabit error:', error.message);
  }
}

export async function pullHabitsFromSupabase(userId: string): Promise<Habit[] | null> {
  if (!userId) return null;

  const { data, error } = await supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    console.warn('[sync] pullHabits error:', error.message);
    return null;
  }

  return (data ?? []).map(rowToHabit);
}

// ─── App Settings Sync ─────────────────────────────────────────

export async function pushSettingsToSupabase(settings: any, userId: string): Promise<void> {
  if (!userId) return;

  const { error } = await supabase.from('app_settings').upsert(
    {
      user_id: userId,
      has_onboarded: settings.hasOnboarded ?? false,
      challenge: settings.challenge ?? null,
      notifications: settings.notifications ?? {},
      rewards: settings.rewards ?? {},
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );

  if (error) {
    console.warn('[sync] pushSettings error:', error.message);
  }
}

export async function pullSettingsFromSupabase(userId: string): Promise<any | null> {
  if (!userId) return null;

  const { data, error } = await supabase
    .from('app_settings')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // no row yet
    console.warn('[sync] pullSettings error:', error.message);
    return null;
  }

  return {
    hasOnboarded: data.has_onboarded,
    challenge: data.challenge,
    notifications: data.notifications,
    rewards: data.rewards,
  };
}

// ─── Merge Logic ───────────────────────────────────────────────

/**
 * Merge remote habits with local habits.
 * Strategy: union by ID, prefer the one with more recent data (more completed dates / higher counts).
 * For simplicity, remote wins if it exists — local additions are pushed first.
 */
export function mergeHabits(local: Habit[], remote: Habit[]): Habit[] {
  const merged = new Map<string, Habit>();

  // Remote is source of truth for existing habits
  for (const h of remote) {
    merged.set(h.id, h);
  }

  // Local habits that don't exist remotely are new (not yet synced)
  for (const h of local) {
    if (!merged.has(h.id)) {
      merged.set(h.id, h);
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}
