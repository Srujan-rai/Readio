-- Accounts exist only for the leaderboard and only for adults. Guests never get a row here.
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nickname text not null check (
    char_length(nickname) between 3 and 20
    and nickname = btrim(nickname)
    and nickname ~ '^[A-Za-z0-9\u0900-\u097F\u0C80-\u0CFF _-]+$'
  ),
  is_adult boolean not null check (is_adult),
  created_at timestamptz not null default now()
);
create unique index profiles_nickname_key on public.profiles (lower(nickname));

-- One row for each reader and mission, so a repeat can improve a score but never add to it.
create table public.credits (
  user_id uuid not null references auth.users (id) on delete cascade,
  pack_id text not null,
  mission_id text not null,
  pages integer not null check (pages > 0),
  correction integer not null default 0 check (correction >= 0),
  question integer not null default 0 check (question >= 0),
  read_aloud integer not null default 0 check (read_aloud >= 0),
  points integer generated always as (correction + question + read_aloud) stored,
  first_earned_at timestamptz not null default now(),
  primary key (user_id, pack_id, mission_id)
);

alter table public.profiles enable row level security;
alter table public.credits enable row level security;
revoke all on public.profiles, public.credits from public, anon, authenticated;

grant select on public.profiles, public.credits to authenticated;
grant insert (nickname, is_adult) on public.profiles to authenticated;
grant update (nickname) on public.profiles to authenticated;
grant select, insert, update on public.credits to service_role;

create policy "Readers see their own profile" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Readers create their own profile" on public.profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Readers rename themselves" on public.profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Readers see their own credits" on public.credits
  for select to authenticated using (user_id = (select auth.uid()));

create function public.record_credit(
  reader uuid, pack text, mission text, mission_pages integer,
  correction_points integer, question_points integer, read_aloud_points integer
) returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.credits as saved (user_id, pack_id, mission_id, pages, correction, question, read_aloud)
  values (reader, pack, mission, mission_pages, correction_points, question_points, read_aloud_points)
  on conflict (user_id, pack_id, mission_id) do update set
    correction = greatest(saved.correction, excluded.correction),
    question = greatest(saved.question, excluded.question),
    read_aloud = greatest(saved.read_aloud, excluded.read_aloud);
$$;
revoke execute on function public.record_credit(uuid, text, text, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.record_credit(uuid, text, text, integer, integer, integer, integer) to service_role;

-- Runs as its owner so that everyone can see the ranking, but it returns only nicknames and totals.
create function public.leaderboard(this_week boolean default true)
returns table (place bigint, nickname text, points bigint, pages bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select rank() over (order by sum(c.points) desc), p.nickname, sum(c.points), sum(c.pages)
  from public.credits c
  join public.profiles p on p.user_id = c.user_id
  where not this_week
    or c.first_earned_at >= date_trunc('week', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'
  group by p.user_id, p.nickname
  order by 1, 2
  limit 50;
$$;
revoke execute on function public.leaderboard(boolean) from public;
grant execute on function public.leaderboard(boolean) to anon, authenticated;
