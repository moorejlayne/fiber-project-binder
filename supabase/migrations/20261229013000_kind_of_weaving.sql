-- Records the kind of weaving, which decides which fields the app shows: shafts for multi-shaft, tablet
-- details for tablet. Fields that do not fit the kind are allowed, so that choosing another kind by
-- mistake loses nothing.
create type weaving_kind as enum ('multiShaft', 'inkle', 'tablet', 'tapestry');

alter table weaving_details add column kind weaving_kind not null default 'multiShaft';
