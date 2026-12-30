-- A WIF file can be chosen as a project's cover, in place of a photo.
--
-- cover_wif_id holds only a choice. A project with neither cover shows its first WIF, and the first image
-- added to it still becomes the cover.

alter table projects
  add column cover_wif_id uuid references wifs (id) on delete set null,
  add constraint projects_one_cover check (num_nonnulls(cover_photo_id, cover_wif_id) <= 1);
create index on projects (cover_wif_id);

create or replace function fill_in_cover() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.projects
  set cover_wif_id = null, cover_photo_id = (
    select id from public.photos where project_id = projects.id order by updated_at, id limit 1
  )
  where id = coalesce(new.project_id, old.project_id)
    -- The foreign keys also clear a deleted cover, before or after this.
    and (cover_photo_id is null or cover_photo_id = old.id)
    and (cover_wif_id is null or cover_wif_id = old.id);
  return null;
end $$;
create trigger fill_in_cover after delete on wifs for each row execute function fill_in_cover();
