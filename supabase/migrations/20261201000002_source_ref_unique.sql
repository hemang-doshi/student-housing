-- ON CONFLICT (source, source_ref) can't use a partial index; a plain unique index still allows many NULL refs.
drop index if exists public.properties_source_ref_key;
create unique index properties_source_ref_key on public.properties (source, source_ref);
