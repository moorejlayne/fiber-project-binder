-- Reads everything an account has, for a backup file, and puts it back.
--
-- Backups outlive the tables they came from, so a later migration has to keep old ones working:
--   A new table goes in backup_tables. A new column needs a default or must allow null, which fills it in.
--   Any other change, such as a new name, also needs a new backup_version, and a step in restore_backup that
--   turns the older data into the new form.
-- supabase/tests/backup.test.ts fails when a table is forgotten, or when an old backup no longer fits.

create function backup_version() returns int language sql immutable set search_path = '' as $$ select 1 $$;

-- Every table in a backup. Each comes after the tables it points to.
create function backup_tables() returns text[] language sql immutable set search_path = '' as $$
  select array['library_yarns', 'projects', 'weaving_details', 'spinning_details', 'spinning_fibers',
    'dyeing_details', 'dyes', 'dyeing_steps', 'photos', 'wifs', 'cards', 'project_yarns', 'yarn_options',
    'final_design_yarns', 'palettes', 'palette_swatches'];
$$;

-- One function call reads it all at the same moment, and has no limit on the number of rows.
create function make_backup() returns jsonb language plpgsql stable set search_path = '' as $$
declare
  table_name text;
  table_rows jsonb;
  tables jsonb := '{}';
begin
  foreach table_name in array public.backup_tables() loop
    execute format(
      'select coalesce(jsonb_agg(to_jsonb(saved) - ''owner_id''), ''[]'') from public.%I as saved where owner_id = $1',
      table_name
    ) into table_rows using auth.uid();
    tables := tables || jsonb_build_object(table_name, table_rows);
  end loop;
  return jsonb_build_object('version', public.backup_version(), 'tables', tables);
end $$;

-- Replaces everything in the account with a backup. All of it lands, or nothing changes. Runs as the caller, so
-- row level security applies. The app uploads the photo files first.
create function restore_backup(backup jsonb) returns void language plpgsql set search_path = ''
  set statement_timeout = '60s' as $$
declare
  account_id uuid := auth.uid();
  tables jsonb := backup -> 'tables';
  table_name text;
  table_rows jsonb;
  columns text;
begin
  -- Every visitor shares the demo, and its samples have fixed ids.
  if public.is_demo(account_id::text) then
    raise exception 'The demo cannot be restored from a backup.';
  end if;
  -- Without these checks, a file that is not a backup would only delete everything.
  if (backup ->> 'version')::int is distinct from public.backup_version() then
    raise exception 'This backup has version %, and only % can be restored.',
      backup ->> 'version', public.backup_version();
  end if;
  if jsonb_typeof(tables -> 'projects') is distinct from 'array'
    or jsonb_typeof(tables -> 'library_yarns') is distinct from 'array' then
    raise exception 'This is not a complete backup.';
  end if;
  for table_name in select jsonb_object_keys(tables) loop
    if table_name <> all (public.backup_tables()) then
      raise exception 'The backup has a table % that no longer exists.', table_name;
    end if;
  end loop;

  delete from public.projects where owner_id = account_id;
  delete from public.library_yarns where owner_id = account_id;

  foreach table_name in array public.backup_tables() loop
    table_rows := tables -> table_name;
    -- A backup from before the table existed does not have it.
    continue when table_rows is null or jsonb_array_length(table_rows) = 0;
    if table_name = 'photos' then
      -- The files are in a folder named after the account, which can be another one than the backup came from.
      select jsonb_agg(photo || jsonb_build_object(
        'storage_path', regexp_replace(photo ->> 'storage_path', '^[^/]+', account_id::text),
        'thumbnail_path', regexp_replace(photo ->> 'thumbnail_path', '^[^/]+', account_id::text)
      )) into table_rows from jsonb_array_elements(table_rows) as photo;
    end if;
    -- Only the columns in the backup, so that newer ones get their default. An unknown one is an error. The
    -- covers come later, because those photos and WIF files do not exist yet.
    select string_agg(quote_ident(key), ', ') into columns
    from jsonb_object_keys(table_rows -> 0) as key
    where key <> 'owner_id' and not (table_name = 'projects' and key in ('cover_photo_id', 'cover_wif_id'));
    execute format(
      'insert into public.%1$I (owner_id, %2$s) select $1, %2$s from jsonb_populate_recordset(null::public.%1$I, $2)',
      table_name, columns
    ) using account_id, table_rows;
  end loop;

  -- Adding the files chose covers by itself.
  update public.projects
  set cover_photo_id = saved.cover_photo_id, cover_wif_id = saved.cover_wif_id
  from jsonb_populate_recordset(null::public.projects, tables -> 'projects') as saved
  where projects.id = saved.id
    and (projects.cover_photo_id, projects.cover_wif_id)
      is distinct from (saved.cover_photo_id, saved.cover_wif_id);
end $$;

revoke execute on function backup_version, backup_tables, make_backup, restore_backup from public, anon, authenticated;
grant execute on function backup_version, backup_tables, make_backup, restore_backup to authenticated;
