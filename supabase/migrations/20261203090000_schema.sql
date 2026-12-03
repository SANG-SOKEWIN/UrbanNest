-- UrbanNest schema: listings, plus tables that later phases will use.

create extension if not exists pg_trgm with schema extensions;

create type public.listing_purpose as enum ('sale', 'rent');
create type public.property_type as enum ('Villa', 'Apartment', 'Townhouse', 'House');
create type public.availability_status as enum ('available', 'under_offer', 'unavailable');
create type public.publication_status as enum ('draft', 'published', 'archived');
create type public.lead_status as enum ('new', 'contacted', 'qualified', 'closed');
create type public.viewing_status as enum ('requested', 'confirmed', 'completed', 'cancelled');
create type public.notification_status as enum ('pending', 'sent', 'failed');

-- Keeps updated_at honest: it moves only when a stored value actually changes.
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
declare
  ignored text[] := array['updated_at', 'price', 'search_text'];
begin
  if (to_jsonb(new) - ignored) is distinct from (to_jsonb(old) - ignored) then
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end $$;

create table public.agent_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (char_length(phone) <= 40),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.properties (
  id text primary key check (id ~ '^UN-[0-9]+$'),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 160),
  district text not null check (char_length(district) between 1 and 120),
  location text not null check (location in ('Phnom Penh', 'Siem Reap', 'Kampot', 'Sihanoukville')),
  type public.property_type not null,
  purpose public.listing_purpose not null,
  -- Sale prices and monthly rents are different quantities, so they live in different columns.
  sale_price integer check (sale_price > 0),
  monthly_rent integer check (monthly_rent > 0),
  price integer generated always as (coalesce(sale_price, monthly_rent)) stored,
  bedrooms smallint not null check (bedrooms between 0 and 50),
  bathrooms smallint not null check (bathrooms between 0 and 50),
  area_sqm integer not null check (area_sqm > 0),
  description text[] not null default '{}',
  features text[] not null default '{}',
  is_featured boolean not null default false,
  availability public.availability_status not null default 'available',
  publication_status public.publication_status not null default 'draft',
  listed_on date not null default current_date,
  agent_id uuid references public.agent_profiles (id) on delete set null,
  search_text text generated always as (lower(title || ' ' || district || ' ' || location)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint properties_price_matches_purpose check (
    (purpose = 'sale' and sale_price is not null and monthly_rent is null) or
    (purpose = 'rent' and monthly_rent is not null and sale_price is null)
  )
);

create index properties_search_idx on public.properties using gin (search_text extensions.gin_trgm_ops);
create index properties_filter_idx on public.properties (purpose, location, type, price) where publication_status = 'published';
create index properties_price_idx on public.properties (purpose, price) where publication_status = 'published';
create index properties_featured_idx on public.properties (is_featured desc, listed_on desc, id) where publication_status = 'published';
create index properties_newest_idx on public.properties (listed_on desc, id) where publication_status = 'published';
create index properties_agent_idx on public.properties (agent_id);

create table public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id text not null references public.properties (id) on delete cascade,
  path text not null check (path like '/%' or path like 'https://%'),
  alt text not null check (char_length(alt) > 0),
  -- 0 is the cover image.
  position smallint not null check (position >= 0),
  credit_source text,
  credit_license text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, position)
);

create table public.amenities (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.property_amenities (
  property_id text not null references public.properties (id) on delete cascade,
  amenity_id bigint not null references public.amenities (id) on delete restrict,
  position smallint not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (property_id, amenity_id)
);
create index property_amenities_amenity_idx on public.property_amenities (amenity_id);

-- ---------------------------------------------------------------------------
-- Prepared for later phases. Nothing writes to these yet.
-- ---------------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  message text check (char_length(message) <= 4000),
  property_id text references public.properties (id) on delete set null,
  source text not null default 'website' check (char_length(source) <= 60),
  status public.lead_status not null default 'new',
  assigned_agent_id uuid references public.agent_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index leads_status_idx on public.leads (status, created_at desc);
create index leads_property_idx on public.leads (property_id);
create index leads_agent_idx on public.leads (assigned_agent_id);

create table public.viewing_requests (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  property_id text not null references public.properties (id) on delete restrict,
  preferred_date date,
  status public.viewing_status not null default 'requested',
  notes text check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index viewing_requests_lead_idx on public.viewing_requests (lead_id);
create index viewing_requests_property_idx on public.viewing_requests (property_id);
create index viewing_requests_status_idx on public.viewing_requests (status, preferred_date);

create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads (id) on delete cascade,
  viewing_request_id uuid references public.viewing_requests (id) on delete cascade,
  channel text not null check (channel in ('telegram', 'email')),
  status public.notification_status not null default 'pending',
  payload jsonb not null default '{}',
  error text,
  attempted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notification_has_subject check (lead_id is not null or viewing_request_id is not null)
);
create index notification_logs_status_idx on public.notification_logs (status, created_at);
create index notification_logs_lead_idx on public.notification_logs (lead_id);
create index notification_logs_viewing_idx on public.notification_logs (viewing_request_id);

do $$
declare t text;
begin
  foreach t in array array['agent_profiles', 'properties', 'property_images', 'amenities',
    'property_amenities', 'leads', 'viewing_requests', 'notification_logs']
  loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Related homes: same purpose, preferring location, then type, then a similar price.
-- security invoker (the default), so Row Level Security applies to the caller.
create function public.related_properties(property_id text, max_results integer default 3)
returns setof public.properties
language sql stable set search_path = '' as $$
  select candidate.*
  from public.properties current
  join public.properties candidate
    on candidate.id <> current.id and candidate.purpose = current.purpose
  where current.id = related_properties.property_id
    and candidate.publication_status = 'published'
    and candidate.availability <> 'unavailable'
  order by
    (case when candidate.location = current.location then 4 else 0 end)
    + (case when candidate.type = current.type then 2 else 0 end)
    + (1 - least(abs(candidate.price - current.price)::numeric / current.price, 1)) desc,
    candidate.id
  limit least(greatest(max_results, 0), 12)
$$;
