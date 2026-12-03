-- Phase 5B: administrators create and edit listings and upload photographs.

create sequence public.property_id_seq start 5001;
grant usage on sequence public.property_id_seq to authenticated, service_role;
alter table public.properties alter column id set default 'UN-' || nextval('public.property_id_seq');

-- Uploaded images are served from Storage. Plain http is accepted for a local stack only.
alter table public.property_images drop constraint property_images_path_check;
alter table public.property_images add constraint property_images_path_check
  check (path like '/%' or path like 'https://%' or path like 'http://127.0.0.1:%');

-- Saves a listing with its images and amenities in one transaction. security invoker, so
-- Row Level Security decides who may call it successfully.
create function public.save_property(p jsonb) returns text
language plpgsql set search_path = '' as $$
declare
  target text := p ->> 'id';
  is_sale boolean := p ->> 'purpose' = 'sale';
begin
  if not public.is_admin() then
    raise exception 'administrators only' using errcode = '42501';
  end if;

  if target is null then
    insert into public.properties (slug, title, district, location, type, purpose, sale_price, monthly_rent, bedrooms, bathrooms, area_sqm)
    values (p ->> 'slug', p ->> 'title', p ->> 'district', p ->> 'location', (p ->> 'type')::public.property_type,
      (p ->> 'purpose')::public.listing_purpose, case when is_sale then (p ->> 'price')::int end,
      case when not is_sale then (p ->> 'price')::int end, (p ->> 'bedrooms')::smallint, (p ->> 'bathrooms')::smallint, (p ->> 'area')::int)
    returning id into target;
  end if;

  update public.properties set
    slug = p ->> 'slug', title = p ->> 'title', district = p ->> 'district', location = p ->> 'location',
    type = (p ->> 'type')::public.property_type, purpose = (p ->> 'purpose')::public.listing_purpose,
    sale_price = case when is_sale then (p ->> 'price')::int end,
    monthly_rent = case when not is_sale then (p ->> 'price')::int end,
    bedrooms = (p ->> 'bedrooms')::smallint, bathrooms = (p ->> 'bathrooms')::smallint, area_sqm = (p ->> 'area')::int,
    description = array(select jsonb_array_elements_text(p -> 'description')),
    features = array(select jsonb_array_elements_text(p -> 'features')),
    availability = (p ->> 'availability')::public.availability_status,
    is_featured = (p ->> 'featured')::boolean
  where id = target;
  if not found then
    raise exception 'listing not found' using errcode = 'UN004';
  end if;

  delete from public.property_images where property_id = target;
  insert into public.property_images (property_id, position, path, alt, credit_source, credit_license)
  select target, (item.n - 1)::smallint, item.value ->> 'path', item.value ->> 'alt', item.value ->> 'creditSource', item.value ->> 'creditLicense'
  from jsonb_array_elements(p -> 'images') with ordinality as item(value, n);

  delete from public.property_amenities where property_id = target;
  insert into public.amenities (name)
  select jsonb_array_elements_text(p -> 'amenities') on conflict (name) do nothing;
  insert into public.property_amenities (property_id, amenity_id, position)
  select target, a.id, (item.n - 1)::smallint
  from jsonb_array_elements_text(p -> 'amenities') with ordinality as item(value, n)
  join public.amenities a on a.name = item.value;

  if exists (select 1 from public.properties where id = target and publication_status = 'published')
     and not exists (select 1 from public.property_images where property_id = target) then
    raise exception 'a published listing needs a photograph' using errcode = 'UN005';
  end if;
  return target;
end $$;

create function public.set_publication(p_id text, p_status public.publication_status) returns void
language plpgsql set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'administrators only' using errcode = '42501';
  end if;
  if p_status = 'published' and not exists (select 1 from public.property_images where property_id = p_id and position = 0) then
    raise exception 'a published listing needs a photograph' using errcode = 'UN005';
  end if;
  update public.properties set publication_status = p_status where id = p_id;
  if not found then
    raise exception 'listing not found' using errcode = 'UN004';
  end if;
end $$;

revoke execute on function public.save_property(jsonb), public.set_publication(text, public.publication_status) from public, anon;
grant execute on function public.save_property(jsonb), public.set_publication(text, public.publication_status) to authenticated;

-- Listings are archived, never deleted, so enquiry history keeps its property.
revoke delete on public.properties from authenticated;

-- Public bucket: anyone with a file's address can view it, including photos of drafts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-images', 'property-images', true, 4194304, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Administrators upload property images" on storage.objects
  for insert to authenticated with check (bucket_id = 'property-images' and (select public.is_admin()));
create policy "Administrators list property images" on storage.objects
  for select to authenticated using (bucket_id = 'property-images' and (select public.is_admin()));
create policy "Administrators remove property images" on storage.objects
  for delete to authenticated using (bucket_id = 'property-images' and (select public.is_admin()));
