-- A project with images always has a cover. The first image added becomes it, and stays it until another is
-- chosen. If the cover is deleted, the image that was added first among the rest takes its place.
--
-- Nothing changes a photo after it is added, so its updated_at is when that was.

create function fill_in_cover() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.projects
  set cover_photo_id = (
    select id from public.photos where project_id = projects.id order by updated_at, id limit 1
  )
  where id = coalesce(new.project_id, old.project_id)
    -- The foreign key also clears a deleted cover, before or after this.
    and (cover_photo_id is null or cover_photo_id = old.id);
  return null;
end $$;
create trigger fill_in_cover after insert or delete on photos for each row execute function fill_in_cover();
revoke execute on function fill_in_cover from public, anon, authenticated;

-- Projects that already have images.
update projects set cover_photo_id = (
  select id from photos where project_id = projects.id order by updated_at, id limit 1
)
where cover_photo_id is null and exists (select from photos where project_id = projects.id);
