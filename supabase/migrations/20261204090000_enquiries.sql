-- Phase 4: enquiry capture, notification tracking, rate limiting and retention.
-- Every function here is executable by the server (service_role) only.

create type public.lead_kind as enum ('property', 'consultation', 'viewing');
alter type public.viewing_status rename value 'requested' to 'pending';

create function public.new_lead_reference() returns text
language sql volatile set search_path = '' as $$
  select 'UNE-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
$$;

alter table public.leads
  add column reference text not null unique default public.new_lead_reference(),
  add column kind public.lead_kind not null,
  add column topic text check (char_length(topic) <= 40),
  add column preferred_contact text not null check (preferred_contact in ('phone', 'telegram', 'email')),
  -- Makes a repeated submission of the same form return the original record.
  add column submission_key uuid not null unique,
  add column consented_at timestamptz not null,
  alter column email drop not null,
  alter column phone set not null,
  add constraint leads_phone_e164 check (phone ~ '^\+[1-9][0-9]{6,14}$'),
  add constraint leads_email_contact check (preferred_contact <> 'email' or email is not null);

alter table public.viewing_requests
  add column preferred_time time not null,
  alter column preferred_date set not null,
  add constraint viewing_requests_lead_unique unique (lead_id);

alter table public.notification_logs
  add column notification_type text not null check (notification_type in ('new_property_enquiry', 'new_consultation', 'new_viewing_request')),
  add column attempt_count smallint not null default 0 check (attempt_count >= 0),
  add column claimed_at timestamptz,
  add constraint notification_once unique (lead_id, notification_type, channel);

create table public.rate_limits (
  bucket text not null check (char_length(bucket) <= 100),
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (bucket, window_start)
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;

-- Counts a hit in a fixed window and reports whether it is still within the limit.
create function public.hit_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql set search_path = '' as $$
declare
  start timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  total integer;
begin
  insert into public.rate_limits as r (bucket, window_start) values (p_bucket, start)
  on conflict (bucket, window_start) do update set hits = r.hits + 1
  returning r.hits into total;
  return total <= p_limit;
end $$;

-- Creates the lead, any viewing request and the pending notification in one transaction.
create function public.submit_enquiry(
  p_submission_key uuid,
  p_kind public.lead_kind,
  p_full_name text,
  p_phone text,
  p_preferred_contact text,
  p_email text default null,
  p_topic text default null,
  p_message text default null,
  p_property_id text default null,
  p_preferred_date date default null,
  p_preferred_time time default null
) returns table (reference text, notification_id uuid, duplicate boolean)
language plpgsql set search_path = '' as $$
declare
  local_now timestamp := now() at time zone 'Asia/Phnom_Penh';
  home public.properties%rowtype;
  lead public.leads%rowtype;
  notification uuid;
begin
  -- Serialises concurrent submissions of the same form.
  perform pg_advisory_xact_lock(hashtextextended(p_submission_key::text, 0));

  select * into lead from public.leads l where l.submission_key = p_submission_key;
  if found then
    return query
      select lead.reference, n.id, true from public.notification_logs n where n.lead_id = lead.id limit 1;
    return;
  end if;

  if (p_kind = 'consultation') <> (p_property_id is null) then
    raise exception 'property does not match enquiry type' using errcode = 'UN001';
  end if;
  if p_property_id is not null then
    select * into home from public.properties p where p.id = p_property_id and p.publication_status = 'published';
    if not found or (p_kind = 'viewing' and home.availability = 'unavailable') then
      raise exception 'property is not available' using errcode = 'UN001';
    end if;
  end if;
  if p_kind = 'viewing' and (
    p_preferred_date is null or p_preferred_time is null
    or p_preferred_date + p_preferred_time <= local_now
    or p_preferred_date > local_now::date + 180
  ) then
    raise exception 'viewing time is not valid' using errcode = 'UN002';
  end if;

  insert into public.leads (submission_key, kind, full_name, phone, email, preferred_contact, topic, message, property_id, consented_at)
  values (p_submission_key, p_kind, p_full_name, p_phone, p_email, p_preferred_contact, p_topic, p_message, p_property_id, now())
  returning * into lead;

  if p_kind = 'viewing' then
    insert into public.viewing_requests (lead_id, property_id, preferred_date, preferred_time)
    values (lead.id, p_property_id, p_preferred_date, p_preferred_time);
  end if;

  insert into public.notification_logs (lead_id, channel, notification_type)
  values (lead.id, 'telegram', case p_kind
    when 'property' then 'new_property_enquiry'
    when 'consultation' then 'new_consultation'
    else 'new_viewing_request' end)
  returning id into notification;

  return query select lead.reference, notification, false;
end $$;

-- Reserves a notification for one sender and returns only what an alert may contain.
create function public.claim_notification(p_id uuid, p_max_attempts integer default 5)
returns table (
  reference text, kind public.lead_kind, property_title text,
  preferred_date date, preferred_time time, submitted_at timestamptz, status text
)
language plpgsql set search_path = '' as $$
declare claimed_lead uuid;
begin
  update public.notification_logs n
  set claimed_at = now(), attempted_at = now(), attempt_count = n.attempt_count + 1
  where n.id = p_id and n.status <> 'sent' and n.attempt_count < p_max_attempts
    and (n.claimed_at is null or n.claimed_at < now() - interval '2 minutes')
  returning n.lead_id into claimed_lead;
  if claimed_lead is null then return; end if;

  return query
    select l.reference, l.kind, p.title, v.preferred_date, v.preferred_time, l.created_at,
      coalesce(v.status::text, l.status::text)
    from public.leads l
    left join public.properties p on p.id = l.property_id
    left join public.viewing_requests v on v.lead_id = l.id
    where l.id = claimed_lead;
end $$;

-- Enquiries are kept for 30 days.
create function public.purge_expired_enquiries() returns void
language sql set search_path = '' as $$
  delete from public.leads where created_at < now() - interval '30 days';
  delete from public.rate_limits where window_start < now() - interval '1 day';
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'new_lead_reference()',
    'hit_rate_limit(text, integer, integer)',
    'submit_enquiry(uuid, public.lead_kind, text, text, text, text, text, text, text, date, time)',
    'claim_notification(uuid, integer)',
    'purge_expired_enquiries()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- Administrators may insert leads directly, which needs the reference default.
grant execute on function public.new_lead_reference() to authenticated;

create extension if not exists pg_cron;
select cron.schedule('purge-expired-enquiries', '17 3 * * *', 'select public.purge_expired_enquiries()');
