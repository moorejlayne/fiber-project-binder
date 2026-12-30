-- Copies a project's yarn to the custom yarns of the library, and links the project's yarn to the copy. The
-- fields come from the app, because an edit may not be saved yet. new_id does too, so a retried call cannot
-- add a second copy.
create function add_project_yarn_to_library(from_project_yarn_id uuid, new_id uuid, fields jsonb)
returns void language plpgsql set search_path = '' as $$
begin
  insert into public.library_yarns (id, origin, brand, line, color_name, color_number, hex, fiber, size)
  select new_id, 'custom', coalesce(copied.brand, ''), coalesce(copied.line, ''), copied.color_name,
    coalesce(copied.color_number, ''), copied.hex, copied.fiber, coalesce(copied.size, '')
  from jsonb_populate_record(null::public.library_yarns, fields) copied
  on conflict (id) do nothing;

  update public.project_yarns set library_yarn_id = new_id where id = from_project_yarn_id;
  if not found then raise exception 'project yarn % not found', from_project_yarn_id; end if;
end $$;
revoke execute on function add_project_yarn_to_library from public, anon, authenticated;
grant execute on function add_project_yarn_to_library to authenticated;
