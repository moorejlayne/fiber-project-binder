-- The length and width on the loom can be entered instead of the picks and ends. Only the entered one of
-- each pair is stored, and the app works out the other, so the two can never disagree.
alter table weaving_details
  add column length_on_loom_in numeric check (length_on_loom_in > 0),
  add column width_on_loom_in numeric check (width_on_loom_in > 0),
  add constraint weaving_details_length_or_picks check (num_nonnulls(length_on_loom_in, picks_per_project) <= 1),
  add constraint weaving_details_width_or_ends check (num_nonnulls(width_on_loom_in, total_ends) <= 1);
