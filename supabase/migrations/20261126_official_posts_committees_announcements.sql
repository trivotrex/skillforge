-- ============================================================================
-- SkillForge Migration: Official Posts, Committee Admissions & Site Announcements
-- Safe to run multiple times (idempotent)
-- ============================================================================

-- 1. Verified Committee status on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_verified_committee BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS committee_name TEXT;

-- 2. Official tag & Pinning on projects
ALTER TABLE public.organizations_or_projects
  ADD COLUMN IF NOT EXISTS is_official BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS official_label TEXT,
  ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_projects_pinned_official
  ON public.organizations_or_projects(is_pinned DESC, is_official DESC, created_at DESC);

-- 3. Committee Admission Requests table
CREATE TABLE IF NOT EXISTS public.committee_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  committee_name TEXT NOT NULL,
  organization_type TEXT NOT NULL DEFAULT 'Committee',
  university_id TEXT REFERENCES public.universities(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  proof_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'declined')),
  admin_reason TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_committee_requests_status
  ON public.committee_requests(status, created_at DESC);

ALTER TABLE public.committee_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own committee requests" ON public.committee_requests;
CREATE POLICY "Users can view own committee requests"
  ON public.committee_requests FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can submit committee requests" ON public.committee_requests;
CREATE POLICY "Users can submit committee requests"
  ON public.committee_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Super admin can manage all committee requests" ON public.committee_requests;
CREATE POLICY "Super admin can manage all committee requests"
  ON public.committee_requests FOR ALL
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');

-- 4. Site-wide Announcements table
CREATE TABLE IF NOT EXISTS public.site_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  tone TEXT NOT NULL DEFAULT 'info'
    CHECK (tone IN ('info', 'warning', 'success', 'urgent')),
  link_label TEXT,
  link_href TEXT,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_site_announcements_active
  ON public.site_announcements(is_active, is_pinned DESC, created_at DESC);

ALTER TABLE public.site_announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read active announcements" ON public.site_announcements;
CREATE POLICY "Anyone can read active announcements"
  ON public.site_announcements FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Super admin can manage all announcements" ON public.site_announcements;
CREATE POLICY "Super admin can manage all announcements"
  ON public.site_announcements FOR ALL
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'na.bonafena@gmail.com');
