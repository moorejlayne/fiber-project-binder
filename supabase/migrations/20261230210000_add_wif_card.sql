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
revoke execute on function add_wif_card from public, anon, authenticated;
grant execute on function add_wif_card to authenticated;
