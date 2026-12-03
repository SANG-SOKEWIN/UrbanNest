-- Row Level Security and privileges.
-- Two layers: a role needs a table privilege AND a policy that admits the row.

-- An administrator is a signed-in user whose app_metadata.role is "admin".
-- app_metadata can only be changed with the secret key, never by the user.
create function public.is_admin() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin'
$$;

do $$
declare t text;
begin
  foreach t in array array['agent_profiles', 'properties', 'property_images', 'amenities',
    'property_amenities', 'leads', 'viewing_requests', 'notification_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Public catalogue: anyone may read; signed-in users get write privileges that only
-- the admin policies below let through.
grant select on public.properties, public.property_images, public.amenities, public.property_amenities to anon, authenticated;
grant insert, update, delete on public.properties, public.property_images, public.amenities, public.property_amenities to authenticated;

-- Private tables: no privileges at all for anonymous visitors.
grant select, insert, update, delete on public.agent_profiles, public.leads, public.viewing_requests to authenticated;
grant select on public.notification_logs to authenticated;

revoke execute on function public.related_properties(text, integer) from public;
grant execute on function public.related_properties(text, integer) to anon, authenticated, service_role;

create policy "Published properties are public" on public.properties
  for select to anon, authenticated using (publication_status = 'published');

create policy "Images of published properties are public" on public.property_images
  for select to anon, authenticated using (
    exists (select 1 from public.properties p where p.id = property_id and p.publication_status = 'published')
  );

create policy "Amenity links of published properties are public" on public.property_amenities
  for select to anon, authenticated using (
    exists (select 1 from public.properties p where p.id = property_id and p.publication_status = 'published')
  );

create policy "Amenities in public use are public" on public.amenities
  for select to anon, authenticated using (
    exists (
      select 1 from public.property_amenities pa
      join public.properties p on p.id = pa.property_id
      where pa.amenity_id = amenities.id and p.publication_status = 'published'
    )
  );

-- Administrative access, ready for a future authenticated dashboard.
do $$
declare t text;
begin
  foreach t in array array['agent_profiles', 'properties', 'property_images', 'amenities',
    'property_amenities', 'leads', 'viewing_requests']
  loop
    execute format(
      'create policy "Administrators manage %s" on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      t, t);
  end loop;
end $$;

-- The log is an audit trail: administrators read it, only the server writes it.
create policy "Administrators read notification logs" on public.notification_logs
  for select to authenticated using ((select public.is_admin()));
