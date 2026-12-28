-- Projects, cards, WIF files, photos and yarns, each visible only to its owner.
--
-- Every id is a uuid that the app can create itself, in the browser, before it reaches the database.
-- In a studio with no signal, a new project and its first notes can then refer to each other while they
-- wait on the device to be sent.
--
-- Blank text is stored as '', never null, so there is one kind of blank. Null in other columns means
-- "not entered" or "does not apply", because 0 would be a real value.
--
-- Fixed choices are stored as camelCase codes; the app decides how to display them.
--
-- sort_key is a fractional-index string; COLLATE "C" makes Postgres order it the way JavaScript does.

create table library_yarns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  origin text not null check (origin in ('default','custom')),
  brand text not null default '', line text not null default '',
  color_name text not null default '', color_number text not null default '',
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  fiber text check (fiber in ('cotton','tencelBamboo','wool','silk','mixed','other')),
  size text not null default '', source_url text, notes text,
  hidden_at timestamptz,            -- set = deleted from the catalog; imports offer it under "Previously deleted"
  updated_at timestamptz not null default now()
);
-- Same matching key as the mockup's import diff
create unique index library_yarns_catalog_key on library_yarns
  (owner_id, lower(trim(brand)), lower(trim(line)), lower(trim(coalesce(nullif(color_number,''), color_name))))
  where origin = 'default';

create table projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('weaving','spinning','dyeing')),
  status text not null default 'planning' check (status in ('planning','inProgress','completed')),
  title text not null default '', summary text not null default '', description text not null default '',
  project_date date,
  fiber text check (fiber in ('cotton','tencelBamboo','wool','silk','mixed','other')),
  favorite boolean not null default false,
  sort_key text collate "C" not null,
  cover_photo_id uuid,              -- optional; the app falls back to the first image, then first WIF
  pdf_export_layouts jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table weaving_details (
  project_id uuid primary key references projects (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  shafts int check (shafts > 0),    -- null for weaving without shafts, such as inkle, tablet or tapestry
  tablet_count int check (tablet_count > 0), holes_per_tablet int check (holes_per_tablet > 0),
  structure text not null default '',
  total_ends numeric, picks_per_project numeric, project_count numeric,
  sett_epi numeric, ppi numeric, loom_waste_in numeric, take_up_pct numeric,
  shrinkage_pct numeric, fringe_per_project_in numeric, sampling_in numeric,
  wet_finishing text not null default '',
  pre_length_in numeric, pre_width_in numeric, post_length_in numeric, post_width_in numeric,
  updated_at timestamptz not null default now()
);

create table photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  storage_path text not null unique,  -- where the image file is in Supabase Storage; this row only describes it
  width int, height int,
  updated_at timestamptz not null default now()
);
alter table projects add foreign key (cover_photo_id) references photos (id) on delete set null;

create table wifs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  filename text not null, wif_text text not null,              -- the untouched file; parsed when opened
  shafts int, treadles int, ends int, picks int,
  shed text check (shed in ('rising','sinking')),              -- null = file does not say
  drive text check (drive in ('treadled','liftplan')),
  updated_at timestamptz not null default now()
);

create table cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  section text not null check (section in ('brainstormNotes','sketches','finalNotes','finalMockups',
    'finalWifs','progressNotes','progressImages','completedNotes','completedImages')),
  kind text not null check (kind in ('note','image','wif')),
  body text not null default '',                               -- note text or image caption
  photo_id uuid references photos (id) on delete cascade,
  wif_id uuid references wifs (id) on delete cascade,
  sort_key text collate "C" not null,
  updated_at timestamptz not null default now(),
  check ((kind = 'wif') = (wif_id is not null)),
  check (kind = 'image' or photo_id is null),                  -- an image card may await its upload
  check (section = 'sketches'
    or (kind = 'note'  and section in ('brainstormNotes','finalNotes','progressNotes','completedNotes'))
    or (kind = 'image' and section in ('finalMockups','progressImages','completedImages'))
    or (kind = 'wif'   and section = 'finalWifs'))
);

create table project_yarns (                                    -- the shared "yarn instance"
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  library_yarn_id uuid references library_yarns (id) on delete set null,  -- null = custom / detached; "Revert" copies from this row
  brand text not null default '', line text not null default '',
  color_name text not null default '', color_number text not null default '',
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  fiber text check (fiber in ('cotton','tencelBamboo','wool','silk','mixed','other')),
  size text not null default '',
  in_stash boolean not null default false,
  updated_at timestamptz not null default now()
);

