-- Listings v2: real-data ingestion (staging → properties), India-specific listing fields, per-bed units,
-- area coordinates and photos.

-- Areas carry a centroid so listings can be assigned to the nearest locality, plus a neighbourhood photo.
alter table public.areas
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists photo_url text,
  add column if not exists photo_credit jsonb;

-- Where a listing came from, and how much of it is confirmed.
alter table public.properties
  add column if not exists source text not null default 'manual'
    check (source in ('manual', 'osm', 'csv', 'owner_form', 'demo')),
  add column if not exists source_ref text,
  add column if not exists source_attribution text,
  add column if not exists status text not null default 'live'
    check (status in ('draft', 'pending', 'live', 'paused', 'expired')),
  add column if not exists address text,
  add column if not exists operator text,
  add column if not exists owner_type text not null default 'unknown'
    check (owner_type in ('owner', 'manager', 'operator', 'broker', 'unknown')),
  add column if not exists gender_policy text not null default 'any'
    check (gender_policy in ('any', 'women', 'men')),
  add column if not exists food text check (food in ('none', 'veg', 'non_veg', 'both')),
  add column if not exists meals_per_day int check (meals_per_day between 0 and 4),
  add column if not exists curfew time,
  add column if not exists deposit_months numeric(4, 1),
  add column if not exists lock_in_months int,
  add column if not exists notice_days int,
  add column if not exists electricity text check (electricity in ('included', 'separate')),
  add column if not exists maintenance int,
  add column if not exists brokerage int,
  -- Honesty flags: estimated numbers and unconfirmed details are labelled in the app.
  add column if not exists rent_is_estimate boolean not null default false,
  add column if not exists details_unconfirmed boolean not null default false,
  add column if not exists photo_credits jsonb not null default '[]',
  add column if not exists availability_confirmed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists properties_source_ref_key on public.properties (source, source_ref) where source_ref is not null;
create index if not exists properties_status_idx on public.properties (status);

-- Bed / room types inside a listing (a PG sells single, double and triple sharing at different prices).
create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties on delete cascade,
  kind text not null check (kind in ('single', 'double', 'triple', 'quad', 'dorm', 'room', 'whole')),
  ac boolean not null default false,
  rent int not null check (rent > 0),
  deposit int,
  beds_available int,
  created_at timestamptz not null default now(),
  unique (property_id, kind, ac)
);
create index if not exists units_property_idx on public.units (property_id);
alter table public.units enable row level security;
create policy "read units" on public.units for select to authenticated using (true);

-- Staging: every raw record from every source lands here first, then the processor normalises it.
create table if not exists public.listing_submissions (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('osm', 'csv', 'owner_form', 'manual')),
  source_ref text not null,
  payload jsonb not null,
  status text not null default 'new' check (status in ('new', 'imported', 'rejected', 'duplicate', 'error')),
  reason text,
  property_id uuid references public.properties on delete set null,
  submitted_by uuid references auth.users on delete set null,
  fetched_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (source, source_ref)
);
alter table public.listing_submissions enable row level security;
-- No client policies: only the service role (ingestion scripts / ops) reads or writes staging.
revoke all on public.listing_submissions from anon, authenticated;

-- Clients only ever see live listings.
drop policy if exists "read properties" on public.properties;
create policy "read live properties" on public.properties for select to authenticated using (status = 'live');
