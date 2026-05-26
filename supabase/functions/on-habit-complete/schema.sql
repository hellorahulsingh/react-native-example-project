-- Run this in your Supabase SQL Editor to create tables for the edge function

-- Habit completion log (every time a habit is completed)
create table if not exists public.habit_completions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id text not null,
  habit_name text not null,
  emoji text not null default '✅',
  streak integer not null default 0,
  total_completions integer not null default 0,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Achievements unlocked by users
create table if not exists public.achievements (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id text not null,
  message text not null,
  streak integer not null default 0,
  total_completions integer not null default 0,
  created_at timestamptz not null default now()
);

-- RLS policies
alter table public.habit_completions enable row level security;
alter table public.achievements enable row level security;

create policy "Users can view their own completions"
  on public.habit_completions for select using (auth.uid() = user_id);

create policy "Users can insert their own completions"
  on public.habit_completions for insert with check (auth.uid() = user_id);

create policy "Users can view their own achievements"
  on public.achievements for select using (auth.uid() = user_id);

create policy "Users can insert their own achievements"
  on public.achievements for insert with check (auth.uid() = user_id);

-- Indexes
create index if not exists idx_completions_user on public.habit_completions(user_id);
create index if not exists idx_achievements_user on public.achievements(user_id);
