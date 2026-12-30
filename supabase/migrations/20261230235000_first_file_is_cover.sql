-- Images and WIF files follow the same rules as covers. The first one added to a project becomes its cover,
-- and stays it until another is chosen. If the cover is deleted, the one that was added first among the rest
-- takes its place.
--
-- Nothing changes a photo or a WIF after it is added, so its updated_at is when that was.

create or replace function fill_in_cover() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.projects
  set (cover_photo_id, cover_wif_id) = (
    select photo_id, wif_id from (
      select id as photo_id, null::uuid as wif_id, updated_at from public.photos where project_id = projects.id
      union all
      select null, id, updated_at from public.wifs where project_id = projects.id
    ) as files
    order by updated_at, photo_id, wif_id limit 1
  )
  where id = coalesce(new.project_id, old.project_id)
    -- The foreign keys also clear a deleted cover, before or after this.
    and (cover_photo_id is null or cover_photo_id = old.id)
    and (cover_wif_id is null or cover_wif_id = old.id);
  return null;
end $$;
drop trigger fill_in_cover on wifs;
create trigger fill_in_cover after insert or delete on wifs for each row execute function fill_in_cover();

-- Projects with WIF files only, which had no cover until now.
update projects set cover_wif_id = (
  select id from wifs where project_id = projects.id order by updated_at, id limit 1
)
where cover_photo_id is null and cover_wif_id is null;
