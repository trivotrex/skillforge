-- SkillForge x BAYAR GG QRIS payments
-- Replaces the earlier Midtrans payment integration.
-- Retain payment audit records for at least 24 months.

-- ---------------------------------------------------------------------------
-- 1. Profile subscription columns
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_tier text NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS subscription_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS subscription_updated_at timestamptz;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_subscription_tier_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_subscription_tier_check
  CHECK (subscription_tier IN ('free', 'plus', 'pro'));

-- ---------------------------------------------------------------------------
-- 2. Payment transactions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text UNIQUE NOT NULL,
  gateway_invoice_id text,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_tier text NOT NULL CHECK (plan_tier IN ('plus', 'pro')),
  amount_idr integer NOT NULL CHECK (amount_idr IN (15000, 25000)),
  final_amount_idr integer,
  currency text NOT NULL DEFAULT 'IDR',
  payment_method text NOT NULL DEFAULT 'qris',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'settled', 'expired', 'failed', 'cancelled')),
  payment_url text,
  qr_string text,
  expires_at timestamptz,
  customer_consent_at timestamptz,
  raw_webhook_payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Upgrade an existing Midtrans-era table without destroying its audit trail.
CREATE TABLE IF NOT EXISTS public.payment_transactions_midtrans_legacy AS
  SELECT * FROM public.payment_transactions WHERE false;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.payment_transactions
    WHERE amount_idr IN (32000, 79000)
  ) THEN
    INSERT INTO public.payment_transactions_midtrans_legacy
    SELECT p.*
    FROM public.payment_transactions p
    WHERE p.amount_idr IN (32000, 79000)
      AND NOT EXISTS (
        SELECT 1
        FROM public.payment_transactions_midtrans_legacy l
        WHERE l.id = p.id
      );

    DELETE FROM public.payment_transactions
    WHERE amount_idr IN (32000, 79000);
  END IF;
END $$;

ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS gateway_invoice_id text,
  ADD COLUMN IF NOT EXISTS final_amount_idr integer,
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'qris',
  ADD COLUMN IF NOT EXISTS payment_url text,
  ADD COLUMN IF NOT EXISTS qr_string text,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_amount_idr_check;
ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_status_check;

UPDATE public.payment_transactions
SET status = CASE status
  WHEN 'settlement' THEN 'paid'
  WHEN 'capture' THEN 'paid'
  WHEN 'expire' THEN 'expired'
  WHEN 'cancel' THEN 'cancelled'
  WHEN 'deny' THEN 'failed'
  WHEN 'refund' THEN 'failed'
  ELSE status
END
WHERE status IN ('settlement', 'capture', 'expire', 'cancel', 'deny', 'refund');

ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_amount_idr_check
  CHECK (amount_idr IN (15000, 25000));

ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_status_check
  CHECK (status IN ('pending', 'paid', 'settled', 'expired', 'failed', 'cancelled'));

CREATE INDEX IF NOT EXISTS payment_transactions_gateway_invoice_idx
  ON public.payment_transactions (gateway_invoice_id);

CREATE INDEX IF NOT EXISTS payment_transactions_user_created_idx
  ON public.payment_transactions (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 3. RLS: users may only read their own receipts. All writes are server-only.
-- ---------------------------------------------------------------------------
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions_midtrans_legacy ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.payment_transactions_midtrans_legacy FROM anon, authenticated;
GRANT ALL ON public.payment_transactions_midtrans_legacy TO service_role;

DROP POLICY IF EXISTS "Users can view own payment transactions"
  ON public.payment_transactions;
CREATE POLICY "Users can view own payment transactions"
  ON public.payment_transactions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT, UPDATE, DELETE ON public.payment_transactions FROM anon, authenticated;
GRANT SELECT ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO service_role;

-- ---------------------------------------------------------------------------
-- 4. Server-only subscription writes
-- ---------------------------------------------------------------------------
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
    IF COALESCE(
         auth.role(),
         current_setting('request.jwt.claim.role', true),
         ''
       ) <> 'service_role'
       AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role')
    THEN
      RAISE EXCEPTION 'Subscription changes must be processed by the SkillForge server.'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_subscription_fields_trigger ON public.profiles;
CREATE TRIGGER protect_subscription_fields_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_subscription_fields();

COMMENT ON TABLE public.payment_transactions IS
  'BAYAR GG QRIS payment audit records. Retain for at least 24 months.';
COMMENT ON TABLE public.payment_transactions_midtrans_legacy IS
  'Archived Midtrans-era rows retained for audit. Not used by the application.';
