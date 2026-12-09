-- ============================================================================
-- SkillForge Migration: Security Hardening, Card Style Fulfillment & Support
-- Safe to run multiple times (idempotent)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Protect moderation & verified committee columns on public.profiles
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_sensitive_profile_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_privileged boolean;
BEGIN
  is_privileged :=
    COALESCE(
      auth.role(),
      current_setting('request.jwt.claim.role', true),
      ''
    ) = 'service_role'
    OR current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com';

  IF NOT is_privileged THEN
    IF (
      NEW.account_status IS DISTINCT FROM OLD.account_status
      OR NEW.moderation_reason IS DISTINCT FROM OLD.moderation_reason
      OR NEW.moderation_until IS DISTINCT FROM OLD.moderation_until
      OR NEW.warning_count IS DISTINCT FROM OLD.warning_count
      OR NEW.last_warned_at IS DISTINCT FROM OLD.last_warned_at
      OR NEW.restricted_actions IS DISTINCT FROM OLD.restricted_actions
      OR NEW.is_verified_committee IS DISTINCT FROM OLD.is_verified_committee
      OR NEW.committee_name IS DISTINCT FROM OLD.committee_name
    ) THEN
      RAISE EXCEPTION 'Moderation and committee verification fields can only be modified by the SkillForge server.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_sensitive_profile_fields_trigger ON public.profiles;
CREATE TRIGGER protect_sensitive_profile_fields_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_sensitive_profile_fields();

-- ----------------------------------------------------------------------------
-- 2. Protect official, pin, tier, boost, and paid card style fields on projects
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_project_insert_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_privileged boolean;
  creator_tier text;
  creator_expires timestamptz;
BEGIN
  is_privileged :=
    COALESCE(
      auth.role(),
      current_setting('request.jwt.claim.role', true),
      ''
    ) = 'service_role'
    OR current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com';

  IF NOT is_privileged THEN
    SELECT subscription_tier, subscription_expires_at
      INTO creator_tier, creator_expires
      FROM public.profiles
      WHERE id = NEW.creator_id;

    IF creator_tier IN ('plus', 'pro') AND (creator_expires IS NULL OR creator_expires > now()) THEN
      NEW.owner_tier := creator_tier;
    ELSE
      NEW.owner_tier := 'free';
    END IF;

    NEW.is_pro_highlighted := (NEW.owner_tier = 'pro');
    NEW.is_official := false;
    NEW.official_label := NULL;
    NEW.is_pinned := false;
    NEW.is_boosted := false;
    NEW.boosted_until := NULL;
    NEW.boost_count := 0;
    NEW.card_theme := 'default';
    NEW.card_effects := ARRAY[]::text[];
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_project_insert_fields_trigger ON public.organizations_or_projects;
CREATE TRIGGER guard_project_insert_fields_trigger
  BEFORE INSERT ON public.organizations_or_projects
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_project_insert_fields();

CREATE OR REPLACE FUNCTION public.protect_sensitive_project_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_privileged boolean;
BEGIN
  is_privileged :=
    COALESCE(
      auth.role(),
      current_setting('request.jwt.claim.role', true),
      ''
    ) = 'service_role'
    OR current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com';

  IF NOT is_privileged THEN
    IF (
      NEW.is_official IS DISTINCT FROM OLD.is_official
      OR NEW.official_label IS DISTINCT FROM OLD.official_label
      OR NEW.is_pinned IS DISTINCT FROM OLD.is_pinned
      OR NEW.owner_tier IS DISTINCT FROM OLD.owner_tier
      OR NEW.is_pro_highlighted IS DISTINCT FROM OLD.is_pro_highlighted
    ) THEN
      RAISE EXCEPTION 'Official, pinned, and tier project fields can only be modified by the SkillForge server.'
        USING ERRCODE = '42501';
    END IF;

    -- Allow resetting card style back to free default, block self-assigning paid themes/effects
    IF (
      (NEW.card_theme IS DISTINCT FROM OLD.card_theme AND COALESCE(NEW.card_theme, 'default') <> 'default')
      OR (NEW.card_effects IS DISTINCT FROM OLD.card_effects AND COALESCE(array_length(NEW.card_effects, 1), 0) > 0)
    ) THEN
      RAISE EXCEPTION 'Paid card themes and visual effects must be unlocked via SkillForge checkout.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_sensitive_project_fields_trigger ON public.organizations_or_projects;
CREATE TRIGGER protect_sensitive_project_fields_trigger
  BEFORE UPDATE ON public.organizations_or_projects
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_sensitive_project_fields();

-- ----------------------------------------------------------------------------
-- 3. Extend payment_transactions for card_style purchases & metadata
-- ----------------------------------------------------------------------------
ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_payment_type_check;
ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_payment_type_check
  CHECK (payment_type IN ('subscription', 'project_boost', 'card_style'));

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_plan_tier_check;
ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_plan_tier_check
  CHECK (plan_tier IN ('plus', 'pro', 'boost', 'card_style'));

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_amount_idr_check;
ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_amount_idr_check
  CHECK (amount_idr > 0);

-- ----------------------------------------------------------------------------
-- 4. Support tickets table for /contact form submissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  university TEXT,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at
  ON public.support_tickets(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id
  ON public.support_tickets(user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own support tickets" ON public.support_tickets;
CREATE POLICY "Users can view their own support tickets"
  ON public.support_tickets FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Super admin can manage all support tickets" ON public.support_tickets;
CREATE POLICY "Super admin can manage all support tickets"
  ON public.support_tickets FOR ALL
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');

REVOKE INSERT, UPDATE, DELETE ON public.support_tickets FROM anon, authenticated;
GRANT SELECT ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;
