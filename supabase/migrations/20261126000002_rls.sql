-- Row Level Security on every table.

alter table public.universities enable row level security;
alter table public.areas enable row level security;
alter table public.profiles enable row level security;
alter table public.preferences enable row level security;
alter table public.lifestyle enable row level security;
alter table public.properties enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.saved_properties enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.verifications enable row level security;
alter table public.verification_codes enable row level security;
alter table public.events enable row level security;
alter table public.app_settings enable row level security;

-- Reference data
create policy "read universities" on public.universities for select to authenticated using (true);
create policy "read areas" on public.areas for select to authenticated using (true);
create policy "read properties" on public.properties for select to authenticated using (true);
create policy "read settings" on public.app_settings for select to authenticated using (true);

-- Profiles: owner reads/updates own row; others go through public_profiles.
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from authenticated, anon;
grant update (first_name, dob, gender, photo_url, university_id, course, study_year, graduation_year, bio, onboarding_completed)
  on public.profiles to authenticated;
revoke all on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;

-- Preferences and lifestyle: owner only.
create policy "own preferences" on public.preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own lifestyle" on public.lifestyle for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Swipes
create policy "own swipes read" on public.swipes for select to authenticated using (swiper_id = auth.uid());
create policy "own swipes insert" on public.swipes for insert to authenticated
  with check (swiper_id = auth.uid() and not public.is_blocked(swiper_id, target_id));

-- Matches, conversations, messages: members only, while nobody has blocked.
create function public.is_match_member(m uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.matches x
    where x.id = m and auth.uid() in (x.user_a, x.user_b) and not public.is_blocked(x.user_a, x.user_b));
$$;
create function public.is_conversation_member(c uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations v where v.id = c and public.is_match_member(v.match_id));
$$;

create policy "member matches" on public.matches for select to authenticated using (public.is_match_member(id));
create policy "member conversations" on public.conversations for select to authenticated using (public.is_conversation_member(id));
create policy "member messages read" on public.messages for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "member messages insert" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));

-- Saved, blocks, reports, events
create policy "own saved" on public.saved_properties for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own blocks read" on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "own blocks insert" on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "own blocks delete" on public.blocks for delete to authenticated using (blocker_id = auth.uid());
create policy "file report" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "log own events" on public.events for insert to authenticated with check (user_id = auth.uid());

-- Verification records: owner reads; only the service role writes.
create policy "own verifications" on public.verifications for select to authenticated using (user_id = auth.uid());
create policy "own codes" on public.verification_codes for select to authenticated using (user_id = auth.uid());
revoke select (code_hash) on public.verification_codes from authenticated;

-- Realtime
alter publication supabase_realtime add table public.messages, public.matches;
