-- SMARTPAISA 2.0 DATABASE SETUP
-- Run once in Supabase SQL Editor. Existing finance_profiles rows are preserved.
create extension if not exists pgcrypto;

create table if not exists public.finance_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  monthly_salary numeric(14,2) not null default 0 check (monthly_salary >= 0),
  monthly_expenses jsonb not null default '{"Grocery":0,"Bills":0,"Entertainment":0,"Fuel":0,"Kids":0,"Family":0,"Education":0,"Healthcare":0,"Other":0}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income','expense')),
  amount numeric(14,2) not null check (amount > 0),
  category text not null check (char_length(category) <= 40),
  transaction_date date not null default current_date,
  note text not null default '' check (char_length(note) <= 120),
  created_at timestamptz not null default now()
);

create table if not exists public.category_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (char_length(category) <= 40),
  monthly_limit numeric(14,2) not null check (monthly_limit > 0),
  created_at timestamptz not null default now(),
  unique(user_id, category)
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 70),
  target_amount numeric(14,2) not null check (target_amount > 0),
  saved_amount numeric(14,2) not null default 0 check (saved_amount >= 0),
  target_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.bill_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  amount numeric(14,2) not null default 0 check (amount >= 0),
  due_date date not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security on every user-owned table.
alter table public.finance_profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.category_budgets enable row level security;
alter table public.savings_goals enable row level security;
alter table public.bill_reminders enable row level security;

-- Profile policies (drop/recreate makes this script safe to rerun).
drop policy if exists "Users can read own finance profile" on public.finance_profiles;
create policy "Users can read own finance profile" on public.finance_profiles for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can create own finance profile" on public.finance_profiles;
create policy "Users can create own finance profile" on public.finance_profiles for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own finance profile" on public.finance_profiles;
create policy "Users can update own finance profile" on public.finance_profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- User-owned CRUD policies for feature tables.
do $$
declare t text;
begin
  foreach t in array array['transactions','category_budgets','savings_goals','bill_reminders'] loop
    execute format('drop policy if exists %I on public.%I', 'Users manage own '||t, t);
    execute format('create policy %I on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', 'Users manage own '||t, t);
  end loop;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update on public.finance_profiles to authenticated;
grant select, insert, update, delete on public.transactions, public.category_budgets, public.savings_goals, public.bill_reminders to authenticated;
create index if not exists transactions_user_date_idx on public.transactions(user_id, transaction_date desc);
create index if not exists reminders_user_due_idx on public.bill_reminders(user_id, due_date);
create index if not exists goals_user_created_idx on public.savings_goals(user_id, created_at desc);
