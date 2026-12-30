alter table final_design_yarns
  add constraint final_design_yarns_ends_check check (ends > 0),
  add constraint final_design_yarns_picks_check check (picks > 0);

-- Adds a yarn to a project's Final Design, and to its Yarn Options, where every yarn of the Final Design also
-- is. Takes a library yarn or a custom color, as add_yarn_option does.
create function add_final_design_yarn(new_id uuid, to_project_id uuid, option_sort_key text, final_sort_key text,
  from_library_yarn_id uuid default null, custom_fields jsonb default null)
returns uuid language plpgsql set search_path = '' as $$
declare
  chosen_id uuid := public.add_yarn_option(new_id, to_project_id, option_sort_key, from_library_yarn_id, custom_fields);
begin
  insert into public.final_design_yarns (project_yarn_id, sort_key) values (chosen_id, final_sort_key)
  on conflict (project_yarn_id) do nothing;
  return chosen_id;
end $$;
revoke execute on function add_final_design_yarn from public, anon, authenticated;
grant execute on function add_final_design_yarn to authenticated;
