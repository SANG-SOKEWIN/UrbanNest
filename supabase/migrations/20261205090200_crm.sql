-- Phase 5: activity history and appointment management. Additive only.
create extension if not exists btree_gist with schema extensions;

create table public.lead_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  type text not null check (type in ('created', 'status', 'assigned', 'note', 'contact', 'appointment')),
  body text not null check (char_length(body) between 1 and 2000),
  actor_id uuid references public.agent_profiles (id) on delete set null,
  created_at timestamptz not null default clock_timestamp()
);
create index lead_events_lead_idx on public.lead_events (lead_id, created_at);
create index lead_events_actor_idx on public.lead_events (actor_id);

alter table public.lead_events enable row level security;
revoke all on public.lead_events from anon, authenticated;
grant select, insert on public.lead_events to authenticated;
grant all on public.lead_events to service_role;

create function public.current_agent_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select a.id from public.agent_profiles a where a.user_id = (select auth.uid())
$$;
revoke execute on function public.current_agent_id() from public, anon;
grant execute on function public.current_agent_id() to authenticated, service_role;

create policy "Administrators read lead history" on public.lead_events
  for select to authenticated using ((select public.is_admin()));
-- People may add notes and contact records under their own name. Everything else is
-- written by the triggers below, and nothing can be edited or removed.
create policy "Administrators add notes and contacts" on public.lead_events
  for insert to authenticated with check (
    (select public.is_admin()) and type in ('note', 'contact') and actor_id = (select public.current_agent_id())
  );

alter table public.viewing_requests
  add column scheduled_date date,
  add column scheduled_time time,
  add column agent_id uuid references public.agent_profiles (id) on delete set null,
  add constraint confirmed_has_slot check (status <> 'confirmed' or (scheduled_date is not null and scheduled_time is not null));
create index viewing_requests_agent_idx on public.viewing_requests (agent_id);
create index viewing_requests_slot_idx on public.viewing_requests (scheduled_date, scheduled_time);

-- A viewing lasts one hour. Two confirmed viewings may not overlap for one home or one agent.
alter table public.viewing_requests
  add constraint no_double_booked_property exclude using gist (
    property_id with =,
    tsrange(scheduled_date + scheduled_time, scheduled_date + scheduled_time + interval '1 hour') with &&
  ) where (status = 'confirmed'),
  add constraint no_double_booked_agent exclude using gist (
    agent_id with =,
    tsrange(scheduled_date + scheduled_time, scheduled_date + scheduled_time + interval '1 hour') with &&
  ) where (status = 'confirmed' and agent_id is not null);

-- Allowed moves: pending -> confirmed | cancelled; confirmed -> rescheduled | completed | cancelled.
create function public.check_viewing_change() returns trigger
language plpgsql set search_path = '' as $$
declare
  local_now timestamp := now() at time zone 'Asia/Phnom_Penh';
begin
  if old.status in ('completed', 'cancelled') and
     (new.status, new.scheduled_date, new.scheduled_time) is distinct from (old.status, old.scheduled_date, old.scheduled_time) then
    raise exception 'finished appointments cannot change' using errcode = 'UN003';
  end if;
  if new.status <> old.status and new.status = 'pending' then
    raise exception 'an appointment cannot return to pending' using errcode = 'UN003';
  end if;
  if new.status = 'completed' and old.status <> 'completed' and
     (old.status <> 'confirmed' or old.scheduled_date + old.scheduled_time > local_now) then
    raise exception 'only a confirmed viewing that has started can be completed' using errcode = 'UN003';
  end if;
  if new.status = 'confirmed' and
     (old.status <> 'confirmed' or (new.scheduled_date, new.scheduled_time) is distinct from (old.scheduled_date, old.scheduled_time)) then
    if new.scheduled_date is null or new.scheduled_time is null
       or new.scheduled_date + new.scheduled_time <= local_now
       or new.scheduled_date > local_now::date + 180
       or new.scheduled_time < time '09:00' or new.scheduled_time > time '17:00' then
      raise exception 'choose a future time between 09:00 and 17:00' using errcode = 'UN002';
    end if;
  end if;
  return new;
end $$;
create trigger check_viewing_change before update on public.viewing_requests
  for each row execute function public.check_viewing_change();

-- History written by the database, so it is recorded however the change is made.
create function public.record_lead_history() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor uuid := public.current_agent_id();
begin
  if tg_op = 'INSERT' then
    insert into public.lead_events (lead_id, type, body, actor_id) values (new.id, 'created', 'Enquiry received', actor);
    return new;
  end if;
  if new.status is distinct from old.status then
    insert into public.lead_events (lead_id, type, body, actor_id)
    values (new.id, 'status', format('Stage changed from %s to %s', replace(old.status::text, '_', ' '), replace(new.status::text, '_', ' ')), actor);
  end if;
  if new.assigned_agent_id is distinct from old.assigned_agent_id then
    insert into public.lead_events (lead_id, type, body, actor_id)
    values (new.id, 'assigned', coalesce('Assigned to ' || (select full_name from public.agent_profiles where id = new.assigned_agent_id), 'Agent removed'), actor);
  end if;
  return new;
end $$;
create trigger record_lead_history after insert or update on public.leads
  for each row execute function public.record_lead_history();

create function public.record_viewing_history() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.status, new.scheduled_date, new.scheduled_time) is distinct from (old.status, old.scheduled_date, old.scheduled_time) then
    insert into public.lead_events (lead_id, type, body, actor_id)
    values (new.lead_id, 'appointment',
      case
        when new.status = 'confirmed' and old.status = 'confirmed' then format('Viewing rescheduled to %s %s', new.scheduled_date, to_char(new.scheduled_time, 'HH24:MI'))
        when new.status = 'confirmed' then format('Viewing confirmed for %s %s', new.scheduled_date, to_char(new.scheduled_time, 'HH24:MI'))
        else 'Viewing ' || new.status::text
      end,
      public.current_agent_id());
    -- A first confirmation moves an early lead along; later stages are left alone.
    if new.status = 'confirmed' and old.status = 'pending' then
      update public.leads set status = 'viewing_scheduled' where id = new.lead_id and status in ('new', 'contacted');
    end if;
  end if;
  return new;
end $$;
create trigger record_viewing_history after update on public.viewing_requests
  for each row execute function public.record_viewing_history();

revoke execute on function public.check_viewing_change(), public.record_lead_history(), public.record_viewing_history() from public, anon, authenticated;

insert into public.lead_events (lead_id, type, body, created_at)
select id, 'created', 'Enquiry received', created_at from public.leads;
