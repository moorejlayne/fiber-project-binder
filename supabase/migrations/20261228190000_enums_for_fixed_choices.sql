-- Turns the fixed choices from checked text into enums, so the generated TypeScript types list the
-- allowed values. Order matters: it is the order the choices sort in.
--
-- To add a choice later: alter type fiber add value 'linen' before 'mixed';
-- A choice cannot be removed without replacing the type.

create type project_type as enum ('weaving', 'spinning', 'dyeing');
create type project_status as enum ('planning', 'inProgress', 'completed');
create type fiber as enum ('cotton', 'tencelBamboo', 'wool', 'silk', 'mixed', 'other');
create type yarn_origin as enum ('default', 'custom');
create type card_section as enum ('brainstormNotes', 'sketches', 'finalNotes', 'finalMockups', 'finalWifs',
  'progressNotes', 'progressImages', 'completedNotes', 'completedImages');
create type card_kind as enum ('note', 'image', 'wif');
create type wif_shed as enum ('rising', 'sinking');
create type wif_drive as enum ('treadled', 'liftplan');
create type yardage_role as enum ('warp', 'weft', 'both');

-- Rules that compare these columns with text are removed first and put back at the end.
drop index library_yarns_catalog_key;
alter table cards drop constraint cards_check, drop constraint cards_check1, drop constraint cards_check2;

alter table projects
  drop constraint projects_type_check, drop constraint projects_status_check, drop constraint projects_fiber_check,
  alter column status drop default,
  alter column type type project_type using type::project_type,
  alter column status type project_status using status::project_status,
  alter column fiber type fiber using fiber::fiber,
  alter column status set default 'planning';

alter table library_yarns
  drop constraint library_yarns_origin_check, drop constraint library_yarns_fiber_check,
  alter column origin type yarn_origin using origin::yarn_origin,
  alter column fiber type fiber using fiber::fiber;

alter table project_yarns
  drop constraint project_yarns_fiber_check,
  alter column fiber type fiber using fiber::fiber;

alter table cards
  drop constraint cards_section_check, drop constraint cards_kind_check,
  alter column section type card_section using section::card_section,
  alter column kind type card_kind using kind::card_kind;

alter table wifs
  drop constraint wifs_shed_check, drop constraint wifs_drive_check,
  alter column shed type wif_shed using shed::wif_shed,
  alter column drive type wif_drive using drive::wif_drive;

alter table final_design_yarns
  drop constraint final_design_yarns_yardage_role_check,
  alter column yardage_role drop default,
  alter column yardage_role type yardage_role using yardage_role::yardage_role,
  alter column yardage_role set default 'warp';

create unique index library_yarns_catalog_key on library_yarns
  (owner_id, lower(trim(brand)), lower(trim(line)), lower(trim(coalesce(nullif(color_number,''), color_name))))
  where origin = 'default';

alter table cards
  add constraint cards_wif_has_file check ((kind = 'wif') = (wif_id is not null)),
  add constraint cards_photo_only_on_image check (kind = 'image' or photo_id is null),  -- an image card may await its upload
  add constraint cards_kind_fits_section check (section = 'sketches'
    or (kind = 'note'  and section in ('brainstormNotes','finalNotes','progressNotes','completedNotes'))
    or (kind = 'image' and section in ('finalMockups','progressImages','completedImages'))
    or (kind = 'wif'   and section = 'finalWifs'));

-- The library functions treated a blank fiber as "none". An enum has no blank, so none is always null.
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
  elsif original.origin = 'custom' then
    update public.project_yarns set library_yarn_id = null where library_yarn_id = yarn_id;
  end if;
  return target;
end $$;

create or replace function import_library_yarns(added jsonb, updated jsonb, removed uuid[])
returns void language plpgsql set search_path = '' as $$
declare item jsonb; original public.library_yarns; edited public.library_yarns;
begin
  insert into public.library_yarns (origin, brand, line, color_name, color_number, hex, fiber, size, source_url, notes)
  select 'default', coalesce(added_yarn.brand, ''), coalesce(added_yarn.line, ''), coalesce(added_yarn.color_name, ''), coalesce(added_yarn.color_number, ''),
    added_yarn.hex, added_yarn.fiber, coalesce(added_yarn.size, ''), added_yarn.source_url, added_yarn.notes
  from jsonb_populate_recordset(null::public.library_yarns, added) added_yarn;

  for item in select * from jsonb_array_elements(updated) loop
    select * into original from public.library_yarns where id = (item->>'id')::uuid and origin = 'default' for update;
    if not found then raise exception 'catalog yarn % not found', item->>'id'; end if;
    edited := jsonb_populate_record(original, item);
    update public.library_yarns set brand = edited.brand, line = edited.line, color_name = edited.color_name,
      color_number = edited.color_number, hex = edited.hex, fiber = edited.fiber, size = edited.size,
      source_url = edited.source_url, notes = edited.notes, hidden_at = null
    where id = original.id;
    perform public.sync_project_yarns(original.id, original.id);
  end loop;

  update public.library_yarns set hidden_at = now()
  where id = any (removed) and origin = 'default' and hidden_at is null;
end $$;
