-- ====================================================================
-- SkillForge x Midtrans production payments
-- Run this migration before enabling checkout in production.
-- payment_transactions is retained for at least 24 months for audit.
-- ====================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_tier TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_updated_at TIMESTAMPTZ;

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

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL CHECK (plan_tier IN ('plus', 'pro')),
  amount_idr INTEGER NOT NULL CHECK (amount_idr IN (32000, 79000)),
  currency TEXT NOT NULL DEFAULT 'IDR',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'settlement', 'capture', 'expire', 'cancel', 'deny', 'refund')),
  payment_type TEXT,
  snap_token TEXT,
  snap_redirect_url TEXT,
  customer_consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  raw_webhook_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.payment_transactions IS
  'Midtrans payment audit records. Retain for at least 24 months.';

CREATE INDEX IF NOT EXISTS idx_payment_transactions_user
  ON public.payment_transactions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_order
  ON public.payment_transactions (order_id);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own payment transactions"
  ON public.payment_transactions;
CREATE POLICY "Users can view their own payment transactions"
  ON public.payment_transactions FOR SELECT
  USING (auth.uid() = user_id);

-- No client INSERT/UPDATE/DELETE policies. All writes use the service role
-- through the Next.js server routes.
REVOKE INSERT, UPDATE, DELETE ON public.payment_transactions FROM anon, authenticated;
GRANT SELECT ON public.payment_transactions TO authenticated;

-- Subscription fields are server-owned. Browser clients cannot upgrade
-- themselves. The optional demo route uses the service role, which bypasses
-- this trigger only when NEXT_PUBLIC_ENABLE_DEMO_TIER_SWITCH is enabled.
CREATE OR REPLACE FUNCTION public.protect_subscription_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (
    NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
    OR NEW.subscription_expires_at IS DISTINCT FROM OLD.subscription_expires_at
    OR NEW.subscription_updated_at IS DISTINCT FROM OLD.subscription_updated_at
  ) THEN
    IF COALESCE(auth.role(), current_setting('request.jwt.claim.role', true), '') <> 'service_role'
       AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
      RAISE EXCEPTION 'Subscription changes must be processed by the SkillForge server.'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_subscription_fields ON public.profiles;
CREATE TRIGGER protect_subscription_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_subscription_fields();
