-- Starting data for the local database only: a test login and three made-up projects.
-- Runs when the local database is first created and after every `npm run db:reset`.
--
-- The password is public, so this must never reach the hosted project. `npm run hosted:migrate` leaves
-- this file out, `config.jsonc` turns it off for the hosted project, and the check below stops it anywhere
-- that already has an account.
do $$ begin
  if exists (select from auth.users) then
    raise exception 'The database already has an account. Test data is only for a new local database.';
  end if;
end $$;

-- Supabase's login service cannot read null in the token columns, so they are blank.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change, email_change_token_new,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000001', 'authenticated',
  'authenticated', 'weaver@example.com', extensions.crypt('local-weaver', extensions.gen_salt('bf')), now(),
  '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into auth.identities (provider_id, user_id, provider, identity_data, created_at, updated_at)
select id, id, 'email', jsonb_build_object('sub', id, 'email', email, 'email_verified', true), now(), now()
from auth.users;

insert into public.projects (id, owner_id, type, status, title, summary, description, project_date, fiber, sort_key)
values
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'weaving', 'completed',
    'Sample table runner', 'Broken herringbone twill in undyed linen',
    'A made-up finished project.', '2026-08-12', 'other', 'a0'),
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'weaving', 'planning',
    'Sample tablet band', 'Narrow patterned band',
    'A made-up project without shafts.', '2026-12-01', 'cotton', 'a1'),
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'spinning', 'inProgress',
    'Sample hat yarn', 'Soft three-ply for a winter hat',
    'A made-up spinning project.', '2026-12-20', 'mixed', 'a2');

insert into public.weaving_details (project_id, owner_id, kind, shafts, tablet_count, holes_per_tablet, structure,
  wet_finishing, pre_length_in, pre_width_in, post_length_in, post_width_in,
  total_ends, sett_epi, picks_per_project, ppi, project_count, fringe_per_project_in, sampling_in, loom_waste_in,
  length_take_up_pct, width_take_up_pct, length_shrinkage_pct, width_shrinkage_pct)
values
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'multiShaft', 8, null, null,
    'Broken herringbone twill', 'Warm soak for 30 minutes, laid flat to dry.', 74, 15, 70.5, 14.25,
    330, 20, 1480, 20, 1, 0, 6, 30, 10, 9, 5, 5),
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'tablet', null, 24, 4,
    'Double-face tablet weave', '', null, null, null, null,
    96, null, null, null, 1, null, null, null, null, null, null, null);

insert into public.spinning_details (project_id, owner_id, spinning_type, ply, singles_thickness, yarn_thickness,
  yardage_yd, color, wet_finishing)
values
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'Short forward draw', '3-ply',
    '30 wpi', '12 wpi', 210, 'Heather gray', 'Warm soak, then snapped and hung without weight.');

insert into public.spinning_fibers (owner_id, project_id, name, weight_oz, sort_key)
values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000013', 'Corriedale', 4, 'a0'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000013', 'Silk', 0.5, 'a1');

insert into public.cards (owner_id, project_id, section, kind, body, sort_key)
values
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000011', 'progress', 'note',
    'Fixed uneven tension on the left with an extra lease stick.', 'a0'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000011', 'completed', 'note',
    'Hem came out slightly wavy. Weigh it down while drying next time.', 'a0'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000012', 'brainstorming', 'note',
    'Try a darker border.', 'a0'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000013', 'planning', 'note',
    'Blend the silk in on hand cards before spinning.', 'a0'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000013', 'progress', 'note',
    'Two bobbins of singles done.', 'a0');
