-- Saving an edited custom yarn as a new one leaves the original as it was, so projects using the original now
-- stay linked to it. Before, they lost the link unless they were updated to the new yarn.
create or replace function save_library_yarn(yarn_id uuid, fields jsonb, new_id uuid, save_as_new boolean, propagate boolean)
returns uuid language plpgsql set search_path = '' as $$
declare
  original public.library_yarns; edited public.library_yarns; target uuid := yarn_id;
begin
  select * into original from public.library_yarns where id = yarn_id and hidden_at is null for update;
  if not found then raise exception 'library yarn % not found', yarn_id; end if;
  edited := jsonb_populate_record(original, fields);
  if original.origin = 'default' or save_as_new then
    target := new_id;
    insert into public.library_yarns (id, origin, brand, line, color_name, color_number, hex, fiber, size, notes)
    values (new_id, 'custom', edited.brand, edited.line, edited.color_name, edited.color_number, edited.hex, edited.fiber, edited.size, edited.notes)
    on conflict (id) do nothing;
  else
    update public.library_yarns set brand = edited.brand, line = edited.line, color_name = edited.color_name,
      color_number = edited.color_number, hex = edited.hex, fiber = edited.fiber, size = edited.size, notes = edited.notes
    where id = yarn_id;
  end if;
  if propagate then
    perform public.sync_project_yarns(yarn_id, target);
  elsif target = yarn_id then
    update public.project_yarns set library_yarn_id = null where library_yarn_id = yarn_id;
  end if;
  return target;
end $$;

-- A project has at most one copy of a library yarn, so an edit to it shows everywhere in the project.
create unique index project_yarns_library_key on project_yarns (project_id, library_yarn_id)
  where library_yarn_id is not null;

-- Adds a yarn to a project's Yarn Options, and returns its id. Give a library yarn, whose values are copied, or
-- the fields of a custom color. A library yarn that the project already has is used again. new_id comes from
-- the app, so a retried call cannot add a second copy.
create function add_yarn_option(new_id uuid, to_project_id uuid, option_sort_key text,
  from_library_yarn_id uuid default null, custom_fields jsonb default null)
returns uuid language plpgsql set search_path = '' as $$
declare chosen_id uuid := new_id;
begin
  if from_library_yarn_id is null then
    insert into public.project_yarns (id, project_id, brand, line, color_name, color_number, hex, fiber, size)
    select new_id, to_project_id, coalesce(custom.brand, ''), coalesce(custom.line, ''), coalesce(custom.color_name, ''),
      coalesce(custom.color_number, ''), custom.hex, custom.fiber, coalesce(custom.size, '')
    from jsonb_populate_record(null::public.project_yarns, custom_fields) custom
    on conflict (id) do nothing;
  else
    insert into public.project_yarns (id, project_id, library_yarn_id, brand, line, color_name, color_number, hex, fiber, size)
    select new_id, to_project_id, library_yarn.id, library_yarn.brand, library_yarn.line, library_yarn.color_name,
      library_yarn.color_number, library_yarn.hex, library_yarn.fiber, library_yarn.size
    from public.library_yarns library_yarn
    where library_yarn.id = from_library_yarn_id and library_yarn.hidden_at is null
    on conflict (project_id, library_yarn_id) where library_yarn_id is not null do nothing;

    select id into chosen_id from public.project_yarns
    where project_id = to_project_id and library_yarn_id = from_library_yarn_id;
    if not found then raise exception 'library yarn % not found', from_library_yarn_id; end if;
  end if;
  insert into public.yarn_options (project_yarn_id, sort_key) values (chosen_id, option_sort_key)
  on conflict (project_yarn_id) do nothing;
  return chosen_id;
end $$;
revoke execute on function add_yarn_option from public, anon, authenticated;
grant execute on function add_yarn_option to authenticated;

-- A project yarn that is in no list any more could not be seen, but would still count as using its library yarn.
create function delete_unlisted_yarn() returns trigger language plpgsql set search_path = '' as $$
begin
  delete from public.project_yarns project_yarn where project_yarn.id = old.project_yarn_id
    and not exists (select from public.yarn_options where project_yarn_id = project_yarn.id)
    and not exists (select from public.palette_swatches where project_yarn_id = project_yarn.id);
  return null;
end $$;
revoke execute on function delete_unlisted_yarn from public, anon, authenticated;
create trigger delete_unlisted after delete on yarn_options
  for each row execute function delete_unlisted_yarn();
create trigger delete_unlisted after delete on palette_swatches
  for each row execute function delete_unlisted_yarn();
