-- Announcements can also show on the public site (verlab.io), above the header.
-- Off by default: news for customers inside the app isn't news for visitors.
-- Until this is applied, the site shows no bar and /admin hides the switch.
alter table public.announcements
  add column if not exists on_site boolean not null default false;
