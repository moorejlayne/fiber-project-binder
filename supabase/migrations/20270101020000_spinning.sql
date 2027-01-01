-- What only spinning projects have. Like weaving_details, a project has no row until its first edit.

create table spinning_details (
  project_id uuid primary key references projects (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  spinning_type text not null default '', ply text not null default '',
  singles_thickness text not null default '', yarn_thickness text not null default '',
  yardage_yd numeric check (yardage_yd >= 0),
  color text not null default '',
  wet_finishing text not null default '',
  updated_at timestamptz not null default now()
);

-- The fibers that are spun together, with how much of each.
create table spinning_fibers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  name text not null default '',
  weight_oz numeric check (weight_oz >= 0),
  sort_key text collate "C" not null,
  updated_at timestamptz not null default now()
);
create index on spinning_fibers (project_id);

do $$ declare table_name text; begin
  foreach table_name in array array['spinning_details', 'spinning_fibers'] loop
    execute format('alter table %I enable row level security', table_name);
    execute format('create policy owner_only on %I for all to authenticated
      using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', table_name);
    execute format('create index on %I (owner_id)', table_name);
    execute format('create trigger touch before update on %I for each row execute function touch_updated_at()', table_name);
    execute format('grant select, insert, update, delete on %I to authenticated', table_name);
  end loop;
end $$;
