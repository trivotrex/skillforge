-- =============================================================================
-- SkillForge Project Poster Upload Migration
-- Idempotent PostgreSQL migration adding optional portrait poster_url to
-- public.organizations_or_projects.
-- Note: The public 'skillforge-media' bucket and owner-scoped RLS policies
-- ((storage.foldername(name))[1] = auth.uid()::text) already permit uploads
-- to `${user.id}/project-poster-${timestamp}.${ext}`.
-- =============================================================================

ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS poster_url TEXT;

COMMENT ON COLUMN public.organizations_or_projects.poster_url IS
  'Optional public HTTPS URL to a vertical/portrait event or recruitment poster in skillforge-media.';
