-- Makes a project's copy of a library yarn, or a yarn from the fields of a custom color, and returns its id. A
-- library yarn that the project already has is used again. The caller puts it in a list.
create function choose_project_yarn(new_id uuid, to_project_id uuid, from_library_yarn_id uuid, custom_fields jsonb)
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
  return chosen_id;
end $$;

-- As before, with the part above taken out.
create or replace function add_yarn_option(new_id uuid, to_project_id uuid, option_sort_key text,
  from_library_yarn_id uuid default null, custom_fields jsonb default null)
returns uuid language plpgsql set search_path = '' as $$
declare
  chosen_id uuid := public.choose_project_yarn(new_id, to_project_id, from_library_yarn_id, custom_fields);
begin
  insert into public.yarn_options (project_yarn_id, sort_key) values (chosen_id, option_sort_key)
  on conflict (project_yarn_id) do nothing;
  return chosen_id;
end $$;

-- Adds a color to a palette, from a library yarn or a custom color, and returns the id of the project's yarn.
create function add_palette_swatch(new_id uuid, to_palette_id uuid, swatch_sort_key text,
  from_library_yarn_id uuid default null, custom_fields jsonb default null)
returns uuid language plpgsql set search_path = '' as $$
declare
  palette_project_id uuid;
  chosen_id uuid;
begin
  select project_id into palette_project_id from public.palettes where id = to_palette_id;
  if not found then raise exception 'palette % not found', to_palette_id; end if;
  chosen_id := public.choose_project_yarn(new_id, palette_project_id, from_library_yarn_id, custom_fields);
  insert into public.palette_swatches (palette_id, project_yarn_id, sort_key)
  values (to_palette_id, chosen_id, swatch_sort_key)
  on conflict (palette_id, project_yarn_id) do nothing;
  return chosen_id;
end $$;

revoke execute on function choose_project_yarn, add_palette_swatch from public, anon, authenticated;
grant execute on function choose_project_yarn, add_palette_swatch to authenticated;
