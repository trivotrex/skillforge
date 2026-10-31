-- ====================================================================
-- SkillForge Migration: Remove demo/sandbox university entry
-- Project Ref: tcahgsqthimjpqwiyjan
--
-- Drops the "National Campus Network (Demo & Sandbox)" row so it no longer
-- appears in the university filter dropdown or the university lookup.
-- Student profiles that referenced it have their university cleared by the
-- ON DELETE SET NULL rule and can re-select a real institution.
--
-- Run in Supabase Dashboard -> SQL Editor -> Run.
-- ====================================================================

DELETE FROM public.universities
WHERE id = 'univ-campus'
   OR name ILIKE '%(Demo & Sandbox)%';
