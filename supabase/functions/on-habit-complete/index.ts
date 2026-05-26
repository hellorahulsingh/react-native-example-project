import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface HabitCompletePayload {
  habit_id: string;
  habit_name: string;
  emoji: string;
  streak: number;
  total_completions: number;
  completed_at: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify the user is authenticated
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload: HabitCompletePayload = await req.json();

    // --- Perform actions on habit completion ---

    // 1. Log the completion event
    const { error: logError } = await supabase.from("habit_completions").insert({
      user_id: user.id,
      habit_id: payload.habit_id,
      habit_name: payload.habit_name,
      emoji: payload.emoji,
      streak: payload.streak,
      total_completions: payload.total_completions,
      completed_at: payload.completed_at,
    });

    if (logError) {
      console.error("Failed to log completion:", logError.message);
    }

    // 2. Check for milestone achievements
    let achievement: string | null = null;

    if (payload.streak === 7) {
      achievement = "🔥 7-day streak! You're on fire!";
    } else if (payload.streak === 30) {
      achievement = "🏆 30-day streak! Incredible consistency!";
    } else if (payload.streak === 100) {
      achievement = "💎 100-day streak! You're unstoppable!";
    } else if (payload.total_completions === 10) {
      achievement = "⭐ 10 total completions! Building momentum!";
    } else if (payload.total_completions === 50) {
      achievement = "🌟 50 total completions! Habit master!";
    }

    // 3. If milestone reached, store it
    if (achievement) {
      await supabase.from("achievements").insert({
        user_id: user.id,
        habit_id: payload.habit_id,
        message: achievement,
        streak: payload.streak,
        total_completions: payload.total_completions,
      });
    }

    // 4. Return response with optional achievement
    return new Response(
      JSON.stringify({
        success: true,
        achievement,
        streak: payload.streak,
        total_completions: payload.total_completions,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
