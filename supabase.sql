-- SMARTPAISA v2: run the complete script in Supabase SQL Editor.
-- Each signed-in user can access only their own finance profile.
create extension if not exists pgcrypto;

create table if not exists public.finance_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  monthly_salary numeric(14,2) not null default 0 check (monthly_salary >= 0),
  monthly_expenses jsonb not null default '{"Grocery":0,"Bills":0,"Entertainment":0,"Fuel":0,"Kids":0,"Family":0,"Education":0,"Healthcare":0,"Other":0}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.finance_profiles enable row level security;
drop policy if exists "Users can read own finance profile" on public.finance_profiles;
create policy "Users can read own finance profile" on public.finance_profiles
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can create own finance profile" on public.finance_profiles;
create policy "Users can create own finance profile" on public.finance_profiles
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own finance profile" on public.finance_profiles;
create policy "Users can update own finance profile" on public.finance_profiles
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant usage on schema public to authenticated;
grant select, insert, update on public.finance_profiles to authenticated;
