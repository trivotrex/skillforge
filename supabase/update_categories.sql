-- ====================================================================
-- SKILLFORGE: Update Category Check Constraint
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/tcahgsqthimjpqwiyjan/sql)
-- ====================================================================

-- 1. Drop the legacy 3-category constraint
ALTER TABLE public.organizations_or_projects
  DROP CONSTRAINT IF EXISTS organizations_or_projects_category_check;

-- 2. Add the expanded category constraint supporting Hackathon Team & Campus Startup
ALTER TABLE public.organizations_or_projects
  ADD CONSTRAINT organizations_or_projects_category_check
  CHECK (category IN (
    'Student Project',
    'Club/UKM',
    'Campus Event',
    'Hackathon Team',
    'Campus Startup'
  ));
