-- Sample projects for the demo login, and a function that puts them back.
--
-- The sample photos are in src/features/demo/samples/. The app uploads them to the "samples" folder of the demo's
-- storage before it calls reset_demo, and nobody can delete or replace them there.

grant execute on function is_demo to authenticated;

-- The sample files, and only those, do not count toward the limits. Otherwise this folder would be a way around them.
create function is_demo_sample(path text) returns boolean language sql immutable set search_path = '' as $$
  select path ~ ('^[0-9a-f-]{36}/samples/(tablet-band|storm-warp|storm-weaving|storm-held|storm-fringe|'
    || 'storm-finished|singles|skeins)(-thumbnail)?\.jpg$');
$$;
-- The id that reset_demo gives to the sample WIF file, which does not count either.
create function demo_wif_id() returns uuid language sql immutable set search_path = '' as $$
  select 'd0000000-0000-4000-8000-000000000301'::uuid;
$$;

create or replace function limit_demo_files() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  account_id text;
  image_count int;
begin
  if tg_table_schema = 'storage' then
    account_id := (storage.foldername(new.name))[1];
  else
    account_id := new.owner_id::text;
  end if;
  if not public.is_demo(account_id) then return new; end if;

  -- One at a time, so that two uploads at the same moment cannot both take the last place.
  perform pg_advisory_xact_lock(hashtext('limit_demo_files'));
  if tg_table_name = 'wifs' then
    if new.id <> public.demo_wif_id() and exists (
      select from public.wifs where owner_id::text = account_id and id <> public.demo_wif_id()
    ) then
      raise exception 'The demo has room for one WIF file.';
    end if;
    return new;
  end if;

  if tg_table_schema = 'storage' then
    if public.is_demo_sample(new.name) then return new; end if;
  elsif public.is_demo_sample(new.storage_path) then
    return new;
  end if;
  select count(*) into image_count from public.photos
  where owner_id::text = account_id and not public.is_demo_sample(storage_path);
  -- An image is two files, the photo and its thumbnail. There is room for twice as many, because the files of a
  -- deleted image are removed a moment later, and those of an interrupted upload after a day.
  if image_count >= 2 or (tg_table_schema = 'storage' and 8 <= (
    select count(*) from storage.objects
    where bucket_id = 'photos' and (storage.foldername(name))[1] = account_id and not public.is_demo_sample(name)
  )) then
    raise exception 'The demo has room for two images.';
  end if;
  return new;
end $$;

-- Deleting a sample image asks for its files to be deleted too, but they are kept for the next reset.
drop policy photos_delete on storage.objects;
create policy photos_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not public.is_demo_sample(name)
  );

-- An invented draft for the sample wall hanging: a square inside a diamond, in Summer & Winter on 10 shafts.
-- Shafts 1 and 2 hold every other end, and each of the other eight a block of the pattern.
create function demo_draft() returns text language sql immutable set search_path = '' as $$
  with
    -- Blocks 0 to 7 and back to 1, over and over. There are 113 across the warp, and 169 along the weft.
    blocks as (
      select number, 7 - abs(7 - number % 14) as shape from generate_series(0, 168) as number
    ),
    threading as (
      select number * 4 + place as line, case place when 1 then 1 when 3 then 2 else shape + 3 end as shaft,
        number / 7 % 6 + 1 as color
      from blocks, generate_series(1, 4) as place where number < 113
    ),
    -- Treadles 1 and 2 weave the plain weave between the pattern picks. Each block has two treadles of its own.
    treadling as (
      select number * 4 + place as line,
        case place when 1 then 1 when 3 then 2 when 2 then shape * 2 + 3 else shape * 2 + 4 end as treadle
      from blocks, generate_series(1, 4) as place
    ),
    tie_up as (
      select shape * 2 + 2 + side as treadle, side || ',' || string_agg((block + 3)::text, ',' order by block) as shafts
      from generate_series(0, 7) as shape, generate_series(1, 2) as side, generate_series(0, 7) as block
      where (block <= shape) <> (block >= 5 and shape >= 5)
      group by shape, side
    )
  select concat_ws(E'\n\n',
    E'[WIF]\nVersion=1.1\nSource Program=Made up',
    E'[WEAVING]\nRising Shed=true\nShafts=10\nTreadles=18',
    E'[WARP]\nThreads=452\nColor=1',
    E'[WEFT]\nThreads=676\nColor=7',
    E'[COLOR PALETTE]\nRange=0,255\nEntries=7',
    E'[COLOR TABLE]\n1=60,16,83\n2=28,66,32\n3=94,54,110\n4=130,137,74\n5=16,24,32\n6=159,198,58\n7=247,245,240',
    E'[WARP COLORS]\n' || (select string_agg(line || '=' || color, E'\n' order by line) from threading),
    E'[THREADING]\n' || (select string_agg(line || '=' || shaft, E'\n' order by line) from threading),
    E'[TREADLING]\n' || (select string_agg(line || '=' || treadle, E'\n' order by line) from treadling),
    E'[TIEUP]\n1=1,2\n2=3,4,5,6,7,8,9,10\n'
      || (select string_agg(treadle || '=' || shafts, E'\n' order by treadle) from tie_up)
  );
