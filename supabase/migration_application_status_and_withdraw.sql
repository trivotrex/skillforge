-- ====================================================================
-- SkillForge Migration: Application Status Lifecycle
-- Project Ref: tcahgsqthimjpqwiyjan
--
-- The original public.applications.status CHECK constraint only permitted
-- ('Pending', 'Accepted', 'Rejected'). Because CREATE TABLE IF NOT EXISTS
-- never alters an existing table, the live database still rejects the
-- 'Shortlisted' and 'Declined' values used by the creator review UI, and
-- has no room for the soft-delete 'Withdrawn' state.
--
-- This migration widens the constraint so:
--   * Shortlist            -> status = 'Shortlisted'  (role stays Open)
--   * Decline              -> status = 'Declined'      (role stays Open)
--   * Withdraw (soft)      -> status = 'Withdrawn'     (kept as history)
--   * Accept               -> status = 'Accepted'      (role becomes Filled)
--
-- Run in Supabase Dashboard -> SQL Editor -> Run.
-- ====================================================================

-- 1. Make sure updated_at exists (used by status updates / withdraw history).
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- 2. Drop the legacy status CHECK constraint (auto-named from the inline
--    CREATE TABLE definition) if it is still present.
ALTER TABLE public.applications
  DROP CONSTRAINT IF EXISTS applications_status_check;

-- 3. Re-add the widened status CHECK constraint with the full lifecycle.
ALTER TABLE public.applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN (
    'Pending',
    'Shortlisted',
    'Accepted',
    'Declined',
    'Rejected',
    'Withdrawn'
  ));

-- 4. Keep the in-app message thread readable for shortlisted/accepted threads
--    (unchanged behaviour, re-asserted so this migration is self-contained).
--    Withdrawn / Declined / Rejected applications remain sealed.
--    (application_messages RLS already gates on ('Shortlisted', 'Accepted').)

-- 5. Helpful index for history queries on the applicant dashboard.
CREATE INDEX IF NOT EXISTS idx_applications_status_applicant
  ON public.applications(applicant_id, status);
