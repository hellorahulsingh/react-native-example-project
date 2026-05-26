import { supabase } from '@/lib/supabase';

type HabitCompletePayload = {
  habit_id: string;
  habit_name: string;
  emoji: string;
  streak: number;
  total_completions: number;
  completed_at: string;
};

type HabitCompleteResponse = {
  success: boolean;
  achievement: string | null;
  streak: number;
  total_completions: number;
};

/**
 * Calls the on-habit-complete edge function when a habit is completed.
 * Returns any achievement unlocked, or null.
 */
export async function notifyHabitComplete(
  payload: HabitCompletePayload,
): Promise<HabitCompleteResponse | null> {
  try {
    const { data, error } = await supabase.functions.invoke('on-habit-complete', {
      body: payload,
    });

    if (error) {
      console.warn('[edge-fn] on-habit-complete error:', error.message);
      return null;
    }

    return data as HabitCompleteResponse;
  } catch (err) {
    console.warn('[edge-fn] on-habit-complete failed:', err);
    return null;
  }
}
