-- ====================================================================
-- SkillForge subscription tiers, Pro project highlights & applicant priority
-- Safe to run on an existing database. Idempotent.
-- ====================================================================

-- 1. Student subscription tier
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_tier TEXT NOT NULL DEFAULT 'free';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_subscription_tier_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_subscription_tier_check
      CHECK (subscription_tier IN ('free', 'plus', 'pro'));
  END IF;
END $$;

-- 2. Project owner tier + Pro highlight flag
ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS owner_tier TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS is_pro_highlighted BOOLEAN NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'projects_owner_tier_check'
  ) THEN
    ALTER TABLE public.organizations_or_projects
      ADD CONSTRAINT projects_owner_tier_check
      CHECK (owner_tier IN ('free', 'plus', 'pro'));
  END IF;
END $$;

-- 3. Applicant priority tag on applications
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS applicant_tier TEXT NOT NULL DEFAULT 'free';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'applications_applicant_tier_check'
  ) THEN
    ALTER TABLE public.applications
      ADD CONSTRAINT applications_applicant_tier_check
      CHECK (applicant_tier IN ('free', 'plus', 'pro'));
  END IF;
END $$;

-- 4. Indexes for Pro-first sorting and priority review queues
CREATE INDEX IF NOT EXISTS idx_projects_pro_highlighted
  ON public.organizations_or_projects (is_pro_highlighted DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_applications_applicant_tier
  ON public.applications (applicant_tier, created_at DESC);

-- 5. Backfill existing projects from their creator's tier
UPDATE public.organizations_or_projects p
SET owner_tier = COALESCE(pr.subscription_tier, 'free'),
    is_pro_highlighted = (COALESCE(pr.subscription_tier, 'free') = 'pro')
FROM public.profiles pr
WHERE pr.id = p.creator_id
  AND COALESCE(p.owner_tier, 'free') = 'free';
