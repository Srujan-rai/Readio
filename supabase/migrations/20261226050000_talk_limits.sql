-- Counts paid /talk calls for one day. `caller` is a keyed hash that changes daily, never an address.
create table public.talk_usage (
  day date not null,
  caller text not null,
  calls integer not null default 0,
  primary key (day, caller)
);

alter table public.talk_usage enable row level security;
revoke all on public.talk_usage from public, anon, authenticated;

create function public.use_talk_call(caller_hash text, caller_limit integer, total_limit integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
  used integer;
begin
  delete from public.talk_usage where day < today;

  insert into public.talk_usage as usage (day, caller, calls) values (today, caller_hash, 1)
  on conflict (day, caller) do update set calls = usage.calls + 1 where usage.calls < caller_limit
  returning calls into used;
  if used is null then return false; end if;

  used := null;
  insert into public.talk_usage as usage (day, caller, calls) values (today, 'everyone', 1)
  on conflict (day, caller) do update set calls = usage.calls + 1 where usage.calls < total_limit
  returning calls into used;
  return used is not null;
end;
$$;

revoke execute on function public.use_talk_call(text, integer, integer) from public, anon, authenticated;
grant select, insert, update, delete on public.talk_usage to service_role;
grant execute on function public.use_talk_call(text, integer, integer) to service_role;
