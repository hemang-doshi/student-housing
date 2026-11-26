-- Hardening from the Supabase security advisor.
-- Trigger functions are never called directly.
revoke execute on function public.handle_like() from public, anon, authenticated;
revoke execute on function public.handle_demo_like_back() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.enforce_adult() from public, anon, authenticated;
-- Membership helpers are used by RLS policies for signed-in users only.
revoke execute on function public.is_match_member(uuid) from public, anon;
revoke execute on function public.is_conversation_member(uuid) from public, anon;
grant execute on function public.is_match_member(uuid), public.is_conversation_member(uuid) to authenticated;
revoke execute on function private.is_blocked(uuid, uuid) from public, anon;
grant execute on function private.is_blocked(uuid, uuid) to authenticated;
-- Pin search_path.
alter function public.enforce_adult() set search_path = public;
alter function public.safe_uuid(text) set search_path = public;
