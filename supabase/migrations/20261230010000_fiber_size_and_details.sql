-- Adds more about a project's fiber: its size, such as 8/2, and any other details as free text.
alter table projects
  add column fiber_size text not null default '',
  add column fiber_details text not null default '';
