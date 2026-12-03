-- Phase 5A: an administrator needs both the server-assigned role and an active profile,
-- so access can be withdrawn immediately without waiting for a token to expire.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin'
    and exists (
      select 1 from public.agent_profiles a
      where a.user_id = (select auth.uid()) and a.is_active
    )
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;
