-- Public bucket for neighbourhood photos (Wikimedia Commons, credited per photo in areas.photo_credit).
insert into storage.buckets (id, name, public) values ('area-photos', 'area-photos', true) on conflict (id) do nothing;
