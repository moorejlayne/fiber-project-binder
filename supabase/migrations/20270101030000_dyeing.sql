-- What only dyeing projects have: the fiber and the kind of dye, the dyes, and the steps.

create type dye_type as enum ('natural', 'acid', 'reactive', 'other');
-- What a fiber is made of decides which dyes and mordants work on it.
create type fiber_class as enum ('cellulose', 'animal', 'blend', 'other');
create type material_format as enum ('fiber', 'yarn', 'fabric');
create type dye_form as enum ('dry', 'mixed');

-- Like weaving_details, a project has no row until its first edit.
create table dyeing_details (
  project_id uuid primary key references projects (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dye_type dye_type, method text not null default '',
  fiber_class fiber_class, material_format material_format,
  dry_weight_g numeric check (dry_weight_g >= 0),
  wet_finishing text not null default '',
  updated_at timestamptz not null default now()
);

create table dyes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  name text not null default '', brand text not null default '',
  hex text check (hex ~ '^#[0-9A-Fa-f]{6}$'),   -- null = no color chosen
  amount_g numeric check (amount_g >= 0),
  form dye_form not null default 'dry',
  liquid_ml numeric check (liquid_ml >= 0), mixed_with text not null default '',  -- only for a mixed dye
  sort_key text collate "C" not null,
  updated_at timestamptz not null default now()
);

-- Everything that is done to the fiber, in order, such as scouring, mordanting, dyeing and fixing. The plan, and
-- whether and how it was carried out.
create table dyeing_steps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references projects (id) on delete cascade,
  name text not null default '', description text not null default '',
  temperature text not null default '', duration text not null default '',   -- text, for "warm" or "overnight"
  is_done boolean not null default false, outcome text not null default '',
  sort_key text collate "C" not null,
  updated_at timestamptz not null default now()
);
create index on dyes (project_id);
create index on dyeing_steps (project_id);

do $$ declare table_name text; begin
  foreach table_name in array array['dyeing_details', 'dyes', 'dyeing_steps'] loop
    execute format('alter table %I enable row level security', table_name);
    execute format('create policy owner_only on %I for all to authenticated
      using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', table_name);
    execute format('create index on %I (owner_id)', table_name);
    execute format('create trigger touch before update on %I for each row execute function touch_updated_at()', table_name);
    execute format('grant select, insert, update, delete on %I to authenticated', table_name);
  end loop;
end $$;