$$;

-- Deletes everything in the demo account and adds the samples. Runs as the caller, so row level security
-- applies, and refuses any other account, which would lose its projects.
create function reset_demo() returns void language plpgsql set search_path = '' as $$
declare
  account_id uuid := auth.uid();
  -- The same ids every time, so that a link to a sample project still works after a reset.
  band uuid := 'd0000000-0000-4000-8000-000000000001';
  storm uuid := 'd0000000-0000-4000-8000-000000000002';
  spinning uuid := 'd0000000-0000-4000-8000-000000000003';
  dyeing uuid := 'd0000000-0000-4000-8000-000000000004';
  storm_palette uuid := 'd0000000-0000-4000-8000-000000000401';
begin
  if not public.is_demo(account_id::text) then
    raise exception 'Only the demo can be reset.';
  end if;
  -- Two resets at the same moment would add the samples twice.
  perform pg_advisory_xact_lock(hashtext('reset_demo'));

  delete from public.projects where owner_id = account_id;
  delete from public.library_yarns where owner_id = account_id;
  -- All uploaded files, also those that no image uses. The app then deletes what is listed here.
  insert into public.unused_files (path, remove_after)
  select name, now() from storage.objects
  where bucket_id = 'photos' and (storage.foldername(name))[1] = account_id::text
    and not public.is_demo_sample(name)
  on conflict (path) do update set remove_after = excluded.remove_after;

  insert into public.projects (id, type, status, title, summary, description, project_date, fiber, fiber_size,
    fiber_details, favorite, sort_key)
  values
    (storm, 'weaving', 'completed', 'Storm at Sea wall hanging', 'The quilt pattern in Summer & Winter',
      'Storm at Sea is a quilt pattern made only of straight lines that seem to curve. This is a woven version, in two '
      || 'panels on one warp, in purples and greens.',
      '2026-06-01', 'mixed', '8/2', 'Cotton and Tencel', true, 'a0'),
    (band, 'weaving', 'completed', 'Tablet and floor loom band', 'A tablet-woven border beside a patterned ground',
      'Tablet weaving and floor loom weaving in one piece. The gold border has a turquoise motif, and the weft makes '
      || 'small diamonds on the stripes next to it.',
      '2026-03-20', 'mixed', '8/2', 'Cotton and Tencel', false, 'a1'),
    (spinning, 'spinning', 'completed', 'Ember and slate yarn', 'Two-ply wool in rust, rose and gray',
      'Spun from wool in long color changes, and plied so that the colors meet by chance.',
      '2026-05-02', 'wool', '', '', false, 'a2'),
    (dyeing, 'dyeing', 'inProgress', 'Teal gradient skeins', 'Five skeins from pale to deep teal',
      'One dye in five strengths, to weave as a gradient.',
      '2026-12-12', 'wool', '8/2', '', false, 'a3');

  insert into public.weaving_details (project_id, kind, shafts, structure, wet_finishing, total_ends, sett_epi,
    picks_per_project, ppi, project_count, fringe_per_project_in, sampling_in, loom_waste_in,
    length_take_up_pct, width_take_up_pct, length_shrinkage_pct, width_shrinkage_pct)
  values
    (storm, 'multiShaft', 10, 'Summer & Winter',
      'Twist the fringe. Soak in lukewarm water, lay flat to dry, then press.',
      452, 20, 676, 20, 2, 12, 12, 30, 8, 7, 6, 6),
    (band, 'multiShaft', null, 'Tablet weaving and weft-patterned plain weave',
      'Soak in lukewarm water and lay flat to dry.',
      null, null, null, null, null, null, null, null, null, null, null, null);

  insert into public.library_yarns (id, origin, brand, line, color_name, color_number, hex, fiber, size, notes)
  select ('d0000000-0000-4000-8000-0000000001' || lpad(row_number() over ()::text, 2, '0'))::uuid, yarn.*
  from (values
    ('default'::public.yarn_origin, 'Maurice Brassard', 'Cotton 8/2', 'Mauve Foncé', '4273', '#3C1053',
      'cotton'::public.fiber, '8/2', ''),
    ('default', 'Maurice Brassard', 'Cotton 8/2', 'Olive Foncé', '8266', '#1C4220', 'cotton', '8/2', ''),
    ('default', 'Maurice Brassard', 'Cotton 8/2', 'Mauve', '5153', '#5E366E', 'cotton', '8/2', ''),
    ('default', 'Valley Yarns', 'Cotton 8/2', 'Mosstone', '5597', '#82894A', 'cotton', '8/2', ''),
    ('default', 'Maurice Brassard', 'Cotton 8/2', 'Noir', '83', '#101820', 'cotton', '8/2', ''),
    ('custom', '', '', 'Lime', '', '#9FC63A', 'tencelBamboo', '8/2', ''),
    ('custom', '', '', 'White Tencel', '', '#F7F5F0', 'tencelBamboo', '8/2', 'Two cones left.'),
    ('custom', '', '', 'Gold', '', '#C39A4B', 'cotton', '8/2', ''),
    ('custom', '', '', 'Turquoise', '', '#1FA3A0', 'tencelBamboo', '8/2', ''),
    ('custom', '', '', 'Deep blue', '', '#2C4466', 'cotton', '8/2', ''),
    ('custom', '', '', 'Moss', '', '#56603C', 'cotton', '8/2', '')
  ) as yarn (origin, brand, line, color_name, color_number, hex, fiber, size, notes);

  -- Each project has its own copy of a library yarn. Its id ends like the library's.
  insert into public.project_yarns (id, project_id, library_yarn_id, brand, line, color_name, color_number, hex, fiber,
    size, in_stash)
  select overlay(id::text placing '2' from 34 for 1)::uuid,
    case when right(id::text, 2)::int <= 7 then storm else band end,
    id, brand, line, color_name, color_number, hex, fiber, size, origin = 'custom'
  from public.library_yarns where owner_id = account_id;
  insert into public.yarn_options (project_yarn_id, sort_key)
  select id, 'a' || right(to_hex(right(id::text, 2)::int), 1) from public.project_yarns where owner_id = account_id;
  insert into public.final_design_yarns (project_yarn_id, yardage_role, ends, picks, sort_key)
  values
    ('d0000000-0000-4000-8000-000000000201', 'warp', 84, null, 'a1'),
    ('d0000000-0000-4000-8000-000000000202', 'warp', 84, null, 'a2'),
    ('d0000000-0000-4000-8000-000000000203', 'warp', 84, null, 'a3'),
    ('d0000000-0000-4000-8000-000000000204', 'warp', 84, null, 'a4'),
    ('d0000000-0000-4000-8000-000000000205', 'warp', 60, null, 'a5'),
    ('d0000000-0000-4000-8000-000000000206', 'warp', 56, null, 'a6'),
    ('d0000000-0000-4000-8000-000000000207', 'weft', null, 676, 'a7');
  insert into public.palettes (id, project_id, name, sort_key) values (storm_palette, storm, 'Purples and greens', 'a0');
  insert into public.palette_swatches (palette_id, project_yarn_id, sort_key)
  select storm_palette, project_yarn_id, sort_key from public.yarn_options
  where project_yarn_id::text < 'd0000000-0000-4000-8000-000000000208' and owner_id = account_id;

  insert into public.photos (id, project_id, storage_path, thumbnail_path, width, height)
  select photo.id::uuid, photo.project_id, account_id || '/samples/' || photo.name || '.jpg',
    account_id || '/samples/' || photo.name || '-thumbnail.jpg', photo.width, photo.height
  from (values
    ('d0000000-0000-4000-8000-000000000501', storm, 'storm-finished', 1406, 2000),
    ('d0000000-0000-4000-8000-000000000502', storm, 'storm-fringe', 1024, 768),
    ('d0000000-0000-4000-8000-000000000503', storm, 'storm-warp', 1024, 768),
    ('d0000000-0000-4000-8000-000000000504', storm, 'storm-weaving', 1024, 768),
    ('d0000000-0000-4000-8000-000000000505', storm, 'storm-held', 768, 1024),
    ('d0000000-0000-4000-8000-000000000506', band, 'tablet-band', 1024, 768),
    ('d0000000-0000-4000-8000-000000000507', spinning, 'singles', 768, 1024),
    ('d0000000-0000-4000-8000-000000000508', spinning, 'skeins', 768, 1024)
  ) as photo (id, project_id, name, width, height);
  insert into public.wifs (id, project_id, filename, wif_text, shafts, treadles, ends, picks, shed, drive)
  values (public.demo_wif_id(), storm, 'MadeUpDiamonds.wif', public.demo_draft(), 10, 18, 452, 676, 'rising', 'treadled');
  update public.projects set cover_wif_id = null, cover_photo_id = (case id
    when storm then 'd0000000-0000-4000-8000-000000000501'
    when band then 'd0000000-0000-4000-8000-000000000506'
    else 'd0000000-0000-4000-8000-000000000508' end)::uuid
  where id in (storm, band, spinning);

  insert into public.cards (project_id, section, kind, body, photo_id, wif_id, sort_key)
  values
    (storm, 'brainstorming', 'note', 'Every shape in the quilt block is a triangle or a square. The curves are an illusion.',
      null, null, 'a0'),
    (storm, 'brainstorming', 'note', 'Try a light weft, so that the shapes stand out on every color of the warp.',
      null, null, 'a1'),
    (storm, 'finalNotes', 'note', 'Wide stripes of purple and green. The lime keeps the dark colors from looking flat.', null, null, 'a0'),
    (storm, 'finalWifs', 'wif', '', null, public.demo_wif_id(), 'a0'),
    (storm, 'progress', 'image', 'The warp on the loom', 'd0000000-0000-4000-8000-000000000503', null, 'a0'),
    (storm, 'progress', 'image', 'The first repeat', 'd0000000-0000-4000-8000-000000000504', null, 'a1'),
    (storm, 'progress', 'image', 'Both panels, just off the loom', 'd0000000-0000-4000-8000-000000000505', null, 'a2'),
    (storm, 'progress', 'note', 'Leave enough unwoven warp between the panels for both fringes.', null, null, 'a3'),
    (storm, 'completed', 'image', '', 'd0000000-0000-4000-8000-000000000501', null, 'a0'),
    (storm, 'completed', 'image', 'Twisted fringe', 'd0000000-0000-4000-8000-000000000502', null, 'a1'),
    (band, 'completed', 'image', '', 'd0000000-0000-4000-8000-000000000506', null, 'a0'),
    (band, 'completed', 'note', 'The border and the ground take up the warp differently, so they need separate tension.',
      null, null, 'a1'),
    (spinning, 'progress', 'image', 'Singles on the bobbin, with a helper', 'd0000000-0000-4000-8000-000000000507', null,
      'a0'),
    (spinning, 'completed', 'image', '', 'd0000000-0000-4000-8000-000000000508', null, 'a0'),
    (spinning, 'completed', 'note', 'Enough for a hat and mittens.', null, null, 'a1'),
    (dyeing, 'planning', 'note', 'Each skein gets half as much dye as the one before.', null, null, 'a0'),
    (dyeing, 'progress', 'note', 'The palest skein took up the dye in minutes. Add the acid later next time.', null, null,
      'a0');

  insert into public.spinning_details (project_id, spinning_type, ply, singles_thickness, yarn_thickness, yardage_yd,
    color, wet_finishing)
  values (spinning, 'Short forward draw', '2-ply', '28 wpi', '14 wpi', 320, 'Rust, rose, gray and charcoal',
    'Soak in warm water, then hang without weight.');
  insert into public.spinning_fibers (project_id, name, weight_oz, sort_key) values (spinning, 'Wool', 4, 'a0');

  insert into public.dyeing_details (project_id, dye_type, method, fiber_class, material_format, dry_weight_g,
    wet_finishing)
  values (dyeing, 'acid', 'Immersion', 'animal', 'yarn', 500, 'Rinse until the water stays clear. Hang to dry.');
  insert into public.dyes (project_id, name, brand, hex, amount_g, form, liquid_ml, mixed_with, sort_key)
  values (dyeing, 'Teal', 'Made Up Dyes', '#14717A', 7.75, 'mixed', 775, 'Water', 'a0');
  insert into public.dyeing_steps (project_id, name, description, temperature, duration, is_done, outcome, sort_key)
  values
    (dyeing, 'Soak', 'Soak the skeins in water with a little detergent.', 'Warm', '30 min', true, '', 'a0'),
    (dyeing, 'Dye', 'Add each skein to its own jar and heat slowly.', '185 °F', '30 min', true, 'Held for 40 min.', 'a1'),
    (dyeing, 'Set', 'Add citric acid and stir until the water is clear.', '185 °F', '20 min', false, '', 'a2'),
    (dyeing, 'Cool', 'Leave the jars until cool.', '', 'Overnight', false, '', 'a3');
end $$;

revoke execute on function is_demo_sample, demo_wif_id, demo_draft, reset_demo from public, anon, authenticated;
grant execute on function is_demo_sample, demo_wif_id, demo_draft, reset_demo to authenticated;
