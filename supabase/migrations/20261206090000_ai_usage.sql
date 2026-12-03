-- Phase 6: durable AI usage limits. Additive. Stores counts only, never messages.
create table public.ai_usage (
  day date not null,
  bucket text not null check (char_length(bucket) <= 100),
  used integer not null default 0,
  primary key (day, bucket)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
grant all on public.ai_usage to service_role;

-- Reserves one provider request only if the visitor, the pool's daily budget and the
-- per-minute limit all allow it. Nothing is counted when any of them refuses.
create function public.consume_ai_quota(
  p_visitor text, p_visitor_limit integer, p_pool text, p_pool_limit integer, p_minute_limit integer
) returns boolean
language plpgsql set search_path = '' as $$
declare
  -- Google resets daily quotas at midnight Pacific time.
  today date := (now() at time zone 'America/Los_Angeles')::date;
  wanted record;
begin
  perform pg_advisory_xact_lock(hashtext('urbannest.ai_quota'));
  delete from public.ai_usage where day < today - 7;

  for wanted in
    select * from (values
      ('visitor:' || p_pool || ':' || p_visitor, p_visitor_limit),
      ('pool:' || p_pool, p_pool_limit),
      ('minute:' || to_char(now() at time zone 'utc', 'HH24:MI'), p_minute_limit)
    ) as t(name, allowed)
  loop
    if coalesce((select u.used from public.ai_usage u where u.day = today and u.bucket = wanted.name), 0) >= wanted.allowed then
      return false;
    end if;
  end loop;

  insert into public.ai_usage as u (day, bucket, used)
  values (today, 'visitor:' || p_pool || ':' || p_visitor, 1), (today, 'pool:' || p_pool, 1),
         (today, 'minute:' || to_char(now() at time zone 'utc', 'HH24:MI'), 1)
  on conflict (day, bucket) do update set used = u.used + 1;
  return true;
end $$;

revoke execute on function public.consume_ai_quota(text, integer, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(text, integer, text, integer, integer) to service_role;
