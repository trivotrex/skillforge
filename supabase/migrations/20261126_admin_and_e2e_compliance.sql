-- ============================================================================
-- SkillForge Migration: Super-Admin Access (na.bonafena@gmail.com) & E2EE Chat
-- ============================================================================

-- 1. Upgrade na.bonafena@gmail.com to permanent Pro tier if profile exists
UPDATE public.profiles
SET
  subscription_tier = 'pro',
  subscription_expires_at = now() + interval '10 years',
  subscription_updated_at = now()
WHERE lower(college_email) = 'na.bonafena@gmail.com'
   OR id IN (
     SELECT id FROM auth.users WHERE lower(email) = 'na.bonafena@gmail.com'
   );

-- 2. Super-admin RLS policies allowing na.bonafena@gmail.com to edit/delete any
--    profile, project, role, or application directly via Supabase as well.
DROP POLICY IF EXISTS "Super admin can update any profile" ON public.profiles;
CREATE POLICY "Super admin can update any profile"
  ON public.profiles FOR UPDATE
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');

DROP POLICY IF EXISTS "Super admin can manage any project" ON public.organizations_or_projects;
CREATE POLICY "Super admin can manage any project"
  ON public.organizations_or_projects FOR ALL
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');

DROP POLICY IF EXISTS "Super admin can manage any role" ON public.roles_needed;
CREATE POLICY "Super admin can manage any role"
  ON public.roles_needed FOR ALL
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');

-- 3. Document End-to-End Encryption ciphertext format on application_messages
COMMENT ON COLUMN public.application_messages.content IS
  'Client-side AES-256-GCM E2EE ciphertext envelope (sf-e2ee:v1:<iv>:<ciphertext>) compliant with UU No. 27 Tahun 2022 (UU PDP).';
