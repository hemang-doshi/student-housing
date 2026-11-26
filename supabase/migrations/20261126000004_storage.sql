insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('property-photos', 'property-photos', true),
  ('chat-images', 'chat-images', false),
  ('id-checks', 'id-checks', false)
on conflict (id) do nothing;

-- avatars: public bucket (shown on every profile card); owners write under <uid>/
create policy "avatars write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- chat-images: conversation members only, path <conversationId>/...
create function public.safe_uuid(t text) returns uuid language plpgsql immutable as $$
begin return t::uuid; exception when others then return null; end $$;
create policy "chat images read" on storage.objects for select to authenticated
  using (bucket_id = 'chat-images' and public.is_conversation_member(public.safe_uuid((storage.foldername(name))[1])));
create policy "chat images write" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-images' and public.is_conversation_member(public.safe_uuid((storage.foldername(name))[1])));

-- id-checks: owner uploads under <uid>/; nobody but the service role reads.
create policy "id checks upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'id-checks' and (storage.foldername(name))[1] = auth.uid()::text);
-- owners may delete their own uploads (client-side cleanup when a check can't run); still no read
create policy "id checks delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'id-checks' and (storage.foldername(name))[1] = auth.uid()::text);
