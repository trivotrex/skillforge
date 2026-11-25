-- =============================================================================
-- SkillForge Seven Upgrades Migration
-- Idempotent PostgreSQL migration for:
--   1. Public 'skillforge-media' storage bucket + owner-scoped RLS policies
--   2. Profile avatar_url / banner_url columns
--   3. Project banner_url, boost columns, non-empty category check, boost index,
--      and SECURITY DEFINER trigger protecting boost columns
--   4. Payment transaction boost support (payment_type, project_id, constraints)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Supabase Storage: skillforge-media bucket & RLS policies
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('skillforge-media', 'skillforge-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "SkillForge media is publicly readable"
  ON storage.objects;
CREATE POLICY "SkillForge media is publicly readable"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'skillforge-media');

DROP POLICY IF EXISTS "Authenticated users can upload own SkillForge media"
  ON storage.objects;
CREATE POLICY "Authenticated users can upload own SkillForge media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'skillforge-media'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated users can update own SkillForge media"
  ON storage.objects;
CREATE POLICY "Authenticated users can update own SkillForge media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'skillforge-media'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'skillforge-media'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated users can delete own SkillForge media"
  ON storage.objects;
CREATE POLICY "Authenticated users can delete own SkillForge media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'skillforge-media'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- -----------------------------------------------------------------------------
-- 2. Profiles: avatar_url and banner_url columns
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS banner_url TEXT DEFAULT '';

-- -----------------------------------------------------------------------------
-- 3. Projects: banner_url, boost metadata, expanded category check, trigger
-- -----------------------------------------------------------------------------
ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS banner_url TEXT,
  ADD COLUMN IF NOT EXISTS is_boosted BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS boosted_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS boost_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.organizations_or_projects
  DROP CONSTRAINT IF EXISTS organizations_or_projects_category_check;

ALTER TABLE public.organizations_or_projects
  DROP CONSTRAINT IF EXISTS organizations_or_projects_category_nonempty;

ALTER TABLE public.organizations_or_projects
  ADD CONSTRAINT organizations_or_projects_category_nonempty
  CHECK (char_length(trim(category)) > 0);

CREATE INDEX IF NOT EXISTS idx_projects_boosted_active
  ON public.organizations_or_projects (
    is_boosted DESC,
    boosted_until DESC NULLS LAST,
    created_at DESC
  );

CREATE OR REPLACE FUNCTION public.protect_project_boost_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (
    NEW.is_boosted IS DISTINCT FROM OLD.is_boosted
    OR NEW.boosted_until IS DISTINCT FROM OLD.boosted_until
    OR NEW.boost_count IS DISTINCT FROM OLD.boost_count
  ) THEN
    IF COALESCE(
         auth.role(),
         current_setting('request.jwt.claim.role', true),
         ''
       ) <> 'service_role'
       AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role')
    THEN
      RAISE EXCEPTION 'Project boost changes must be processed by the SkillForge server.'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_project_boost_fields_trigger
  ON public.organizations_or_projects;
CREATE TRIGGER protect_project_boost_fields_trigger
  BEFORE UPDATE ON public.organizations_or_projects
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_project_boost_fields();

-- -----------------------------------------------------------------------------
-- 4. Payment transactions: boost payment_type, project_id, updated checks
-- -----------------------------------------------------------------------------
ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS payment_type TEXT NOT NULL DEFAULT 'subscription',
  ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES public.organizations_or_projects(id) ON DELETE SET NULL;

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_payment_type_check;
ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_payment_type_check
  CHECK (payment_type IN ('subscription', 'project_boost'));

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_plan_tier_check;
ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_plan_tier_check
  CHECK (plan_tier IN ('plus', 'pro', 'boost'));

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_amount_idr_check;
ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_amount_idr_check
  CHECK (amount_idr IN (10000, 15000, 20000, 25000));

CREATE INDEX IF NOT EXISTS idx_payment_transactions_project_id
  ON public.payment_transactions (project_id)
  WHERE project_id IS NOT NULL;
