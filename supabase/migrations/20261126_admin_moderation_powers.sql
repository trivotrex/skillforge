-- ============================================================================
-- SkillForge Migration: Admin Moderation Powers (Warn, Restrict, Suspend, Ban)
-- Safe to run multiple times (idempotent)
-- ============================================================================

-- 1. Add moderation columns to public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'warned', 'restricted', 'suspended', 'banned')),
  ADD COLUMN IF NOT EXISTS moderation_reason TEXT,
  ADD COLUMN IF NOT EXISTS moderation_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS warning_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_warned_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS restricted_actions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

CREATE INDEX IF NOT EXISTS idx_profiles_account_status
  ON public.profiles(account_status);

-- 2. Moderation audit log table
CREATE TABLE IF NOT EXISTS public.moderation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('warn', 'restrict', 'suspend', 'ban', 'restore')),
  reason_code TEXT NOT NULL DEFAULT 'custom',
  reason_text TEXT NOT NULL,
  duration_hours INTEGER,
  restricted_actions TEXT[] DEFAULT ARRAY[]::TEXT[],
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_logs_target
  ON public.moderation_logs(target_user_id, created_at DESC);

ALTER TABLE public.moderation_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Super admin can manage moderation logs" ON public.moderation_logs;
CREATE POLICY "Super admin can manage moderation logs"
  ON public.moderation_logs FOR ALL
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');

DROP POLICY IF EXISTS "Users can view their own moderation notices" ON public.moderation_logs;
CREATE POLICY "Users can view their own moderation notices"
  ON public.moderation_logs FOR SELECT
  USING (auth.uid() = target_user_id);