create table yarn_options (
  project_yarn_id uuid primary key references project_yarns (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sort_key text collate "C" not null
);
create table final_design_yarns (
  -- pointing at yarn_options enforces "in Final Design means also in Yarn Options"
  project_yarn_id uuid primary key references project_yarns (id) on delete cascade
    references yarn_options (project_yarn_id) on delete no action,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  yardage_role text not null default 'warp' check (yardage_role in ('warp','weft','both')),
  ends numeric, picks numeric,
  sort_key text collate "C" not null
);
create table palettes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  name text not null default '', sort_key text collate "C" not null
);
create table palette_swatches (
  palette_id uuid references palettes (id) on delete cascade,
  project_yarn_id uuid references project_yarns (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sort_key text collate "C" not null,
  primary key (palette_id, project_yarn_id)
);

do $$ declare table_name text; begin
  foreach table_name in array array['library_yarns','projects','weaving_details','photos','wifs','cards',
    'project_yarns','yarn_options','final_design_yarns','palettes','palette_swatches'] loop
    execute format('alter table %I enable row level security', table_name);
    execute format('create policy owner_only on %I for all to authenticated
      using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', table_name);
    execute format('create index on %I (owner_id)', table_name);
  end loop;
  foreach table_name in array array['photos','wifs','cards','project_yarns','palettes'] loop
    execute format('create index on %I (project_id)', table_name);
  end loop;
end $$;
create index on project_yarns (library_yarn_id);
create index on palette_swatches (project_yarn_id);
create index on cards (photo_id);
create index on cards (wif_id);
create index on projects (cover_photo_id);

-- ---------------------------------------------------------------------------
-- Library behavior. All functions run as the caller, so row level security applies.
-- ---------------------------------------------------------------------------

create function touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

do $$ declare table_name text; begin
  foreach table_name in array array['library_yarns','projects','weaving_details','photos','wifs','cards','project_yarns'] loop
    execute format('create trigger touch before update on %I for each row execute function touch_updated_at()', table_name);
  end loop;
end $$;

-- Hiding a catalog yarn detaches project yarns, as deleting a custom yarn does through its foreign key.
create function detach_hidden_yarn() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.project_yarns set library_yarn_id = null where library_yarn_id = new.id;
  return null;
end $$;
create trigger detach_on_hide after update of hidden_at on library_yarns
  for each row when (old.hidden_at is null and new.hidden_at is not null) execute function detach_hidden_yarn();

-- Points project yarns that use from_id at to_id, and copies to_id's values onto them.
create function sync_project_yarns(from_id uuid, to_id uuid) returns void
language sql set search_path = '' as $$
  update public.project_yarns project_yarn set library_yarn_id = library_yarn.id, brand = library_yarn.brand, line = library_yarn.line,
    color_name = library_yarn.color_name, color_number = library_yarn.color_number, hex = library_yarn.hex, fiber = library_yarn.fiber, size = library_yarn.size
  from public.library_yarns library_yarn where library_yarn.id = to_id and project_yarn.library_yarn_id = from_id;
$$;

-- Saves the library edit modal. Returns the id of the yarn that now holds the edit.
--   Default yarn: never changed; always creates a custom yarn. Not propagating leaves projects alone.
--   Custom yarn:  edited in place or saved as new. Not propagating detaches the projects using it.
-- new_id comes from the client, so a retried call cannot create a second copy.
create function save_library_yarn(yarn_id uuid, fields jsonb, new_id uuid, save_as_new boolean, propagate boolean)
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
    values (new_id, 'custom', edited.brand, edited.line, edited.color_name, edited.color_number, edited.hex, nullif(edited.fiber, ''), edited.size, edited.notes)
    on conflict (id) do nothing;
  else
    update public.library_yarns set brand = edited.brand, line = edited.line, color_name = edited.color_name,
      color_number = edited.color_number, hex = edited.hex, fiber = nullif(edited.fiber, ''), size = edited.size, notes = edited.notes
    where id = yarn_id;
  end if;
  if propagate then
    perform public.sync_project_yarns(yarn_id, target);
  elsif original.origin = 'custom' then
    update public.project_yarns set library_yarn_id = null where library_yarn_id = yarn_id;
  end if;
  return target;
end $$;

-- Applies the choices from the import review screen. All of it lands, or none of it.
--   added:   new colors.
--   updated: accepted "Modified" and "Previously deleted" colors, each with its existing id.
--   removed: accepted "Removed" colors; these are hidden, so a later import can offer them again.
create function import_library_yarns(added jsonb, updated jsonb, removed uuid[])
returns void language plpgsql set search_path = '' as $$
declare item jsonb; original public.library_yarns; edited public.library_yarns;
begin
  insert into public.library_yarns (origin, brand, line, color_name, color_number, hex, fiber, size, source_url, notes)
  select 'default', coalesce(added_yarn.brand, ''), coalesce(added_yarn.line, ''), coalesce(added_yarn.color_name, ''), coalesce(added_yarn.color_number, ''),
    added_yarn.hex, nullif(added_yarn.fiber, ''), coalesce(added_yarn.size, ''), added_yarn.source_url, added_yarn.notes
  from jsonb_populate_recordset(null::public.library_yarns, added) added_yarn;

  for item in select * from jsonb_array_elements(updated) loop
    select * into original from public.library_yarns where id = (item->>'id')::uuid and origin = 'default' for update;
    if not found then raise exception 'catalog yarn % not found', item->>'id'; end if;
    edited := jsonb_populate_record(original, item);
    update public.library_yarns set brand = edited.brand, line = edited.line, color_name = edited.color_name,
      color_number = edited.color_number, hex = edited.hex, fiber = nullif(edited.fiber, ''), size = edited.size,
      source_url = edited.source_url, notes = edited.notes, hidden_at = null
    where id = original.id;
    perform public.sync_project_yarns(original.id, original.id);
  end loop;

  update public.library_yarns set hidden_at = now()
  where id = any (removed) and origin = 'default' and hidden_at is null;
end $$;

-- ---------------------------------------------------------------------------
-- Access. Supabase can grant every new table and function to anon and authenticated by default, so
-- start from nothing and grant only what the signed-in app uses. Row level security still applies.
-- ---------------------------------------------------------------------------
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function save_library_yarn, import_library_yarns, sync_project_yarns to authenticated;
