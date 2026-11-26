-- New auth user → empty profile row.
create function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mutual like → exactly one match + one conversation.
create function public.handle_like() returns trigger
  language plpgsql security definer set search_path = public as $$
declare
  m uuid;
begin
  if new.direction <> 'like' then return new; end if;
  if exists (select 1 from public.swipes s
             where s.swiper_id = new.target_id and s.target_id = new.swiper_id and s.direction = 'like') then
    insert into public.matches (user_a, user_b)
      values (least(new.swiper_id, new.target_id), greatest(new.swiper_id, new.target_id))
      on conflict (user_a, user_b) do nothing
      returning id into m;
    if m is not null then
      insert into public.conversations (match_id) values (m) on conflict do nothing;
    end if;
  end if;
  return new;
end $$;

-- Dev only: demo profiles flagged auto_like_back like you back at once (the app delays the modal).
create function public.handle_demo_like_back() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if new.direction = 'like'
     and (select demo_mode from public.app_settings where id)
     and exists (select 1 from public.profiles p where p.id = new.target_id and p.is_demo and p.auto_like_back) then
    insert into public.swipes (swiper_id, target_id, direction)
      values (new.target_id, new.swiper_id, 'like')
      on conflict (swiper_id, target_id) do nothing;
  end if;
  return new;
end $$;

create trigger a_swipes_like after insert on public.swipes
  for each row execute function public.handle_like();
create trigger b_swipes_demo_like_back after insert on public.swipes
  for each row execute function public.handle_demo_like_back();
