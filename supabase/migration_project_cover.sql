-- Persist uploaded project banner images.
-- Run this in the Supabase SQL editor before publishing a project with a banner.
-- The app stores a resized image data URL in this text column.

alter table public.organizations_or_projects
  add column if not exists cover_seed text;

comment on column public.organizations_or_projects.cover_seed is
  'Uploaded project banner (data URL) or a deterministic cover seed.';
