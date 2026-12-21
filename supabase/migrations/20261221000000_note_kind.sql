-- 암기장: concept/formula cards of the 통신 deck travel as their own kind, so older app
-- versions and the Mac example agent (which only read 'entry' rows) leave them alone.
alter table public.items drop constraint if exists items_kind_check;
alter table public.items add constraint items_kind_check check (kind in ('entry', 'card', 'log', 'settings', 'note'));
