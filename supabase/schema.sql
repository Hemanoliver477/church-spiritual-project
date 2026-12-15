create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null default 'Friend',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists username text;

update public.profiles p
set username =
  left(coalesce(nullif(lower(regexp_replace(split_part(u.email, '@', 1), '[^a-z0-9._-]', '', 'g')), ''), 'member'), 18)
  || '_' || substr(replace(p.id::text, '-', ''), 1, 8)
from auth.users u
where p.id = u.id and p.username is null;

alter table public.profiles alter column username set not null;
alter table public.profiles alter column username set default
  ('member_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
create unique index if not exists profiles_username_unique_idx on public.profiles (username);

insert into public.profiles (id, username, display_name)
select
  u.id,
  case
    when lower(coalesce(u.raw_user_meta_data ->> 'username', '')) ~ '^[a-z0-9][a-z0-9._-]{2,29}$'
      then lower(u.raw_user_meta_data ->> 'username')
    else 'member_' || substr(replace(u.id::text, '-', ''), 1, 8)
  end,
  coalesce(nullif(u.raw_user_meta_data ->> 'display_name', ''), split_part(u.email, '@', 1), 'Friend')
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_username text;
begin
  candidate_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  if candidate_username !~ '^[a-z0-9][a-z0-9._-]{2,29}$' then
    candidate_username := 'member_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    candidate_username,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1), 'Friend')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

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

create table if not exists public.sermons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  preacher text not null,
  title text not null,
  url text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  content text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  mood smallint not null check (mood between 1 and 5),
  spiritual_actions text[] not null default '{}',
  distractions text[] not null default '{}',
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, log_date)
);

create table if not exists public.challenge_completions (
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_key text not null check (challenge_key in ('spirit', 'kindness', 'love', 'compassion')),
  week_start date not null,
  day_number smallint not null check (day_number between 1 and 7),
  completed_at timestamptz not null default now(),
  primary key (user_id, challenge_key, week_start, day_number)
);

create table if not exists public.book_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  author text not null,
  url text not null default '',
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.sermons enable row level security;
alter table public.reflections enable row level security;
alter table public.daily_logs enable row level security;
alter table public.challenge_completions enable row level security;
alter table public.book_recommendations enable row level security;

drop policy if exists "Members can view profiles" on public.profiles;
create policy "Members can view profiles" on public.profiles
  for select to authenticated using (true);
drop policy if exists "Users can create their profile" on public.profiles;
create policy "Users can create their profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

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

drop policy if exists "Users manage their sermons" on public.sermons;
create policy "Users manage their sermons" on public.sermons
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Members view public reflections and own reflections" on public.reflections;
create policy "Members view public reflections and own reflections" on public.reflections
  for select to authenticated using (is_public or user_id = (select auth.uid()));
drop policy if exists "Users create their reflections" on public.reflections;
create policy "Users create their reflections" on public.reflections
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users update their reflections" on public.reflections;
create policy "Users update their reflections" on public.reflections
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Users delete their reflections" on public.reflections;
create policy "Users delete their reflections" on public.reflections
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users manage their daily logs" on public.daily_logs;
create policy "Users manage their daily logs" on public.daily_logs
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Users manage their challenge progress" on public.challenge_completions;
create policy "Users manage their challenge progress" on public.challenge_completions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Members can view book recommendations" on public.book_recommendations;
create policy "Members can view book recommendations" on public.book_recommendations
  for select to authenticated using (true);
drop policy if exists "Users share their book recommendations" on public.book_recommendations;
create policy "Users share their book recommendations" on public.book_recommendations
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users update their book recommendations" on public.book_recommendations;
create policy "Users update their book recommendations" on public.book_recommendations
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "Users delete their book recommendations" on public.book_recommendations;
create policy "Users delete their book recommendations" on public.book_recommendations
  for delete to authenticated using (user_id = (select auth.uid()));

create index if not exists practice_sessions_user_started_idx
  on public.practice_sessions (user_id, started_at desc);
create index if not exists reflections_created_idx
  on public.reflections (created_at desc) where is_public;
create index if not exists book_recommendations_created_idx
  on public.book_recommendations (created_at desc);

grant select, insert on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

grant select, insert, update, delete on
  public.practice_sessions,
  public.sermons,
  public.reflections,
  public.daily_logs,
  public.challenge_completions,
  public.book_recommendations
to authenticated;
