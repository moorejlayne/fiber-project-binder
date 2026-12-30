-- Take-up and shrinkage differ between length and width, so each gets its own percentage. The existing
-- columns become the length ones. The app has never read or written them.
alter table weaving_details rename column take_up_pct to length_take_up_pct;
alter table weaving_details rename column shrinkage_pct to length_shrinkage_pct;
alter table weaving_details
  add column width_take_up_pct numeric,
  add column width_shrinkage_pct numeric;

-- The calculations divide by these. At 100% or more, or at 0 per inch, there is no answer.
alter table weaving_details
  add check (length_take_up_pct >= 0 and length_take_up_pct < 100),
  add check (width_take_up_pct >= 0 and width_take_up_pct < 100),
  add check (length_shrinkage_pct >= 0 and length_shrinkage_pct < 100),
  add check (width_shrinkage_pct >= 0 and width_shrinkage_pct < 100),
  add check (sett_epi > 0),
  add check (ppi > 0);
