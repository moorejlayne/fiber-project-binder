-- The Progress Log and Completed tabs each get one section for notes and images, instead of two. Planning
-- is the same kind of section for spinning and dyeing projects, which have no Brainstorming or Final Design.
--
-- Postgres cannot remove a value from an enum, so a new type replaces the old one. The functions that take
-- the old type are created again, unchanged.

alter table cards drop constraint cards_kind_fits_section;
drop function add_image_card, add_wif_card;
alter type card_section rename to old_card_section;
create type card_section as enum ('brainstorming', 'finalNotes', 'finalMockups', 'finalWifs',
  'planning', 'progress', 'completed');

-- The notes come first, then the images. Both had sort keys from the start of the range, so all get new ones:
-- b00, b01 and so on, counting with the 62 digits that the app's sort keys use.
with digits as (select '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz' as characters),
ranked as (
  select id, (row_number() over (
    partition by project_id, section in ('progressNotes', 'progressImages')
    order by kind, sort_key, id) - 1)::int as place
  from cards where section in ('progressNotes', 'progressImages', 'completedNotes', 'completedImages')
)
update cards set sort_key =
  'b' || substr(characters, place / 62 + 1, 1) || substr(characters, place % 62 + 1, 1)
from ranked, digits where cards.id = ranked.id;

alter table cards alter column section type card_section using (
  case
    when section in ('progressNotes', 'progressImages') then 'progress'
    when section in ('completedNotes', 'completedImages') then 'completed'
    else section::text
  end
)::card_section;
drop type old_card_section;
alter table cards add constraint cards_kind_fits_section check (section = 'brainstorming'
  or (kind in ('note', 'image') and section in ('planning', 'progress', 'completed'))
  or (kind = 'note'  and section = 'finalNotes')
  or (kind = 'image' and section = 'finalMockups')
  or (kind = 'wif'   and section = 'finalWifs'));

-- Adds a photo and the card that shows it. Both land, or neither, so no photo is left without a card.
create function add_image_card(card_id uuid, photo_id uuid, project_id uuid, section card_section,
  sort_key text, storage_path text, thumbnail_path text, width int, height int)
returns void language sql set search_path = '' as $$
  insert into public.photos (id, project_id, storage_path, thumbnail_path, width, height)
  values (photo_id, project_id, storage_path, thumbnail_path, width, height);
  insert into public.cards (id, project_id, section, kind, photo_id, sort_key)
  values (card_id, project_id, section, 'image', photo_id, sort_key);
$$;

-- Adds a WIF file and the card that shows it. Both land, or neither, so no file is left without a card.
-- The shed and drive are null when the file does not say.
create function add_wif_card(card_id uuid, wif_id uuid, project_id uuid, section card_section, sort_key text,
  filename text, wif_text text, shafts int, treadles int, ends int, picks int,
  shed wif_shed default null, drive wif_drive default null)
returns void language sql set search_path = '' as $$
  insert into public.wifs (id, project_id, filename, wif_text, shafts, treadles, ends, picks, shed, drive)
  values (wif_id, project_id, filename, wif_text, shafts, treadles, ends, picks, shed, drive);
  insert into public.cards (id, project_id, section, kind, wif_id, sort_key)
  values (card_id, project_id, section, 'wif', wif_id, sort_key);
$$;

revoke execute on function add_image_card, add_wif_card from public, anon, authenticated;
grant execute on function add_image_card, add_wif_card to authenticated;
