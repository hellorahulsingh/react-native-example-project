-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New query)

-- 1. Habits table
create table if not exists public.habits (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  emoji text not null default '✅',
  type text not null default 'once_daily' check (type in ('once_daily', 'volume')),
  target_per_day integer,
  daily_counts jsonb not null default '{}',
  completed_dates text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. App settings table (one row per user)
create table if not exists public.app_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  has_onboarded boolean not null default false,
  challenge jsonb,
  notifications jsonb not null default '{"enabled": true, "morningHour": 8, "morningMinute": 0, "eveningHour": 20, "eveningMinute": 0}',
  rewards jsonb not null default '{"soundEnabled": true, "hapticsEnabled": true}',
  updated_at timestamptz not null default now()
);

-- 3. Indexes for fast lookups
create index if not exists idx_habits_user_id on public.habits(user_id);

-- 4. Row Level Security (RLS) — users can only access their own data
alter table public.habits enable row level security;
alter table public.app_settings enable row level security;

-- Habits policies
create policy "Users can view their own habits"
  on public.habits for select
  using (auth.uid() = user_id);

create policy "Users can insert their own habits"
  on public.habits for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own habits"
  on public.habits for update
  using (auth.uid() = user_id);

create policy "Users can delete their own habits"
  on public.habits for delete
  using (auth.uid() = user_id);

-- App settings policies
create policy "Users can view their own settings"
  on public.app_settings for select
  using (auth.uid() = user_id);

create policy "Users can insert their own settings"
  on public.app_settings for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own settings"
  on public.app_settings for update
  using (auth.uid() = user_id);

-- 5. Auto-update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger habits_updated_at
  before update on public.habits
  for each row execute function public.handle_updated_at();

create trigger app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.handle_updated_at();
