-- Private storage for photos, and a list of the files that nothing uses anymore.
--
-- Deleting a file with SQL would leave it in storage for good, so the database only lists it. The app then
-- deletes it, and takes it off the list once that worked.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg']);  -- 10 MB; the app makes them far smaller

-- Each account has a folder named after its id, and reaches only the files in there.
create policy photos_select on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- storage_path is the photo as it is shown when opened. No photo exists yet, so this needs no default.
alter table photos add column thumbnail_path text not null unique;

-- An image card always has a photo. It could go without while uploading, but cards are now added after that.
alter table cards
  drop constraint cards_photo_only_on_image,
  add constraint cards_image_has_photo check ((kind = 'image') = (photo_id is not null));

create table unused_files (
  path text primary key,
  -- Not a foreign key: deleting an account lists its files here while the account is already gone.
  owner_id uuid not null default auth.uid(),
  -- The app lists files before it uploads them, so that an upload that stops halfway leaves nothing
  -- behind. The day keeps them from being removed while they are still being uploaded.
  remove_after timestamptz not null default now() + interval '1 day'
);
alter table unused_files enable row level security;
create policy owner_only on unused_files for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create index on unused_files (owner_id);
grant select, insert, update, delete on unused_files to authenticated;

create function list_unused_files() returns trigger language plpgsql set search_path = '' as $$
begin
  insert into public.unused_files (path, owner_id, remove_after)
  values (old.storage_path, old.owner_id, now()), (old.thumbnail_path, old.owner_id, now())
  on conflict (path) do update set remove_after = excluded.remove_after;
  return null;
end $$;
-- Also runs when a photo goes because its project was deleted.
create trigger list_files after delete on photos for each row execute function list_unused_files();

create function unlist_used_files() returns trigger language plpgsql set search_path = '' as $$
begin
  delete from public.unused_files where path in (new.storage_path, new.thumbnail_path);
  return null;
end $$;
create trigger unlist_files after insert on photos for each row execute function unlist_used_files();

-- Adds a photo and the card that shows it. Both land, or neither, so no photo is left without a card.
create function add_image_card(card_id uuid, photo_id uuid, project_id uuid, section card_section,
  sort_key text, storage_path text, thumbnail_path text, width int, height int)
returns void language sql set search_path = '' as $$
  insert into public.photos (id, project_id, storage_path, thumbnail_path, width, height)
  values (photo_id, project_id, storage_path, thumbnail_path, width, height);
  insert into public.cards (id, project_id, section, kind, photo_id, sort_key)
  values (card_id, project_id, section, 'image', photo_id, sort_key);
$$;

revoke execute on function list_unused_files, unlist_used_files, add_image_card from public, anon, authenticated;
grant execute on function add_image_card to authenticated;
