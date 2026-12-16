begin;

create extension if not exists pgcrypto;

create table if not exists public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('prayer', 'bible', 'sermon')),
  title text not null,
  duration_seconds integer not null check (duration_seconds > 0),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.practice_sessions
  drop constraint if exists practice_sessions_kind_check;
alter table public.practice_sessions
  add constraint practice_sessions_kind_check
  check (kind in ('prayer', 'bible', 'sermon'));

alter table public.practice_sessions enable row level security;

drop policy if exists "Users manage their practice sessions" on public.practice_sessions;
drop policy if exists "Members can view practice timings" on public.practice_sessions;
drop policy if exists "Users create their practice sessions" on public.practice_sessions;
drop policy if exists "Users update their practice sessions" on public.practice_sessions;
drop policy if exists "Users delete their practice sessions" on public.practice_sessions;

create policy "Members can view practice timings" on public.practice_sessions
  for select to authenticated using (true);
create policy "Users create their practice sessions" on public.practice_sessions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update their practice sessions" on public.practice_sessions
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete their practice sessions" on public.practice_sessions
  for delete to authenticated using (user_id = (select auth.uid()));

create index if not exists practice_sessions_user_started_idx
  on public.practice_sessions (user_id, started_at desc);

grant select, insert, update, delete on public.practice_sessions to authenticated;

commit;
