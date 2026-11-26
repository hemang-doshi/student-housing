-- Homie core schema (student MVP, Bengaluru). Country-aware from day one.

create type public.gender_t as enum ('male', 'female', 'non_binary', 'prefer_not');

create table public.universities (
  id text primary key,
  name text not null,
  city text not null,
  country text not null default 'IN',
  email_domains text[] not null default '{}',
  near_areas text[] not null default '{}'
);

create table public.areas (
  id text primary key,
  name text not null,
  city text not null,
  country text not null default 'IN',
  neighbors text[] not null default '{}'
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text,
  dob date,
  gender public.gender_t,
  photo_url text,
  university_id text references public.universities,
  course text,
  study_year int check (study_year between 1 and 8),
  graduation_year int check (graduation_year between 2000 and 2100),
  bio text check (char_length(bio) <= 500),
  country text not null default 'IN',
  city text not null default 'bengaluru',
  onboarding_completed boolean not null default false,
  university_verified boolean not null default false,
  identity_verified boolean not null default false,
  phone_verified boolean not null default false,
  is_demo boolean not null default false,
  auto_like_back boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.preferences (
  user_id uuid primary key references public.profiles on delete cascade,
  looking_for text[] not null default '{}',
  areas text[] not null default '{}',
  near_university boolean not null default false,
  budget_min int check (budget_min >= 0),
  budget_max int,
  currency text not null default 'INR',
  move_in date,
  duration_months int check (duration_months in (3, 6, 9, 12)),
  accommodation_types text[] not null default '{}',
  flatmate_gender text not null default 'any' check (flatmate_gender in ('any', 'same')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (budget_max is null or budget_min is null or budget_max >= budget_min)
);

create table public.lifestyle (
  user_id uuid primary key references public.profiles on delete cascade,
  cleanliness int check (cleanliness between 1 and 5),
  sleep text check (sleep in ('early', 'normal', 'night')),
  noise text check (noise in ('quiet', 'moderate', 'social')),
  social text check (social in ('private', 'balanced', 'very_social')),
  guests text check (guests in ('never', 'sometimes', 'often')),
  smoking text check (smoking in ('non', 'occasional', 'smoker')),
  food text check (food in ('veg', 'non_veg', 'vegan', 'no_pref')),
  pets text check (pets in ('love', 'okay', 'no')),
  study text check (study in ('quiet', 'normal', 'dont_mind')),
  personality text check (personality in ('quiet_space', 'hang_out', 'balance')),
  deal_breakers jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  listing_kind text not null check (listing_kind in ('whole', 'room', 'pg_bed')),
  property_type text not null check (property_type in ('private_room','shared_room','studio','1bhk','2bhk','3bhk','4bhk_plus','pg')),
  area_id text not null references public.areas,
  approx_lat double precision,
  approx_lng double precision,
  rent int not null check (rent > 0),
  deposit int,
  bedrooms int not null default 1 check (bedrooms >= 0),
  bathrooms int not null default 1 check (bathrooms >= 0),
  furnished boolean not null default false,
  amenities text[] not null default '{}',
  house_rules jsonb not null default '{"smoking": false, "pets": false, "guests": true}',
  available_from date not null,
  min_lease_months int,
  photos text[] not null default '{}',
  verified boolean not null default false,
  country text not null default 'IN',
  city text not null default 'bengaluru',
  currency text not null default 'INR',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.properties (city, area_id);

create table public.swipes (
  swiper_id uuid not null references public.profiles on delete cascade,
  target_id uuid not null references public.profiles on delete cascade,
  direction text not null check (direction in ('like', 'pass')),
  created_at timestamptz not null default now(),
  primary key (swiper_id, target_id),
  check (swiper_id <> target_id)
);
create index on public.swipes (target_id);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles on delete cascade,
  user_b uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index on public.matches (user_b);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references public.matches on delete cascade,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('text', 'image', 'property')),
  body text check (char_length(body) <= 4000),
  image_path text,
  property_id uuid references public.properties on delete set null,
  created_at timestamptz not null default now(),
  check ((kind = 'text' and body is not null) or (kind = 'image' and image_path is not null) or (kind = 'property' and property_id is not null))
);
create index on public.messages (conversation_id, created_at);

create table public.saved_properties (
  user_id uuid not null references public.profiles on delete cascade,
  property_id uuid not null references public.properties on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table public.blocks (
  blocker_id uuid not null references public.profiles on delete cascade,
  blocked_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index on public.blocks (blocked_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles on delete cascade,
  reported_id uuid not null references public.profiles on delete cascade,
  reason text not null check (reason in ('fake_profile', 'harassment', 'scam', 'inappropriate_photos', 'other')),
  details text check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'closed')),
  created_at timestamptz not null default now()
);

create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('university', 'identity', 'phone')),
  status text not null check (status in ('pending', 'passed', 'failed', 'manual_review')),
  provider text not null,
  provider_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.verification_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  created_at timestamptz not null default now()
);

create table public.events (
  id bigserial primary key,
  user_id uuid references public.profiles on delete set null,
  type text not null,
  target_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.events (user_id, created_at);
create index on public.events (type, created_at);

create table public.app_settings (
  id boolean primary key default true check (id),
  demo_mode boolean not null default true
);
insert into public.app_settings (id, demo_mode) values (true, true);

-- Age gate: 18+ (DPDP parental-consent rules are out of scope for this iteration).
create function public.enforce_adult() returns trigger language plpgsql as $$
begin
  if new.dob is not null and new.dob > (current_date - interval '18 years') then
    raise exception 'must be 18 or older' using errcode = 'check_violation';
  end if;
  if new.onboarding_completed and new.dob is null then
    raise exception 'date of birth required' using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_adult before insert or update on public.profiles
  for each row execute function public.enforce_adult();

-- Public view of a profile: no dob, email or phone; age instead.
-- Helpers live in a schema PostgREST does not expose, so they can't be called as RPCs
-- (is_blocked(a, b) would otherwise reveal whether any two users blocked each other).
create schema if not exists private;
grant usage on schema private to authenticated;

create function private.is_blocked(a uuid, b uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

create view public.public_profiles with (security_barrier = true) as
  select p.id, p.first_name, date_part('year', age(p.dob))::int as age, p.gender, p.photo_url,
         p.university_id, u.name as university_name, p.course, p.study_year, p.graduation_year, p.bio,
         p.university_verified, p.identity_verified, p.phone_verified, p.is_demo, p.onboarding_completed
  from public.profiles p
  left join public.universities u on u.id = p.university_id
  where auth.uid() is not null
    and not private.is_blocked(auth.uid(), p.id)
    and (not p.is_demo or (select demo_mode from public.app_settings where id));
