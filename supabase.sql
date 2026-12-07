-- SMARTPAISA AI — Supabase production schema
-- Run the entire script in Supabase Dashboard > SQL Editor.
-- All user-owned tables have Row Level Security enabled.

create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  amount numeric(14,2) not null check (amount > 0),
  type text not null check (type in ('income','expense')),
  category text not null default 'Other' check (char_length(category) between 1 and 40),
  transaction_date date not null default current_date,
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month date not null,
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_user_month_unique unique (user_id, month)
);

create table if not exists public.saving_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  target_amount numeric(14,2) not null check (target_amount > 0),
  current_amount numeric(14,2) not null default 0 check (current_amount >= 0 and current_amount <= target_amount),
  target_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx on public.transactions(user_id, transaction_date desc);
create index if not exists transactions_user_type_idx on public.transactions(user_id, type);
create index if not exists budgets_user_month_idx on public.budgets(user_id, month desc);
create index if not exists saving_goals_user_created_idx on public.saving_goals(user_id, created_at desc);

alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.saving_goals enable row level security;

drop policy if exists "Users can view own transactions" on public.transactions;
create policy "Users can view own transactions" on public.transactions
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can add own transactions" on public.transactions;
create policy "Users can add own transactions" on public.transactions
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own transactions" on public.transactions;
create policy "Users can update own transactions" on public.transactions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own transactions" on public.transactions;
create policy "Users can delete own transactions" on public.transactions
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can view own budgets" on public.budgets;
create policy "Users can view own budgets" on public.budgets
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can add own budgets" on public.budgets;
create policy "Users can add own budgets" on public.budgets
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own budgets" on public.budgets;
create policy "Users can update own budgets" on public.budgets
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own budgets" on public.budgets;
create policy "Users can delete own budgets" on public.budgets
  for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can view own saving goals" on public.saving_goals;
create policy "Users can view own saving goals" on public.saving_goals
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can add own saving goals" on public.saving_goals;
create policy "Users can add own saving goals" on public.saving_goals
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update own saving goals" on public.saving_goals;
create policy "Users can update own saving goals" on public.saving_goals
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own saving goals" on public.saving_goals;
create policy "Users can delete own saving goals" on public.saving_goals
  for delete to authenticated using (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.budgets to authenticated;
grant select, insert, update, delete on public.saving_goals to authenticated;
